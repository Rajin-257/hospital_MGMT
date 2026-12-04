import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { asyncHandler } from '../shared/asyncHandler.js';
import { validate } from '../shared/validate.js';
import * as controller from './public.controller.js';
import { searchSchema, verifySchema } from './public.validation.js';

const publicLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests', code: 'RATE_LIMIT' },
});

const router = Router();

router.post(
  '/report/lookup',
  publicLimiter,
  validate(searchSchema),
  asyncHandler(controller.lookup)
);
router.post(
  '/report/search',
  publicLimiter,
  validate(searchSchema),
  asyncHandler(controller.search)
);
router.post(
  '/report/verify',
  publicLimiter,
  validate(verifySchema),
  asyncHandler(controller.verify)
);
router.get('/report/:token/view', publicLimiter, asyncHandler(controller.viewFile));
router.get('/report/:token/download', publicLimiter, asyncHandler(controller.downloadFile));
router.get('/report/:token', publicLimiter, asyncHandler(controller.view));

export default router;
