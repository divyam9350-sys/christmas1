import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { getChristmasContent } from './api/content.ts';

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  const port = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  app.get('/api/content', async (_req, res) => {
    try {
      const payload = await getChristmasContent();
      res.status(200).json(payload);
    } catch {
      res.status(500).json({ error: 'Unable to load Winter Kingdom content' });
    }
  });

  if (!isProd) {
    app.use(express.static(path.join(process.cwd(), 'public'), { maxAge: '1h' }));
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*path}', (req, res) => {
      if (/\.(mp4|webm|jpg|jpeg|png|webp|svg|glb|gltf|wasm|js|css|json)$/i.test(req.path)) {
        res.status(404).end();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Operation Christmas server listening on http://0.0.0.0:${port}`);
  });
}

void startServer();
