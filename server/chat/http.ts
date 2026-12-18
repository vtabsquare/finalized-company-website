/**
 * HTTP handling for the assistant, shared by the standalone server
 * (scripts/chatAssistantServer.ts) and the Vite dev/preview middleware.
 *
 *   POST /api/chat           { sessionId, messages: [{role, text}], page? } -> ChatReply
 *   POST /api/chat/feedback  { messageId, rating: "up" | "down", comment? }
 *   GET  /api/chat/health
 */
import type { IncomingMessage, ServerResponse } from 'node:http';
import { Assistant, type AssistantConfig, type ChatMessage } from './assistant';

export interface ChatServerConfig extends AssistantConfig {
  allowedOrigins: string[];
  /** Trust X-Real-IP / X-Forwarded-For (only behind a local reverse proxy). */
  trustProxy?: boolean;
}

const MAX_BODY = 24_000;
const MAX_MESSAGE = 1500;
const PER_MINUTE = 8;
const PER_HOUR = 60;

function send(res: ServerResponse, status: number, body: unknown) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(JSON.stringify(body));
}

async function readJson(req: IncomingMessage): Promise<any> {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > MAX_BODY) throw Object.assign(new Error('too large'), { status: 413 });
  }
  try { return JSON.parse(raw); } catch { throw Object.assign(new Error('bad json'), { status: 400 }); }
}

export function createChatHandler(cfg: ChatServerConfig) {
  const assistant = new Assistant(cfg);
  // Load products and the search model now, so the first visitor does not wait for them.
  assistant.store.ensureFresh().catch(e => console.warn('Chat warm-up failed:', (e as Error).message));
  const allowed = new Set(cfg.allowedOrigins.map(o => o.trim()).filter(Boolean));
  const hits = new Map<string, number[]>();
  // Warm the knowledge so the first visitor does not wait.
  void assistant.store.ensureFresh().catch(() => {});

  const clientIp = (req: IncomingMessage) => {
    if (cfg.trustProxy) {
      const real = req.headers['x-real-ip'] || String(req.headers['x-forwarded-for'] || '').split(',')[0];
      if (real) return String(real).trim();
    }
    return req.socket.remoteAddress || 'unknown';
  };

  const limited = (ip: string) => {
    const now = Date.now();
    const recent = (hits.get(ip) || []).filter(t => now - t < 3_600_000);
    const lastMinute = recent.filter(t => now - t < 60_000).length;
    if (recent.length >= PER_HOUR || lastMinute >= PER_MINUTE) { hits.set(ip, recent); return true; }
    recent.push(now);
    hits.set(ip, recent);
    if (hits.size > 5000) for (const [k, v] of hits) if (v[v.length - 1] < now - 3_600_000) hits.delete(k);
    return false;
  };

  /** Returns true when the request was for the assistant and has been answered. */
  return async function handle(req: IncomingMessage, res: ServerResponse): Promise<boolean> {
    const url = (req.url || '').split('?')[0];
    if (!url.startsWith('/api/chat')) return false;

    if (url === '/api/chat/health' && req.method === 'GET') {
      send(res, 200, { ok: true, ai: assistant.aiEnabled, usage: assistant.status(), logging: assistant.learning.active, ...assistant.store.status });
      return true;
    }
    if (req.method !== 'POST' || (url !== '/api/chat' && url !== '/api/chat/feedback')) {
      send(res, 404, { error: 'Not found' });
      return true;
    }
    const origin = String(req.headers.origin || '');
    if (!allowed.has(origin)) { send(res, 403, { error: 'Origin not allowed' }); return true; }
    if (!String(req.headers['content-type'] || '').toLowerCase().startsWith('application/json')) {
      send(res, 415, { error: 'JSON required' });
      return true;
    }

    try {
      const body = await readJson(req);

      if (url === '/api/chat/feedback') {
        const id = typeof body.messageId === 'string' && /^[0-9a-f-]{36}$/i.test(body.messageId) ? body.messageId : '';
        const rating = body.rating === 'up' || body.rating === 'down' ? body.rating : '';
        if (!id || !rating) { send(res, 400, { error: 'messageId and rating are required' }); return true; }
        assistant.learning.logFeedback(id, rating, typeof body.comment === 'string' ? body.comment : undefined);
        send(res, 200, { received: true });
        return true;
      }

      if (limited(clientIp(req))) {
        send(res, 429, { error: 'You are sending messages quickly. Please wait a minute, or email Information@vtabsquare.com.' });
        return true;
      }
      const sessionId = typeof body.sessionId === 'string' ? body.sessionId.replace(/[^\w-]/g, '').slice(0, 64) : '';
      const messages: ChatMessage[] = (Array.isArray(body.messages) ? body.messages : [])
        .filter((m: any) => (m?.role === 'user' || m?.role === 'assistant') && typeof m.text === 'string' && m.text.trim())
        .slice(-12)
        .map((m: any) => ({ role: m.role, text: m.text.trim().slice(0, m.role === 'user' ? MAX_MESSAGE : 4000) }));
      if (!sessionId || !messages.length || messages[messages.length - 1].role !== 'user') {
        send(res, 400, { error: 'sessionId and a visitor message are required' });
        return true;
      }
      const page = typeof body.page === 'string' && body.page.startsWith('/') ? body.page.slice(0, 200) : undefined;
      const reply = await assistant.reply({ sessionId, messages, page });
      send(res, 200, reply);
    } catch (e: any) {
      if (e?.status) send(res, e.status, { error: e.status === 413 ? 'Message too long' : 'Invalid request' });
      else {
        console.error('Chat request failed:', e?.message || 'unknown error');
        send(res, 500, { error: 'The assistant is unavailable. Please email Information@vtabsquare.com.' });
      }
    }
    return true;
  };
}

/** Read the assistant's settings from environment variables (server-side only). */
export function chatConfigFromEnv(env: Record<string, string | undefined>, defaults: Partial<ChatServerConfig> = {}): ChatServerConfig {
  return {
    geminiApiKey: env.GEMINI_API_KEY && !/^MY_/.test(env.GEMINI_API_KEY) ? env.GEMINI_API_KEY : undefined,
    model: env.CHAT_MODEL || undefined,
    fallbackModel: env.CHAT_FALLBACK_MODEL || undefined,
    dailyAiLimit: env.CHAT_DAILY_AI_LIMIT ? Number(env.CHAT_DAILY_AI_LIMIT) : undefined,
    supabaseUrl: env.CHAT_SUPABASE_URL || env.SUPABASE_URL || env.VITE_SUPABASE_URL || undefined,
    supabaseAnonKey: env.CHAT_SUPABASE_ANON_KEY || env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY || undefined,
    supabaseServiceKey: env.SUPABASE_SERVICE_ROLE_KEY || undefined,
    logging: (env.CHAT_LOGGING || 'on').toLowerCase() !== 'off',
    allowedOrigins: (env.CHAT_ALLOWED_ORIGINS || 'https://www.vtabsquare.com,https://vtabsquare.com').split(','),
    cacheDir: env.CHAT_CACHE_DIR || undefined,
    // The local search model needs about 300 MB of extra memory; set CHAT_SEMANTIC_SEARCH=off on small servers.
    semanticSearch: (env.CHAT_SEMANTIC_SEARCH || 'on').toLowerCase() !== 'off',
    ...defaults,
  };
}
