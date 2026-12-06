import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createApiRouter } from './server/routes.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Strict same-origin / configured CLIENT_URL CORS without wildcard on authenticated endpoints
  const allowedOrigins = (process.env.CLIENT_URL || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin) {
      const hostOrigin = req.headers.host ? `${req.protocol}://${req.headers.host}` : '';
      if (origin === hostOrigin || allowedOrigins.includes(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
        res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
      }
    }
    if (req.method === 'OPTIONS') {
      return res.sendStatus(204);
    }
    return next();
  });

  app.use('/api', createApiRouter());

  app.get('/sahulat-fullstack.zip', (_req, res) => {
    const candidates = [
      path.resolve(process.cwd(), 'public', 'sahulat-fullstack.zip'),
      path.resolve(process.cwd(), 'dist', 'sahulat-fullstack.zip'),
    ];
    const zipPath = candidates.find((p) => fs.existsSync(p));
    if (!zipPath) {
      return res.status(404).send('ZIP archive not found.');
    }
    return res.download(zipPath, 'sahulat-fullstack.zip');
  });

  return app;
}

const app = createApp();

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const port = Number(process.env.PORT) || 3000;

  if (!isProd && process.env.VERCEL !== '1') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (process.env.VERCEL !== '1') {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  if (process.env.VERCEL !== '1') {
    app.listen(port, '0.0.0.0', () => {
      console.log(`Sahulat full-stack server running on http://0.0.0.0:${port}`);
    });
  }
}

startServer().catch((err) => {
  console.error('Failed to start Sahulat server:', err);
  process.exit(1);
});

export default app;

