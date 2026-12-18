// VTAB Square website assistant API. Binds to loopback only; Nginx proxies /api/chat to it.
// Start: npm run chat:server   (see docs/chat-assistant-rollout.md)
import http from 'node:http';
import path from 'node:path';
import dotenv from 'dotenv';
import { createChatHandler, chatConfigFromEnv } from '../server/chat/http';

dotenv.config();
const host = '127.0.0.1';
const port = Number(process.env.VTAB_CHAT_PORT || 4318);

const handle = createChatHandler(
  chatConfigFromEnv(process.env, {
    trustProxy: true,
    cacheDir: process.env.CHAT_CACHE_DIR || path.resolve('server/chat/.cache'),
  }),
);

const server = http.createServer(async (req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end('{"ok":true}');
    return;
  }
  if (!(await handle(req, res))) {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end('{"error":"Not found"}');
  }
});
server.listen(port, host, () => console.log('VTAB chat assistant listening on loopback port', port));
