import path from 'path';
import express from 'express';
import cors from 'cors';
import { createServer as createViteServer } from 'vite';
import { env } from './server/config/env.ts';
import { connectDatabase, disconnectDatabase } from './server/config/db.ts';
import { createApp } from './server/app.ts';

async function bootstrap() {
  connectDatabase().catch((err) => {
    console.error('Database initialization error:', err);
  });

  const app = createApp();
  const isProd = env.nodeEnv === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(
      '/assets',
      cors(),
      express.static(path.join(distDir, 'assets'), {
        maxAge: '1y',
        immutable: true,
      })
    );
    app.use(cors(), express.static(distDir, { maxAge: 0 }));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/') || req.path.startsWith('/assets/')) {
        return next();
      }
      res.setHeader('Cache-Control', 'no-cache');
      return res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = app.listen(env.port, '0.0.0.0', () => {
    process.stdout.write(`MarketMate AI running on http://0.0.0.0:${env.port} (${env.nodeEnv})\n`);
  });

  // Prevent Node from closing pooled keep-alive sockets before Cloud Run / GFE HTTP/3 proxy does
  server.keepAliveTimeout = 65000;
  server.headersTimeout = 66000;
  server.requestTimeout = 120000;

  const shutdown = async (signal: string) => {
    process.stdout.write(`Received ${signal}, shutting down gracefully...\n`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 8000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  console.error('Failed to start MarketMate AI server:', err);
  process.exit(1);
});
