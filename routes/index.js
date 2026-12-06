import { Router } from 'express';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { guestOnly, requireAuth, requireRoles } from '../middleware/auth.js';
import { reportUpload } from '../config/upload.js';

import * as auth from '../controllers/auth.controller.js';
import * as pub from '../controllers/public.controller.js';
import * as dashboard from '../controllers/dashboard.controller.js';
import * as admin from '../controllers/admin.controller.js';
import * as hospitalAgencies from '../controllers/hospitalAgencies.controller.js';
import * as workers from '../controllers/workers.controller.js';
import * as reports from '../controllers/reports.controller.js';

const router = Router();

// Public
router.get('/', asyncHandler(pub.showFindReport));
router.post('/find-report', asyncHandler(pub.lookupReport));
router.get('/public/report/:token/view', asyncHandler(pub.viewPublicFile));
router.get('/public/report/:token/download', asyncHandler(pub.viewPublicFile));

// Auth
router.get('/login', guestOnly, auth.showLogin);
router.post('/login', guestOnly, asyncHandler(auth.login));
router.post('/logout', requireAuth, asyncHandler(auth.logout));

// App shell
router.get('/app', requireAuth, asyncHandler(dashboard.showDashboard));
router.get('/app/account', requireAuth, asyncHandler(auth.showAccount));
router.post('/app/account/password', requireAuth, asyncHandler(auth.changePassword));

// Super admin
router.get(
  '/app/hospitals',
  requireAuth,
  requireRoles('SUPER_ADMIN'),
  asyncHandler(admin.listHospitals)
);
router.post(
  '/app/hospitals',
  requireAuth,
  requireRoles('SUPER_ADMIN'),
  asyncHandler(admin.createHospital)
);
router.post(
  '/app/hospitals/:id/update',
  requireAuth,
  requireRoles('SUPER_ADMIN'),
  asyncHandler(admin.updateHospital)
);
router.post(
  '/app/hospitals/:id/delete',
  requireAuth,
  requireRoles('SUPER_ADMIN'),
  asyncHandler(admin.deleteHospital)
);
router.get(
  '/app/agencies',
  requireAuth,
  requireRoles('SUPER_ADMIN'),
  asyncHandler(admin.listAgencies)
);
router.post(
  '/app/agencies',
  requireAuth,
  requireRoles('SUPER_ADMIN'),
  asyncHandler(admin.createAgency)
);
router.post(
  '/app/agencies/:id/update',
  requireAuth,
  requireRoles('SUPER_ADMIN'),
  asyncHandler(admin.updateAgency)
);
router.post(
  '/app/agencies/:id/delete',
  requireAuth,
  requireRoles('SUPER_ADMIN'),
  asyncHandler(admin.deleteAgency)
);

// Hospital
router.get(
  '/app/hospital-agencies',
  requireAuth,
  requireRoles('HOSPITAL'),
  asyncHandler(hospitalAgencies.list)
);
router.post(
  '/app/hospital-agencies',
  requireAuth,
  requireRoles('HOSPITAL'),
  asyncHandler(hospitalAgencies.create)
);
router.post(
  '/app/hospital-agencies/:id/update',
  requireAuth,
  requireRoles('HOSPITAL'),
  asyncHandler(hospitalAgencies.update)
);
router.post(
  '/app/hospital-agencies/:id/delete',
  requireAuth,
  requireRoles('HOSPITAL'),
  asyncHandler(hospitalAgencies.remove)
);
router.get(
  '/app/workers',
  requireAuth,
  requireRoles('HOSPITAL'),
  asyncHandler(workers.list)
);
router.post(
  '/app/workers',
  requireAuth,
  requireRoles('HOSPITAL'),
  asyncHandler(workers.create)
);
router.get(
  '/app/workers/:id',
  requireAuth,
  requireRoles('HOSPITAL'),
  asyncHandler(workers.show)
);
router.post(
  '/app/workers/:id/update',
  requireAuth,
  requireRoles('HOSPITAL'),
  asyncHandler(workers.update)
);
router.post(
  '/app/workers/:id/delete',
  requireAuth,
  requireRoles('HOSPITAL'),
  asyncHandler(workers.remove)
);
router.post(
  '/app/workers/:id/attend',
  requireAuth,
  requireRoles('HOSPITAL'),
  asyncHandler(workers.updateAttend)
);
router.post(
  '/app/workers/:id/reports',
  requireAuth,
  requireRoles('HOSPITAL'),
  reportUpload.single('report'),
  asyncHandler(workers.uploadReport)
);
router.get(
  '/app/reports',
  requireAuth,
  requireRoles('HOSPITAL'),
  asyncHandler(reports.hospitalReports)
);
router.post(
  '/app/reports/:id/update',
  requireAuth,
  requireRoles('HOSPITAL'),
  reportUpload.single('report'),
  asyncHandler(reports.updateReport)
);
router.post(
  '/app/reports/:id/delete',
  requireAuth,
  requireRoles('HOSPITAL'),
  asyncHandler(reports.deleteReport)
);

// Agency
router.get(
  '/app/agency-reports',
  requireAuth,
  requireRoles('AGENCY'),
  asyncHandler(reports.agencyReports)
);

// Shared report file access
router.get(
  '/app/reports/:id/file',
  requireAuth,
  requireRoles('HOSPITAL', 'AGENCY'),
  asyncHandler(reports.downloadFile)
);

export default router;
