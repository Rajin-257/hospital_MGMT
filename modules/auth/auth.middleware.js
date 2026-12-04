import { writeAudit } from '../audit/audit.service.js';
import { forbidden, unauthorized } from '../shared/errors.js';

export function requireAuth(req, _res, next) {
  if (!req.session?.userId) {
    return next(unauthorized());
  }
  return next();
}

export function requireRoles(...roles) {
  return (req, _res, next) => {
    if (!req.session?.userId) {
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
      return next(forbidden('Insufficient permissions'));
    }
    return next();
  };
}

export function attachSessionUser(req, _res, next) {
  req.user = req.session?.userId
    ? {
        id: req.session.userId,
        username: req.session.username,
        role: req.session.role,
        hospitalId: req.session.hospitalId || null,
        agencyId: req.session.agencyId || null,
      }
    : null;
  next();
}
