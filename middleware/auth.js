import { writeAudit } from '../utils/audit.js';
import { forbidden, unauthorized } from '../utils/errors.js';

export function attachSessionUser(req, res, next) {
  req.user = req.session?.userId
    ? {
        id: req.session.userId,
        username: req.session.username,
        role: req.session.role,
        hospitalId: req.session.hospitalId || null,
        agencyId: req.session.agencyId || null,
        hospitalName: req.session.hospitalName || null,
        agencyName: req.session.agencyName || null,
      }
    : null;
  res.locals.user = req.user;
  next();
}

export function requireAuth(req, res, next) {
  if (!req.session?.userId) {
    if (req.accepts('html')) {
      return res.redirect('/login');
    }
    return next(unauthorized());
  }
  return next();
}

export function requireRoles(...roles) {
  return (req, res, next) => {
    if (!req.session?.userId) {
      if (req.accepts('html')) return res.redirect('/login');
      return next(unauthorized());
    }
    if (!roles.includes(req.session.role)) {
      writeAudit({
        userId: req.session.userId,
        action: 'ACCESS_DENIED',
        metadata: {
          reason: 'forbidden_role',
          role: req.session.role,
          required: roles,
          path: req.originalUrl,
        },
        ipAddress: req.ip,
      });
      if (req.accepts('html')) {
        req.session.flash = { error: 'Insufficient permissions' };
        return res.redirect('/app');
      }
      return next(forbidden('Insufficient permissions'));
    }
    return next();
  };
}

export function guestOnly(req, res, next) {
  if (req.session?.userId) return res.redirect('/app');
  return next();
}
