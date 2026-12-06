import fs from 'fs';
import { Op } from 'sequelize';
import {
  sequelize,
  Worker,
  Agency,
  Hospital,
  MedicalReport,
  ReportStatusHistory,
  PublicReportAccessToken,
} from '../models/index.js';
import {
  decryptPassport,
  encryptPassport,
  passportLookupHash,
} from '../config/security.js';
import { forbidden, notFound } from '../utils/errors.js';
import { writeAudit } from '../utils/audit.js';
import {
  parseDayEnd,
  parseDayStart,
  formatDate,
  formatDateTime,
  todayInputValue,
  statusLabel,
  attendLabel,
} from '../utils/dates.js';
import { AppError } from '../utils/errors.js';
import {
  REPORT_STATUSES,
  discardUpload,
  removeStoredFile,
  isPdfUpload,
  fileColumns,
} from '../utils/reportFiles.js';

async function nextWorkerCode(hospitalId, transaction) {
  // Use highest existing number (not count) so deletions never cause collisions
  const rows = await Worker.findAll({
    where: { hospitalId },
    attributes: ['workerCode'],
    transaction,
    paranoid: false,
  });
  let max = 0;
  for (const r of rows) {
    const m = /^W(\d+)$/.exec(r.workerCode || '');
    if (m) max = Math.max(max, parseInt(m[1], 10));
  }
  return `W${String(max + 1).padStart(5, '0')}`;
}

async function loadAgencies(hospitalId, includeAgencyId = null) {
  const where = {
    [Op.or]: [{ hospitalId }, { hospitalId: null }],
  };
  if (includeAgencyId) {
    where[Op.and] = [
      {
        [Op.or]: [{ status: 'ACTIVE' }, { id: includeAgencyId }],
      },
    ];
  } else {
    where.status = 'ACTIVE';
  }

  return Agency.findAll({
    where,
    attributes: ['id', 'name'],
    order: [['name', 'ASC']],
  });
}

function mapWorkerRow(w, index) {
  const passport = decryptPassport(w.passportEncrypted);
  const report = w.reports?.[0] || null;
  return {
    id: w.id,
    sl: index + 1,
    workerCode: w.workerCode,
    name: w.name,
    entryDate: formatDate(w.entryDate),
    attend: w.attend,
    attendLabel: attendLabel(w.attend),
    passportNumber: passport,
    agencyName: w.agency?.name || '—',
    reportsCount: w.reports?.length || 0,
    latestStatus: report?.status || null,
    latestStatusLabel: statusLabel(report?.status),
    latestUploadedAt: formatDateTime(report?.uploadedAt),
  };
}

export async function list(req, res) {
  if (!req.user.hospitalId) throw forbidden('Hospital context required');

  const filters = {
    agencyId: String(req.query.agencyId || ''),
    dateFrom: String(req.query.dateFrom || ''),
    dateTo: String(req.query.dateTo || ''),
    status: String(req.query.status || ''),
    passport: String(req.query.passport || '').trim(),
  };

  const where = { hospitalId: req.user.hospitalId };
  if (filters.agencyId) where.agencyId = filters.agencyId;
  if (filters.passport) where.passportLookupHash = passportLookupHash(filters.passport);

  const gte = parseDayStart(filters.dateFrom);
  const lte = parseDayEnd(filters.dateTo);
  if (gte || lte) {
    where.entryDate = {
      ...(gte ? { [Op.gte]: gte.toISOString().slice(0, 10) } : {}),
      ...(lte ? { [Op.lte]: lte.toISOString().slice(0, 10) } : {}),
    };
  }

  const workers = await Worker.findAll({
    where,
    include: [
      { model: Agency, as: 'agency' },
      { model: Hospital, as: 'hospital' },
      {
        model: MedicalReport,
        as: 'reports',
        separate: true,
        limit: 1,
        order: [['uploaded_at', 'DESC']],
      },
    ],
    order: [
      ['entry_date', 'DESC'],
      ['created_at', 'DESC'],
    ],
  });

  let filtered = workers;
  if (filters.status === 'NO_REPORT') {
    filtered = workers.filter((w) => !w.reports?.[0]);
  } else if (filters.status) {
    filtered = workers.filter((w) => w.reports?.[0]?.status === filters.status);
  }

  const items = filtered.map((w, i) => mapWorkerRow(w, i));
  const editId = String(req.query.edit || '').trim();
  const editSource = editId ? filtered.find((w) => w.id === editId) : null;
  const agencies = await loadAgencies(
    req.user.hospitalId,
    editSource ? editSource.agencyId : null
  );
  const editItem = editSource
    ? {
        id: editSource.id,
        name: editSource.name,
        passportNumber: decryptPassport(editSource.passportEncrypted),
        agencyId: editSource.agencyId,
        entryDate: String(editSource.entryDate).slice(0, 10),
        attend: editSource.attend,
      }
    : null;

  res.render('pages/hospital/workers', {
    title: 'Workers',
    layout: 'layouts/app',
    items,
    agencies,
    filters,
    emptyMessage: filtered.length === 0 ? 'No worker found' : null,
    showForm: req.query.create === '1' || Boolean(req.session.formData) || Boolean(editItem),
    editId: editItem ? editItem.id : null,
    form: req.session.formData || editItem || {
      name: '',
      passportNumber: '',
      agencyId: '',
      entryDate: todayInputValue(),
      attend: 'PENDING',
    },
  });
  delete req.session.formData;
}

