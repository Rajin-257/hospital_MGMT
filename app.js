import path from 'path';
import fs from 'fs';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import pinoHttp from 'pino-http';
import { fileURLToPath } from 'url';
import { env } from './config/environment.js';
import { logger } from './config/logger.js';
import { createSessionMiddleware } from './config/session.js';
import { ensureReportStorage } from './config/upload.js';
import { attachSessionUser } from './modules/auth/auth.middleware.js';
import { csrfProtection, ensureCsrfToken } from './modules/auth/csrf.middleware.js';
import { fail } from './modules/shared/response.js';
import { AppError } from './modules/shared/errors.js';
import { writeAudit } from './modules/audit/audit.service.js';

import authRoutes from './modules/auth/auth.routes.js';
import adminRoutes from './modules/admin/admin.routes.js';
import hospitalRoutes from './modules/hospitals/hospitals.routes.js';
import agencyRoutes from './modules/agencies/agencies.routes.js';
import dashboardRoutes from './modules/dashboard/dashboard.routes.js';
import publicRoutes from './modules/public/public.routes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp() {
  ensureReportStorage();

  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: env.isProd
        ? {
            useDefaults: true,
            directives: {
              'default-src': ["'self'"],
              'script-src': ["'self'"],
              'style-src': ["'self'", "'unsafe-inline'"],
              'img-src': ["'self'", 'data:'],
              'connect-src': ["'self'"],
            },
          }
        : false,
    })
  );

  app.use(
    cors({
      origin: env.isProd ? env.appUrl : true,
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  app.use(createSessionMiddleware());
  app.use(attachSessionUser);
  app.use('/api/', ensureCsrfToken);
  app.use('/api/', csrfProtection);

  app.use(
    pinoHttp({
      logger,
      autoLogging: {
        ignore: (req) => req.url === '/api/v1/health',
      },
    })
  );

  app.use(
    '/api/',
    rateLimit({
      windowMs: 60 * 1000,
      max: 120,
      standardHeaders: true,
      legacyHeaders: false,
    })
  );

  app.get('/api/v1/health', (_req, res) => {
    res.json({ success: true, name: env.appName, status: 'ok' });
  });

  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/admin', adminRoutes);
  app.use('/api/v1/hospital', hospitalRoutes);
  app.use('/api/v1/agency', agencyRoutes);
  app.use('/api/v1/dashboard', dashboardRoutes);
  app.use('/api/v1/public', publicRoutes);

  const clientDist = path.join(__dirname, 'client', 'dist');
  if (fs.existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      return res.sendFile(path.join(clientDist, 'index.html'));
    });
  }

  app.use((req, res) => {
    if (req.path.startsWith('/api/')) {
      return fail(res, 404, 'Not found', 'NOT_FOUND');
    }
    return res.status(404).send('Not found');
  });

  app.use((err, req, res, _next) => {
    if (err instanceof AppError) {
      if (err.statusCode === 401 || err.statusCode === 403) {
        writeAudit({
          userId: req.session?.userId || null,
          action: 'ACCESS_DENIED',
          metadata: { code: err.code, path: req.originalUrl },
          ipAddress: req.ip,
        });
      }
      return fail(res, err.statusCode, err.message, err.code, err.details);
    }
    logger.error({ err }, 'Unhandled error');
    return fail(res, 500, 'Internal server error', 'INTERNAL_ERROR');
  });

  return app;
}
