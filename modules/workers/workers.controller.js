import * as workersService from './workers.service.js';
import { created, ok } from '../shared/response.js';

export async function registerWorker(req, res) {
  const data = await workersService.registerWorker(req.body, req.user, req.ip);
  return created(res, data, 'Worker registered');
}

export async function listWorkers(req, res) {
  const data = await workersService.listWorkers({
    hospitalId: req.user.hospitalId,
    q: req.query.q,
    passport: req.query.passport,
    agencyId: req.query.agencyId || undefined,
    status: req.query.status || undefined,
    dateFrom: req.query.dateFrom,
    dateTo: req.query.dateTo,
    page: req.query.page,
    pageSize: req.query.pageSize,
  });
  return ok(res, data);
}

export async function getWorker(req, res) {
  const data = await workersService.getWorkerForHospital(req.params.id, req.user.hospitalId);
  return ok(res, data);
}

export async function updateAttend(req, res) {
  const data = await workersService.updateAttend({
    workerId: req.params.id,
    hospitalId: req.user.hospitalId,
    attend: req.body.attend,
    actor: req.user,
    ipAddress: req.ip,
  });
  return ok(res, data, 'Attend updated');
}

export async function listAgencies(req, res) {
  const data = await workersService.listAgenciesForHospital(req.user.hospitalId);
  return ok(res, data);
}
