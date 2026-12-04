import { Router } from 'express';
import { asyncHandler } from '../shared/asyncHandler.js';
import { validate } from '../shared/validate.js';
import { requireAuth, requireRoles } from '../auth/auth.middleware.js';
import * as controller from './hospitalAgencies.controller.js';
import {
  createHospitalAgencySchema,
  listHospitalAgenciesSchema,
} from './agencies.validation.js';

const router = Router();

router.use(requireAuth, requireRoles('HOSPITAL'));

router.get(
  '/',
  validate(listHospitalAgenciesSchema, 'query'),
  asyncHandler(controller.listAgencies)
);
router.post('/', validate(createHospitalAgencySchema), asyncHandler(controller.createAgency));

export default router;
