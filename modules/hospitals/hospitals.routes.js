import { Router } from 'express';
import workersRoutes from '../workers/workers.routes.js';
import reportsRoutes, { workerReportRouter } from '../reports/reports.routes.js';
import hospitalAgenciesRoutes from '../agencies/hospitalAgencies.routes.js';

const router = Router();

router.use('/agencies', hospitalAgenciesRoutes);
router.use('/workers', workersRoutes);
router.use('/workers/:id/reports', workerReportRouter);
router.use('/reports', reportsRoutes);

export default router;
