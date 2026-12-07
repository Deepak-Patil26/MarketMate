import express from 'express';
import compression from 'compression';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env.ts';
import { swaggerSpec } from './config/swagger.ts';
import { sanitizeNoSql } from './middleware/validate.ts';
import { apiRateLimiter } from './middleware/rateLimit.ts';
import { UPLOADS_DIR } from './middleware/upload.ts';
import { AppError, errorHandler, notFoundHandler } from './middleware/errorHandler.ts';
import { ensureDatabaseConnected } from './config/db.ts';

import healthRouter from './routes/health.ts';
import authRouter from './routes/auth.ts';
import usersRouter from './routes/users.ts';
import businessesRouter from './routes/businesses.ts';
import productsRouter from './routes/products.ts';
import contentRouter from './routes/content.ts';
import campaignsRouter from './routes/campaigns.ts';
import customersRouter from './routes/customers.ts';
import segmentsRouter from './routes/segments.ts';
import offersRouter from './routes/offers.ts';
import analyticsRouter from './routes/analytics.ts';
import insightsRouter from './routes/insights.ts';
import adminRouter from './routes/admin.ts';
import settingsRouter from './routes/settings.ts';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(compression());

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      crossOriginOpenerPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      frameguard: false,
    })
  );

  const allowedOrigins = new Set<string>([
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    env.appUrl,
    ...env.corsOrigins,
  ]);

  const apiCors = cors((req, callback) => {
    const rawOrigin = req.headers.origin;
    const origin = Array.isArray(rawOrigin) ? rawOrigin[0] : rawOrigin;
    if (!origin) {
      return callback(null, { origin: true, credentials: true });
    }

    try {
      const originUrl = new URL(origin);
      const rawHost = req.headers['x-forwarded-host'] || req.headers.host || '';
      const hostValue = Array.isArray(rawHost) ? rawHost[0] : rawHost;
      const requestHost = hostValue.split(',')[0].trim();

      const isSameHost = Boolean(requestHost && originUrl.host === requestHost);
      const isTrustedDomain =
        allowedOrigins.has(origin) ||
        originUrl.hostname === 'localhost' ||
        originUrl.hostname === '127.0.0.1' ||
        originUrl.hostname.endsWith('.run.app') ||
        originUrl.hostname.endsWith('.ai.studio') ||
        originUrl.hostname.endsWith('.aistudio.google.com');

      if (isSameHost || isTrustedDomain) {
        return callback(null, { origin: true, credentials: true });
      }
    } catch {
      // Malformed origin header falls through to 403
    }

    return callback(new AppError('Origin not allowed by CORS policy', 403, 'CORS_FORBIDDEN'));
  });

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use(cookieParser());
  app.use(sanitizeNoSql);

  app.use('/uploads', cors(), express.static(UPLOADS_DIR));

  app.use('/api', apiCors, apiRateLimiter);
  app.use('/api/health', healthRouter);
  app.get('/api/docs.json', (_req, res) => {
    res.json(swaggerSpec);
  });
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

  app.use('/api', async (_req, _res, next) => {
    try {
      await ensureDatabaseConnected();
      next();
    } catch (err) {
      next(err);
    }
  });

  app.use('/api/auth', authRouter);
  app.use('/api/users', usersRouter);
  app.use('/api/businesses', businessesRouter);
  app.use('/api/products', productsRouter);
  app.use('/api/content', contentRouter);
  app.use('/api/campaigns', campaignsRouter);
  app.use('/api/customers', customersRouter);
  app.use('/api/segments', segmentsRouter);
  app.use('/api/offers', offersRouter);
  app.use('/api/analytics', analyticsRouter);
  app.use('/api/insights', insightsRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/settings', settingsRouter);

  app.use('/api', notFoundHandler);
  app.use(errorHandler);

  return app;
}
