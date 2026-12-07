import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { getDb, TopGoDatabase } from './server/db';
import { createApiRouter } from './server/routes/platform';

export function createApp(customDb?: TopGoDatabase) {
  const db = customDb ?? getDb();
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, dbPath: db.dbPath });
  });

  app.use('/api', createApiRouter(db));
  return { app, db };
}

function resolvePort(): number {
  const portFlagIdx = process.argv.indexOf('--port');
  if (portFlagIdx !== -1 && process.argv[portFlagIdx + 1]) {
    const parsed = Number(process.argv[portFlagIdx + 1]);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  return Number(process.env.PORT || 3000);
}

async function startServer() {
  const { app } = createApp();
  const port = resolvePort();
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vitePromise = createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    vitePromise.catch((err) => {
      console.error('Failed to initialize Vite dev middleware:', err);
    });
    app.use((req, res, next) => {
      vitePromise
        .then((vite) => vite.middlewares(req, res, next))
        .catch(next);
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`TopGo server running on http://0.0.0.0:${port}`);
  });
}

// Only start HTTP listener when executed directly (not when imported by unit/integration tests)
const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);

if (isDirectRun) {
  startServer().catch((err) => {
    console.error('Failed to start TopGo server:', err);
    process.exit(1);
  });
}
