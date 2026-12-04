import * as agenciesService from './agencies.service.js';
import { ok } from '../shared/response.js';

export async function dashboard(req, res) {
  const data = await agenciesService.getDashboard(req.user.agencyId);
  return ok(res, data);
}

export async function listReports(req, res) {
  const data = await agenciesService.listAgencyReports({
    agencyId: req.user.agencyId,
    q: req.query.q,
    passport: req.query.passport || undefined,
    status: req.query.status || undefined,
    dateFrom: req.query.dateFrom,
    dateTo: req.query.dateTo,
    page: req.query.page,
    pageSize: req.query.pageSize,
  });
  return ok(res, data);
}

export async function getReport(req, res) {
  const data = await agenciesService.getAgencyReport(req.params.id, req.user.agencyId);
  return ok(res, data);
}

export async function listWorkers(req, res) {
  const data = await agenciesService.listAgencyWorkers({
    agencyId: req.user.agencyId,
    q: req.query.q,
    passport: req.query.passport,
    page: req.query.page,
    pageSize: req.query.pageSize,
  });
  return ok(res, data);
}
