import crypto from 'node:crypto';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { config, isPaymentSimulation, simulationsAllowed } from './config';
import { ensureUploadDirectory } from './lib/fcm';
import { errorHandler, notFoundHandler } from './middleware/error';
import { generalLimiter } from './middleware/rateLimit';
import { authRouter } from './routes/auth';
import { collectionsRouter } from './routes/collections';
import { templatesRouter } from './routes/templates';
import { feesRouter } from './routes/fees';
import { recipientsRouter } from './routes/recipients';
import { messagesRouter } from './routes/messages';
import { paymentsRouter } from './routes/payments';
import { transactionsRouter } from './routes/transactions';
import { notificationsRouter } from './routes/notifications';
import { deviceTokensRouter } from './routes/deviceTokens';
import { supportRouter } from './routes/support';
import { uploadsRouter } from './routes/uploads';
import { webhooksRouter } from './routes/webhooks';
import { adminRouter } from './routes/admin';
import { publicMessageRouter } from './routes/publicMessage';

export function createApp() {
  ensureUploadDirectory();
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use((req, res, next) => {
    const requestId = req.header('x-request-id') ?? crypto.randomUUID();
    res.setHeader('x-request-id', requestId);
    next();
  });

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      referrerPolicy: { policy: 'no-referrer' },
    }),
  );
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || config.corsOrigins.includes(origin) || config.corsOrigins.includes('*')) callback(null, true);
        else callback(null, false);
      },
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Authorization', 'Content-Type', 'x-request-id'],
      exposedHeaders: ['x-request-id', 'Content-Disposition'],
      maxAge: 86400,
    }),
  );

  app.use(
    express.json({
      limit: '1mb',
      verify: (req, _res, buffer) => {
        if (req.url?.split('?')[0] === '/api/v1/webhooks/paystack') {
          (req as express.Request).rawBody = Buffer.from(buffer);
        }
      },
    }),
  );
  app.use(express.urlencoded({ extended: false, limit: '1mb' }));

  app.get('/health', (_req, res) => {
    res.json({
      data: {
        status: 'ok',
        mode: isPaymentSimulation ? 'simulation' : 'live',
        environment: config.env,
        simulatedPaymentsEnabled: simulationsAllowed,
        timestamp: new Date().toISOString(),
      },
    });
  });

  app.use(
    '/uploads',
    express.static(config.uploadDir, {
      maxAge: '7d',
      immutable: true,
      index: false,
      setHeaders: (res) => {
        res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
        res.setHeader('X-Content-Type-Options', 'nosniff');
      },
    }),
  );

  app.use('/m', publicMessageRouter);

  app.use('/api', generalLimiter);

  const api = express.Router();
  api.get('/health', (_req, res) => {
    res.json({
      data: {
        status: 'ok',
        mode: isPaymentSimulation ? 'simulation' : 'live',
        environment: config.env,
        simulatedPaymentsEnabled: simulationsAllowed,
        timestamp: new Date().toISOString(),
      },
    });
  });
  api.use('/auth', authRouter);
  api.use('/collections', collectionsRouter);
  api.use('/templates', templatesRouter);
  api.use('/fees', feesRouter);
  api.use('/recipients', recipientsRouter);
  api.use('/messages', messagesRouter);
  api.use('/payments', paymentsRouter);
  api.use('/transactions', transactionsRouter);
  api.use('/notifications', notificationsRouter);
  api.use('/device-tokens', deviceTokensRouter);
  api.use('/support', supportRouter);
  api.use('/uploads', uploadsRouter);
  api.use('/webhooks', webhooksRouter);
  api.use('/admin', adminRouter);

  app.use('/api/v1', api);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
