// Weekly learning job for the website assistant.
//
// 1. Reads the last 7 days of chat logs from Supabase.
// 2. Finds questions the assistant answered with low confidence, sent to a person,
//    or that visitors rated thumbs-down, and groups similar ones.
// 3. Drafts an answer for each group from the site content (Gemini) and saves it to
//    chat_learned_answers as 'pending'. A person approves it before visitors see it.
// 4. Emails a summary to the team (Brevo), or prints it.
//
// Run: npm run chat:learn            (add -- --dry-run to save and send nothing)
// Schedule weekly with cron or systemd, e.g.  0 6 * * 1  cd /srv/vtab-site && npm run chat:learn
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { KnowledgeStore, tokenize } from '../server/chat/knowledge';
import { chatConfigFromEnv } from '../server/chat/http';

dotenv.config();
const dryRun = process.argv.includes('--dry-run');
const cfg = chatConfigFromEnv(process.env);
const days = Number(process.env.CHAT_LEARN_DAYS || 7);

if (!cfg.supabaseUrl || !cfg.supabaseServiceKey) {
  console.error('SUPABASE_SERVICE_ROLE_KEY and the Supabase URL are required.');
  process.exit(1);
}
const headers = { apikey: cfg.supabaseServiceKey, Authorization: `Bearer ${cfg.supabaseServiceKey}`, 'Content-Type': 'application/json' };
const rest = async (pathAndQuery: string, init: RequestInit = {}) => {
  const res = await fetch(`${cfg.supabaseUrl}/rest/v1/${pathAndQuery}`, { ...init, headers: { ...headers, ...(init.headers || {}) } });
  if (!res.ok) throw new Error(`${pathAndQuery.split('?')[0]}: ${res.status} ${await res.text()}`);
  return res.status === 204 ? null : res.json();
};

const since = new Date(Date.now() - days * 86_400_000).toISOString();
const messages: any[] = await rest(`chat_messages?select=id,session_id,question,confidence,needs_human,mode,topic,created_at&created_at=gte.${since}&order=created_at.desc&limit=5000`);
const feedback: any[] = await rest(`chat_feedback?select=message_id,rating,comment&created_at=gte.${since}&limit=5000`);
const existing: any[] = await rest('chat_learned_answers?select=question,status&limit=2000');

const down = new Set(feedback.filter(f => f.rating === 'down').map(f => f.message_id));
const gaps = messages.filter(m => m.confidence === 'low' || m.needs_human || down.has(m.id));

// Group similar questions (token overlap).
type Group = { questions: string[]; tokens: Set<string>; count: number };
const groups: Group[] = [];
const jaccard = (a: Set<string>, b: Set<string>) => {
  let inter = 0;
  for (const t of a) if (b.has(t)) inter++;
  return inter / Math.max(1, a.size + b.size - inter);
};
for (const m of gaps) {
  const tokens = new Set(tokenize(m.question));
  if (!tokens.size) continue;
  const g = groups.find(x => jaccard(x.tokens, tokens) >= 0.5);
  if (g) { g.count++; if (g.questions.length < 5) g.questions.push(m.question); }
  else groups.push({ questions: [m.question], tokens, count: 1 });
}
const known = existing.map(e => new Set(tokenize(e.question)));
const fresh = groups
  .filter(g => !known.some(k => jaccard(k, g.tokens) >= 0.6))
  .sort((a, b) => b.count - a.count)
  .slice(0, Number(process.env.CHAT_LEARN_MAX || 10));

// Draft answers from site content.
const store = new KnowledgeStore(cfg);
await store.ensureFresh();
const ai = cfg.geminiApiKey ? new GoogleGenAI({ apiKey: cfg.geminiApiKey }) : null;
const drafts: { question: string; answer: string; count: number }[] = [];
for (const g of fresh) {
  const question = g.questions[0];
  let answer = 'NEEDS TEAM INPUT: no model configured to draft an answer.';
  if (ai) {
    const context = store.search(g.questions.join(' '), 6).map(h => `### ${h.doc.title}\n${h.doc.text}`).join('\n\n');
    const res = await ai.models.generateContent({
      model: cfg.model || 'gemini-flash-latest',
      contents: [{ role: 'user', parts: [{ text: `Visitors to the VTAB Square website asked:\n${g.questions.map(q => `- ${q}`).join('\n')}\n\nSite content:\n${context}` }] }],
      config: {
        temperature: 0.2,
        systemInstruction:
          'Draft one short answer (2-5 sentences) the website assistant could give to these questions, using ONLY the site content. Never invent prices, figures, clients or features. If the content does not answer it, reply exactly "NEEDS TEAM INPUT:" followed by what information is missing.',
      },
    });
    answer = (res.text || '').trim() || answer;
  }
  drafts.push({ question, answer, count: g.count });
}

if (!dryRun && drafts.length) {
  await rest('chat_learned_answers', {
    method: 'POST',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify(drafts.map(d => ({ question: d.question, answer: d.answer, times_asked: d.count, status: 'pending', source: 'weekly-job' }))),
  });
}

// Summary.
const sessions = new Set(messages.map(m => m.session_id)).size;
const pct = (n: number) => (messages.length ? `${Math.round((n / messages.length) * 100)}%` : '0%');
const topics = new Map<string, number>();
for (const m of messages) if (m.topic) topics.set(m.topic.toLowerCase(), (topics.get(m.topic.toLowerCase()) || 0) + 1);
const lines = [
  `Website assistant, last ${days} days`,
  `Conversations: ${sessions}; questions: ${messages.length}`,
  `Low confidence: ${pct(messages.filter(m => m.confidence === 'low').length)}; sent to a person: ${pct(messages.filter(m => m.needs_human).length)}; answered without AI: ${pct(messages.filter(m => m.mode === 'fallback').length)}`,
  `Ratings: ${feedback.filter(f => f.rating === 'up').length} up, ${feedback.filter(f => f.rating === 'down').length} down`,
  `Top topics: ${[...topics.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([t, n]) => `${t} (${n})`).join(', ') || 'none'}`,
  '',
  `New draft answers waiting for review (${drafts.length}) in Supabase table chat_learned_answers, status 'pending':`,
  ...drafts.map(d => `- [asked ${d.count}x] ${d.question}\n  Draft: ${d.answer}`),
  '',
  'To approve one, check it, edit the answer if needed, and set status to approved. The assistant uses it within 5 minutes.',
];
const summary = lines.join('\n');
console.log(summary);

const brevoKey = process.env.BREVO_API_KEY;
const to = process.env.CHAT_REPORT_TO || process.env.LEAD_ENQUIRY_TO;
if (!dryRun && brevoKey && to) {
  const escape = (s: string) => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]!));
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': brevoKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sender: { email: process.env.BREVO_SENDER_EMAIL || 'Contactsales@vtabsquare.com', name: 'VTAB Square' },
      to: to.split(',').map(email => ({ email: email.trim() })),
      subject: `Website assistant weekly report: ${drafts.length} answers to review`,
      htmlContent: `<pre style="font-family:sans-serif;white-space:pre-wrap">${escape(summary)}</pre>`,
    }),
  });
  console.log(res.ok ? 'Summary emailed.' : `Summary email failed (${res.status}).`);
}
