import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import { createChatHandler, chatConfigFromEnv } from './server/chat/http';

const projectRoot = fileURLToPath(new URL('.', import.meta.url));

/** Local dev fallback that resolves the latest GitHub Release .exe without REST API rate limits. */
function desktopReleaseDevPlugin(): Plugin {
  return {
    name: 'desktop-release-dev-middleware',
    configureServer(server) {
      server.middlewares.use('/__api/desktop-release', async (req, res) => {
        try {
          const url = new URL(req.url || '/', 'http://localhost');
          const rawRepo = url.searchParams.get('repo') || 'vtabsquare/Reporting-tool-desktop-releases';
          const repo = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(rawRepo)
            ? rawRepo
            : 'vtabsquare/Reporting-tool-desktop-releases';

          const latestRes = await fetch(`https://github.com/${repo}/releases/latest`, { redirect: 'manual' });
          const loc = latestRes.headers.get('location') || '';
          const tag = loc.split('/releases/tag/')[1]?.split(/[?#]/)[0];

          const candidateTags: string[] = [];
          if (tag) candidateTags.push(tag);

          if (!tag) {
            const releasesHtml = await (await fetch(`https://github.com/${repo}/releases`)).text();
            for (const match of releasesHtml.matchAll(/\/releases\/tag\/([^"?#]+)/g)) {
              if (!candidateTags.includes(match[1])) candidateTags.push(match[1]);
            }
          }

          for (const candidate of candidateTags) {
            const assetsHtml = await (
              await fetch(`https://github.com/${repo}/releases/expanded_assets/${encodeURIComponent(candidate)}`)
            ).text();
            const exeMatch = assetsHtml.match(/href="([^"]+\/releases\/download\/[^"]+\.exe)"/i);
            if (exeMatch?.[1]) {
              const version = candidate.startsWith('v') ? candidate : `v${candidate}`;
              const downloadUrl = exeMatch[1].startsWith('http') ? exeMatch[1] : `https://github.com${exeMatch[1]}`;
              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ version, downloadUrl }));
              return;
            }
          }

          res.statusCode = 404;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'No .exe release found' }));
        } catch (err) {
          res.statusCode = 502;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: String(err) }));
        }
      });
    },
  };
}

/** The website assistant (/api/chat) for local dev and preview; production runs scripts/chatAssistantServer.ts. */
function chatAssistantPlugin(env: Record<string, string>): Plugin {
  let handler: ReturnType<typeof createChatHandler> | null = null;
  // Local origins: the usual ports plus the one this server actually runs on.
  const getHandler = (port?: number) =>
    (handler ??= createChatHandler(
      chatConfigFromEnv(env, {
        allowedOrigins: [...new Set([3000, 4173, ...(port ? [port] : [])])].flatMap(p => [`http://localhost:${p}`, `http://127.0.0.1:${p}`])
          .concat((env.CHAT_ALLOWED_ORIGINS || '').split(',')),
        cacheDir: path.resolve(projectRoot, 'server/chat/.cache'),
      }),
    ));
  const mount = (middlewares: { use: (fn: (req: any, res: any, next: () => void) => void) => void }, port?: number) =>
    middlewares.use((req, res, next) => {
      if (!req.url?.startsWith('/api/chat')) return next();
      getHandler(port)(req, res).then(done => { if (!done) next(); }, () => next());
    });
  return {
    name: 'vtab-chat-assistant',
    configureServer(server) { mount(server.middlewares, server.config.server.port); },
    configurePreviewServer(server) { mount(server.middlewares, server.config.preview.port); },
  };
}

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, projectRoot, ''), ...process.env } as Record<string, string>;
  return {
    plugins: [react(), tailwindcss(), desktopReleaseDevPlugin(), chatAssistantPlugin(env)],
    resolve: {
      alias: {
        '@': path.resolve(projectRoot, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
