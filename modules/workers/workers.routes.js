import { Router } from 'express';
import { asyncHandler } from '../shared/asyncHandler.js';
import { validate } from '../shared/validate.js';
import { requireAuth, requireRoles } from '../auth/auth.middleware.js';
import * as controller from './workers.controller.js';
import {
  registerWorkerSchema,
  searchWorkersSchema,
  updateAttendSchema,
} from './workers.validation.js';

const router = Router();

router.use(requireAuth, requireRoles('HOSPITAL'));

router.get('/agencies', asyncHandler(controller.listAgencies));
router.post('/', validate(registerWorkerSchema), asyncHandler(controller.registerWorker));
router.get('/', validate(searchWorkersSchema, 'query'), asyncHandler(controller.listWorkers));
router.get('/:id', asyncHandler(controller.getWorker));
router.patch(
  '/:id/attend',
  validate(updateAttendSchema),
  asyncHandler(controller.updateAttend)
);

export default router;
