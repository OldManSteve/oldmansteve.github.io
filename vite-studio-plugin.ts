import fs from 'node:fs/promises';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import type { PortfolioData } from './src/types/content.ts';
import { buildPublicSnapshot } from './src/utils/publicSnapshot.ts';

async function readJsonBody(req: IncomingMessage, maxBytes = 8 * 1024 * 1024): Promise<unknown> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > maxBytes) {
      throw new Error('Request payload exceeds maximum allowed size.');
    }
    chunks.push(buf);
  }
  const text = Buffer.concat(chunks).toString('utf8');
  return JSON.parse(text);
}

function sendJson(res: ServerResponse, status: number, payload: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

/**
 * Local / Codespaces Studio Plugin (DEV-SERVER ONLY — never included in production builds).
 * - GET  /__studio/load         -> loads full studio state from .studio-drafts.json (or public/content.json)
 * - POST /__studio/save         -> writes full state to gitignored .studio-drafts.json AND
 *                                  writes sanitized public-only snapshot to public/content.json
 * - POST /__studio/upload-image -> saves compressed WebP/JPEG uploads directly to public/assets/
 */
export function portfolioStudioPlugin(): Plugin {
  return {
    name: 'portfolio-local-studio',
    apply: 'serve',
    configureServer(server) {
      const rootDir = server.config.root;
      const publicContentPath = path.join(rootDir, 'public', 'content.json');
      const studioDraftsPath = path.join(rootDir, '.studio-drafts.json');
      const publicAssetsDir = path.join(rootDir, 'public', 'assets');

      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith('/__studio/')) {
          return next();
        }

        try {
          if (req.method === 'GET' && req.url === '/__studio/load') {
            for (const candidate of [studioDraftsPath, publicContentPath]) {
              try {
                const raw = await fs.readFile(candidate, 'utf8');
                const parsed = JSON.parse(raw) as PortfolioData;
                return sendJson(res, 200, {
                  ok: true,
                  source: path.basename(candidate),
                  data: parsed,
                });
              } catch {
                // Try next fallback
              }
            }
            return sendJson(res, 404, { ok: false, error: 'No saved content file yet.' });
          }

          if (req.method === 'POST' && req.url === '/__studio/save') {
            const fullData = (await readJsonBody(req)) as PortfolioData;
            if (!fullData || !fullData.siteConfig || !Array.isArray(fullData.posts)) {
              return sendJson(res, 400, { ok: false, error: 'Invalid portfolio payload.' });
            }

            const publicSnapshot = buildPublicSnapshot(fullData);
            await fs.mkdir(path.dirname(publicContentPath), { recursive: true });
            await fs.writeFile(
              studioDraftsPath,
              `${JSON.stringify(fullData, null, 2)}\n`,
              'utf8',
            );
            await fs.writeFile(
              publicContentPath,
              `${JSON.stringify(publicSnapshot, null, 2)}\n`,
              'utf8',
            );

            return sendJson(res, 200, {
              ok: true,
              publicCounts: {
                tabs: publicSnapshot.tabs.length,
                experiences: publicSnapshot.experiences.length,
                repos: publicSnapshot.repos.length,
                posts: publicSnapshot.posts.length,
              },
            });
          }

          if (req.method === 'POST' && req.url === '/__studio/upload-image') {
            const body = (await readJsonBody(req)) as { dataUrl?: string; hint?: string };
            const dataUrl = body?.dataUrl || '';
            const match = /^data:image\/(webp|jpeg|png);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
            if (!match) {
              return sendJson(res, 400, {
                ok: false,
                error: 'Only WebP, JPEG, or PNG base64 image payloads are allowed.',
              });
            }

            const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
            const rawBuf = Buffer.from(match[2], 'base64');
            const safeHint = (body.hint || 'upload')
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/^-+|-+$/g, '')
              .slice(0, 32) || 'upload';
            const filename = `${safeHint}-${Date.now().toString(36)}.${ext}`;

            await fs.mkdir(publicAssetsDir, { recursive: true });
            await fs.writeFile(path.join(publicAssetsDir, filename), rawBuf);

            return sendJson(res, 200, {
              ok: true,
              path: `./assets/${filename}`,
              sizeKB: Math.max(1, Math.round(rawBuf.length / 1024)),
            });
          }

          return sendJson(res, 405, { ok: false, error: 'Method not allowed.' });
        } catch (err) {
          return sendJson(res, 500, {
            ok: false,
            error: err instanceof Error ? err.message : 'Studio server error.',
          });
        }
      });
    },
  };
}
