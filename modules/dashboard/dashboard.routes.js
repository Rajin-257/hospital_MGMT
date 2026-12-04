import { Router } from 'express';
import { asyncHandler } from '../shared/asyncHandler.js';
import { requireAuth, requireRoles } from '../auth/auth.middleware.js';
import * as controller from './dashboard.controller.js';

const router = Router();

router.get(
  '/',
  requireAuth,
  requireRoles('SUPER_ADMIN', 'HOSPITAL', 'AGENCY'),
  asyncHandler(controller.getDashboard)
);

export default router;
