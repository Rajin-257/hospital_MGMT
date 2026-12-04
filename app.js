import path from 'path';
import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import pinoHttp from 'pino-http';
import expressLayouts from 'express-ejs-layouts';
import { fileURLToPath } from 'url';
import { env } from './config/environment.js';
import { logger } from './config/logger.js';
import { createSessionMiddleware } from './config/session.js';
import { ensureReportStorage } from './config/upload.js';
import { attachSessionUser } from './middleware/auth.js';
import { csrfProtection, ensureCsrfToken } from './middleware/csrf.js';
import { flashMiddleware } from './middleware/flash.js';
import { AppError } from './utils/errors.js';
import { writeAudit } from './utils/audit.js';
import {
  attendLabel,
  formatDate,
  formatDateTime,
  statusLabel,
} from './utils/dates.js';
import routes from './routes/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp() {
  ensureReportStorage();

  const app = express();
  app.set('trust proxy', 1);
  app.set('sessionCookieName', env.sessionCookieName);

  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, 'views'));
  app.use(expressLayouts);
  app.set('layout', 'layouts/main');
  app.set('layout extractScripts', true);
  app.set('layout extractStyles', true);

  app.locals.appName = env.appName;
  app.locals.formatDate = formatDate;
  app.locals.formatDateTime = formatDateTime;
  app.locals.statusLabel = statusLabel;
  app.locals.attendLabel = attendLabel;

  app.use(
    helmet({
      contentSecurityPolicy: env.isProd
        ? {
            useDefaults: true,
            directives: {
              'default-src': ["'self'"],
              'script-src': ["'self'"],
              'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
              'font-src': ["'self'", 'https://fonts.gstatic.com'],
              'img-src': ["'self'", 'data:', 'https:'],
              'connect-src': ["'self'"],
            },
          }
        : false,
    })
  );

  app.use(express.urlencoded({ extended: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use(express.static(path.join(__dirname, 'public')));
  app.use(createSessionMiddleware());
  app.use(attachSessionUser);
  app.use((req, res, next) => {
    res.locals.currentPath = req.path;
    next();
  });
  app.use(ensureCsrfToken);
  app.use(csrfProtection);
  app.use(flashMiddleware);

  app.use(
    pinoHttp({
      logger,
      autoLogging: {
        ignore: (req) => req.url === '/health',
      },
    })
  );

  app.use(
    rateLimit({
      windowMs: 60 * 1000,
      max: 120,
      standardHeaders: true,
      legacyHeaders: false,
    })
  );

  app.get('/health', (_req, res) => {
    res.json({ success: true, name: env.appName, status: 'ok' });
  });

  app.use(routes);

  app.use((req, res) => {
    if (req.accepts('html')) {
      return res.status(404).render('pages/public/not-found', {
        title: 'Not found',
        layout: 'layouts/public',
      });
    }
    return res.status(404).json({ success: false, message: 'Not found' });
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

      if (req.accepts('html')) {
        if (err.statusCode === 401) return res.redirect('/login');
        res.locals.flash = { error: err.message };
        return res.status(err.statusCode).render('pages/public/error', {
          title: 'Error',
          layout: 'layouts/public',
          message: err.message,
          statusCode: err.statusCode,
        });
      }

      return res.status(err.statusCode).json({
        success: false,
        message: err.message,
        code: err.code,
        details: err.details,
      });
    }

    logger.error({ err }, 'Unhandled error');
    if (req.accepts('html')) {
      return res.status(500).render('pages/public/error', {
        title: 'Error',
        layout: 'layouts/public',
        message: 'Internal server error',
        statusCode: 500,
      });
    }
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
      code: 'INTERNAL_ERROR',
    });
  });

  return app;
}
