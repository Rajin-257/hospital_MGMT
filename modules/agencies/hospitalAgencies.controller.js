import * as agenciesService from './agencies.service.js';
import { created, ok } from '../shared/response.js';

export async function listAgencies(req, res) {
  const data = await agenciesService.listHospitalAgencies(req.user.hospitalId, {
    name: req.query.name || undefined,
    dateFrom: req.query.dateFrom || undefined,
    dateTo: req.query.dateTo || undefined,
  });
  return ok(res, data);
}

export async function createAgency(req, res) {
  const data = await agenciesService.createHospitalAgency(req.body, req.user, req.ip);
  return created(res, data, 'Agency created');
}
