import * as adminService from './admin.service.js';
import { created, ok } from '../shared/response.js';
import { notFound } from '../shared/errors.js';

export async function createHospital(req, res) {
  const data = await adminService.createHospital(req.body, req.user, req.ip);
  return created(res, data, 'Hospital created');
}

export async function listHospitals(_req, res) {
  const data = await adminService.listHospitals();
  return ok(res, data);
}

export async function getHospital(req, res) {
  const data = await adminService.getHospital(req.params.id);
  if (!data) throw notFound('Hospital not found');
  return ok(res, data);
}

export async function createAgency(req, res) {
  const data = await adminService.createAgency(req.body, req.user, req.ip);
  return created(res, data, 'Agency created');
}

export async function listAgencies(_req, res) {
  const data = await adminService.listAgencies();
  return ok(res, data);
}
