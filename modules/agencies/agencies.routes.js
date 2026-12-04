import { Router } from 'express';
import { asyncHandler } from '../shared/asyncHandler.js';
import { validate } from '../shared/validate.js';
import { requireAuth, requireRoles } from '../auth/auth.middleware.js';
import * as controller from './agencies.controller.js';
import { agencyListSchema } from './agencies.validation.js';

const router = Router();

router.use(requireAuth, requireRoles('AGENCY'));

router.get('/dashboard', asyncHandler(controller.dashboard));
router.get('/reports', validate(agencyListSchema, 'query'), asyncHandler(controller.listReports));
router.get('/reports/:id', asyncHandler(controller.getReport));
router.get('/workers', validate(agencyListSchema, 'query'), asyncHandler(controller.listWorkers));

export default router;
