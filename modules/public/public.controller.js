import * as publicService from './public.service.js';
import { ok } from '../shared/response.js';

export async function lookup(req, res) {
  const data = await publicService.lookupByPassport(req.body.passportNumber, req.ip);
  return ok(res, data);
}

export async function search(req, res) {
  const data = await publicService.searchByPassport(req.body.passportNumber, req.ip);
  return ok(res, data);
}

export async function verify(req, res) {
  const data = await publicService.verifyIdentity({
    passportNumber: req.body.passportNumber,
    workerName: req.body.workerName,
    ipAddress: req.ip,
  });
  return ok(res, data, 'Verified');
}

export async function view(req, res) {
  const data = await publicService.getPublicReport(req.params.token, req.ip);
  return ok(res, data);
}

export async function viewFile(req, res) {
  const file = await publicService.getPublicReportFile(req.params.token, req.ip);
  res.setHeader('Content-Type', file.mimeType);
  res.setHeader(
    'Content-Disposition',
    `inline; filename="${encodeURIComponent(file.filename)}"`
  );
  return res.sendFile(file.absolute);
}

export async function downloadFile(req, res) {
  const file = await publicService.getPublicReportFile(req.params.token, req.ip);
  res.setHeader('Content-Type', file.mimeType);
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${encodeURIComponent(file.filename)}"`
  );
  return res.sendFile(file.absolute);
}
