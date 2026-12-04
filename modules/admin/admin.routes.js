import { Router } from 'express';
import { asyncHandler } from '../shared/asyncHandler.js';
import { validate } from '../shared/validate.js';
import { requireAuth, requireRoles } from '../auth/auth.middleware.js';
import * as controller from './admin.controller.js';
import { createAgencySchema, createHospitalSchema } from './admin.validation.js';

const router = Router();

router.use(requireAuth, requireRoles('SUPER_ADMIN'));

router.post('/hospitals', validate(createHospitalSchema), asyncHandler(controller.createHospital));
router.get('/hospitals', asyncHandler(controller.listHospitals));
router.get('/hospitals/:id', asyncHandler(controller.getHospital));

router.post('/agencies', validate(createAgencySchema), asyncHandler(controller.createAgency));
router.get('/agencies', asyncHandler(controller.listAgencies));

export default router;
