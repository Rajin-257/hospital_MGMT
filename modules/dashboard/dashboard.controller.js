import * as dashboardService from './dashboard.service.js';
import { ok } from '../shared/response.js';
import { forbidden } from '../shared/errors.js';

export async function getDashboard(req, res) {
  const { role, hospitalId, agencyId } = req.user;
  if (role === 'SUPER_ADMIN') {
    return ok(res, await dashboardService.getAdminDashboard());
  }
  if (role === 'HOSPITAL') {
    return ok(res, await dashboardService.getHospitalDashboard(hospitalId));
  }
  if (role === 'AGENCY') {
    return ok(res, await dashboardService.getAgencyDashboard(agencyId));
  }
  throw forbidden();
}