export async function create(req, res) {
  if (!req.user.hospitalId) throw forbidden('Hospital context required');

  const payload = {
    name: String(req.body.name || '').trim(),
    passportNumber: String(req.body.passportNumber || '').trim(),
    agencyId: String(req.body.agencyId || '').trim(),
    entryDate: String(req.body.entryDate || todayInputValue()),
  };

  const fail = (message) => {
    req.session.formData = payload;
    res.flash('error', message);
    return res.redirect('/app/workers?create=1');
  };

  if (!payload.name || !payload.passportNumber || !payload.agencyId) {
    return fail('Name, passport and agency are required');
  }

  const agency = await Agency.findOne({
    where: {
      id: payload.agencyId,
      status: 'ACTIVE',
      [Op.or]: [{ hospitalId: req.user.hospitalId }, { hospitalId: null }],
    },
  });
  if (!agency) return fail('Agency not found for this hospital');

  if (!agency.hospitalId) {
    await agency.update({ hospitalId: req.user.hospitalId });
  }

  const lookup = passportLookupHash(payload.passportNumber);
  const existing = await Worker.findOne({
    where: {
      hospitalId: req.user.hospitalId,
      passportLookupHash: lookup,
    },
  });
  if (existing) return fail('Worker with this passport already registered at this hospital');

  const entryDate = parseDayStart(payload.entryDate) || new Date();

  let worker;
  for (let attempt = 0; attempt < 5 && !worker; attempt += 1) {
    try {
      worker = await sequelize.transaction(async (t) => {
        const workerCode = await nextWorkerCode(req.user.hospitalId, t);
        return Worker.create(
          {
            name: payload.name,
            hospitalId: req.user.hospitalId,
            agencyId: payload.agencyId,
            workerCode,
            entryDate: entryDate.toISOString().slice(0, 10),
            attend: 'PENDING',
            passportEncrypted: encryptPassport(payload.passportNumber),
            passportLookupHash: lookup,
            createdById: req.user.id,
          },
          { transaction: t }
        );
      });
    } catch (err) {
      if (err?.name === 'SequelizeUniqueConstraintError' && attempt < 4) continue;
      if (err?.name === 'SequelizeUniqueConstraintError') {
        return fail('Could not generate a unique worker code, please try again');
      }
      throw err;
    }
  }

  await writeAudit({
    userId: req.user.id,
    action: 'WORKER_REGISTERED',
    entityType: 'worker',
    entityId: worker.id,
    metadata: {
      hospitalId: req.user.hospitalId,
      agencyId: payload.agencyId,
      workerCode: worker.workerCode,
    },
    ipAddress: req.ip,
  });

  res.flash('success', 'Worker registered');
  return res.redirect('/app/workers');
}

