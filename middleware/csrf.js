import { randomToken } from '../config/security.js';
import { AppError } from '../utils/errors.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function isExempt(req) {
  const full = (req.originalUrl || req.url || '').split('?')[0];
  return full === '/health' || full.startsWith('/public/report/');
}

export function ensureCsrfToken(req, res, next) {
  if (req.session && !req.session.csrfToken) {
    req.session.csrfToken = randomToken(24);
  }
  res.locals.csrfToken = req.session?.csrfToken || '';
  next();
}

export function csrfProtection(req, _res, next) {
  if (SAFE_METHODS.has(req.method) || isExempt(req)) {
    return next();
  }

  const token =
    req.get('x-csrf-token') || req.body?._csrf || req.query?._csrf || null;

  if (!token || !req.session?.csrfToken || token !== req.session.csrfToken) {
    return next(new AppError('Invalid CSRF token', 403, 'CSRF_INVALID'));
  }
  return next();
}
