import { randomToken } from '../../config/security.js';
import { AppError } from '../shared/errors.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function isExempt(req) {
  const full = (req.originalUrl || req.url || '').split('?')[0];
  return (
    full === '/api/v1/health' ||
    full === '/api/v1/auth/csrf' ||
    full.startsWith('/api/v1/public/')
  );
}

export function ensureCsrfToken(req, _res, next) {
  if (req.session && !req.session.csrfToken) {
    req.session.csrfToken = randomToken(24);
  }
  next();
}

export function csrfProtection(req, _res, next) {
  if (SAFE_METHODS.has(req.method) || isExempt(req)) {
    return next();
  }

  const header = req.get('x-csrf-token');
  if (!header || !req.session?.csrfToken || header !== req.session.csrfToken) {
    return next(new AppError('Invalid CSRF token', 403, 'CSRF_INVALID'));
  }
  return next();
}