export async function update(req, res) {
  if (!req.user.hospitalId) throw forbidden('Hospital context required');

  const id = String(req.params.id || '').trim();
  const payload = {
    name: String(req.body.name || '').trim(),
    passportNumber: String(req.body.passportNumber || '').trim(),
    agencyId: String(req.body.agencyId || '').trim(),
    entryDate: String(req.body.entryDate || todayInputValue()),
    attend: String(req.body.attend || 'PENDING').toUpperCase(),
  };

  const returnToList = String(req.body.returnTo || '') === 'list';
  const fail = (message) => {
    req.session.formData = payload;
    res.flash('error', message);
    return res.redirect(
      returnToList ? `/app/workers?edit=${id}` : `/app/workers/${id}?edit=1`
    );
  };

  if (!payload.name || !payload.passportNumber || !payload.agencyId) {
    return fail('Name, passport and agency are required');
  }
  if (!['PENDING', 'YES', 'NO'].includes(payload.attend)) {
    return fail('Invalid attend value');
  }

  const worker = await Worker.findOne({
    where: { id, hospitalId: req.user.hospitalId },
  });
  if (!worker) throw notFound('Worker not found');

  const agency = await Agency.findOne({
    where: {
      id: payload.agencyId,
      [Op.and]: [
        { [Op.or]: [{ hospitalId: req.user.hospitalId }, { hospitalId: null }] },
        { [Op.or]: [{ status: 'ACTIVE' }, { id: worker.agencyId }] },
      ],
    },
  });
  if (!agency) return fail('Agency not found for this hospital');

  if (!agency.hospitalId) {
    await agency.update({ hospitalId: req.user.hospitalId });
  }

  const lookup = passportLookupHash(payload.passportNumber);
  const duplicate = await Worker.findOne({
    where: {
      hospitalId: req.user.hospitalId,
      passportLookupHash: lookup,
      id: { [Op.ne]: worker.id },
    },
  });
  if (duplicate) return fail('Another worker with this passport already exists');

  const entryDate = parseDayStart(payload.entryDate) || new Date();

  await worker.update({
    name: payload.name,
    agencyId: payload.agencyId,
    entryDate: entryDate.toISOString().slice(0, 10),
    attend: payload.attend,
    passportEncrypted: encryptPassport(payload.passportNumber),
    passportLookupHash: lookup,
  });

  await writeAudit({
    userId: req.user.id,
    action: 'WORKER_UPDATED',
    entityType: 'worker',
    entityId: worker.id,
    metadata: {
      hospitalId: req.user.hospitalId,
      agencyId: payload.agencyId,
      workerCode: worker.workerCode,
    },
    ipAddress: req.ip,
  });

  res.flash('success', 'Worker updated');
  return res.redirect(`/app/workers/${worker.id}`);
}

export async function remove(req, res) {
  if (!req.user.hospitalId) throw forbidden('Hospital context required');

  const id = String(req.params.id || '').trim();
  const worker = await Worker.findOne({
    where: { id, hospitalId: req.user.hospitalId },
    include: [{ model: MedicalReport, as: 'reports' }],
  });
  if (!worker) throw notFound('Worker not found');

  const reportIds = (worker.reports || []).map((r) => r.id);
  const filePaths = (worker.reports || []).map((r) => r.filePath);

  await sequelize.transaction(async (t) => {
    if (reportIds.length) {
      await ReportStatusHistory.destroy({ where: { reportId: reportIds }, transaction: t });
      await MedicalReport.destroy({ where: { id: reportIds }, transaction: t });
    }
    await PublicReportAccessToken.destroy({ where: { workerId: worker.id }, transaction: t });
    await worker.destroy({ transaction: t });
  });

  for (const filePath of filePaths) {
    removeStoredFile(filePath);
  }

  await writeAudit({
    userId: req.user.id,
    action: 'WORKER_DELETED',
    entityType: 'worker',
    entityId: id,
    metadata: {
      hospitalId: req.user.hospitalId,
      workerCode: worker.workerCode,
      name: worker.name,
      reportsRemoved: reportIds.length,
    },
    ipAddress: req.ip,
  });

  res.flash('success', 'Worker deleted');
  return res.redirect('/app/workers');
}

export async function show(req, res) {
  if (!req.user.hospitalId) throw forbidden('Hospital context required');

  const worker = await Worker.findOne({
    where: { id: req.params.id, hospitalId: req.user.hospitalId },
    include: [
      { model: Agency, as: 'agency' },
      { model: Hospital, as: 'hospital' },
      {
        model: MedicalReport,
        as: 'reports',
        separate: true,
        order: [['uploaded_at', 'DESC']],
      },
    ],
  });
  if (!worker) throw notFound('Worker not found');

  const passport = decryptPassport(worker.passportEncrypted);
  const agencies = await loadAgencies(req.user.hospitalId, worker.agencyId);
  const showEdit = req.query.edit === '1' || Boolean(req.session.formData);
  const editReportId = String(req.query.editReport || '').trim() || null;

  res.render('pages/hospital/worker-detail', {
    title: worker.name,
    layout: 'layouts/app',
    agencies,
    showEdit,
    editReportId,
    form: req.session.formData || {
      name: worker.name,
      passportNumber: passport,
      agencyId: worker.agencyId,
      entryDate: String(worker.entryDate).slice(0, 10),
      attend: worker.attend,
    },
    worker: {
      id: worker.id,
      workerCode: worker.workerCode,
      name: worker.name,
      agencyId: worker.agencyId,
      entryDate: formatDate(worker.entryDate),
      entryDateInput: String(worker.entryDate).slice(0, 10),
      attend: worker.attend,
      attendLabel: attendLabel(worker.attend),
      passportNumber: passport,
      agencyName: worker.agency?.name || '—',
      hospitalName: worker.hospital?.name || '—',
      createdAt: formatDateTime(worker.createdAt),
      reports: (worker.reports || []).map((r) => ({
        id: r.id,
        status: r.status,
        statusLabel: statusLabel(r.status),
        details: r.details,
        originalFilename: r.originalFilename,
        hasFile: Boolean(r.filePath),
        uploadedAt: formatDateTime(r.uploadedAt),
        fileSize: r.fileSize,
      })),
    },
  });
  delete req.session.formData;
}

