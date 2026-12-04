import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { randomToken } from '../../config/security.js';
import { asyncHandler } from '../shared/asyncHandler.js';
import { validate } from '../shared/validate.js';
import { requireAuth } from './auth.middleware.js';
import * as controller from './auth.controller.js';
import { changePasswordSchema, loginSchema } from './auth.validation.js';

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many login attempts', code: 'RATE_LIMIT' },
});

const router = Router();

router.get('/csrf', (req, res) => {
  if (!req.session.csrfToken) {
    req.session.csrfToken = randomToken(24);
  }
  res.json({ success: true, data: { csrfToken: req.session.csrfToken } });
});

router.post('/login', loginLimiter, validate(loginSchema), asyncHandler(controller.login));
router.post('/logout', requireAuth, asyncHandler(controller.logout));
router.get('/me', requireAuth, asyncHandler(controller.me));
router.post(
  '/change-password',
  requireAuth,
  validate(changePasswordSchema),
  asyncHandler(controller.changePassword)
);

export default router;