export async function updateAttend(req, res) {
  if (!req.user.hospitalId) throw forbidden('Hospital context required');

  const attend = String(req.body.attend || '').toUpperCase();
  if (!['PENDING', 'YES', 'NO'].includes(attend)) {
    res.flash('error', 'Invalid attend value');
    return res.redirect(`/app/workers/${req.params.id}`);
  }

  const worker = await Worker.findOne({
    where: { id: req.params.id, hospitalId: req.user.hospitalId },
  });
  if (!worker) throw notFound('Worker not found');

  await worker.update({ attend });

  await writeAudit({
    userId: req.user.id,
    action: 'WORKER_ATTEND_UPDATED',
    entityType: 'worker',
    entityId: worker.id,
    metadata: { attend },
    ipAddress: req.ip,
  });

  res.flash('success', 'Attend updated');
  return res.redirect(`/app/workers/${worker.id}`);
}

export async function uploadReport(req, res) {
  if (!req.user.hospitalId) throw forbidden('Hospital context required');
  const back = `/app/workers/${req.params.id}`;
  const file = req.file || null;

  // Every field is optional and independent: PDF, status and details can be
  // submitted alone or together. Omitted fields are left unchanged.
  const statusInput = String(req.body.status || '').trim().toUpperCase();
  const detailsInput = String(req.body.details || '').trim();

  if (!file && !statusInput && !detailsInput) {
    res.flash('error', 'Choose a PDF, a status, or enter details');
    return res.redirect(back);
  }

  if (statusInput && !REPORT_STATUSES.includes(statusInput)) {
    discardUpload(file);
    throw new AppError('Invalid status', 400, 'INVALID_STATUS');
  }

  if (file) {
    try {
      if (!(await isPdfUpload(file))) {
        discardUpload(file);
        res.flash('error', 'Invalid PDF file content');
        return res.redirect(back);
      }
    } catch (err) {
      discardUpload(file);
      throw err;
    }
  }

  const worker = await Worker.findOne({
    where: { id: req.params.id, hospitalId: req.user.hospitalId },
  });
  if (!worker) {
    discardUpload(file);
    throw notFound('Worker not found');
  }

  // Work on the worker's latest report so a status-only update and a
  // PDF-only upload end up on the same record.
  const latest = await MedicalReport.findOne({
    where: { workerId: worker.id, hospitalId: req.user.hospitalId },
    order: [['uploaded_at', 'DESC']],
  });

  let oldFilePath = null;
  let report;
  let message;

  try {
    report = await sequelize.transaction(async (t) => {
      if (!latest) {
        const status = statusInput || 'PENDING';
        const created = await MedicalReport.create(
          {
            workerId: worker.id,
            hospitalId: req.user.hospitalId,
            ...(file ? fileColumns(file) : {}),
            details: detailsInput || null,
            status,
            uploadedById: req.user.id,
          },
          { transaction: t }
        );
        await ReportStatusHistory.create(
          {
            reportId: created.id,
            previousStatus: null,
            newStatus: status,
            changedById: req.user.id,
            changeReason: file ? 'Initial upload' : 'Status set without file',
          },
          { transaction: t }
        );
        message = file ? 'Report uploaded' : 'Report saved';
        return created;
      }

      const changes = {};
      if (file) {
        oldFilePath = latest.filePath;
        Object.assign(changes, fileColumns(file), {
          uploadedAt: new Date(),
          uploadedById: req.user.id,
        });
      }
      if (detailsInput) changes.details = detailsInput;
      const statusChanged = statusInput && statusInput !== latest.status;
      if (statusChanged) changes.status = statusInput;

      const previousStatus = latest.status;
      await latest.update(changes, { transaction: t });
      if (statusChanged) {
        await ReportStatusHistory.create(
          {
            reportId: latest.id,
            previousStatus,
            newStatus: statusInput,
            changedById: req.user.id,
            changeReason: 'Status updated',
          },
          { transaction: t }
        );
      }
      message = file ? 'PDF uploaded' : 'Report updated';
      return latest;
    });
  } catch (err) {
    discardUpload(file);
    throw err;
  }

  if (file && oldFilePath) removeStoredFile(oldFilePath);

  await writeAudit({
    userId: req.user.id,
    action: latest ? 'REPORT_UPDATED' : 'REPORT_UPLOADED',
    entityType: 'medical_report',
    entityId: report.id,
    metadata: {
      workerId: worker.id,
      status: report.status,
      fileUploaded: Boolean(file),
    },
    ipAddress: req.ip,
  });

  res.flash('success', message);
  return res.redirect(`/app/workers/${worker.id}`);
}

