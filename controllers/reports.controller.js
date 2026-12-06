import fs from 'fs';
import path from 'path';
import { Op } from 'sequelize';
import {
  sequelize,
  Worker,
  Agency,
  Hospital,
  MedicalReport,
  ReportStatusHistory,
} from '../models/index.js';
import { decryptPassport, passportLookupHash } from '../config/security.js';
import { forbidden, notFound, AppError } from '../utils/errors.js';
import { writeAudit } from '../utils/audit.js';
import {
  REPORT_STATUSES,
  discardUpload,
  removeStoredFile,
  isPdfUpload,
  fileColumns,
} from '../utils/reportFiles.js';
import {
  parseDayEnd,
  parseDayStart,
  formatDate,
  formatDateTime,
  todayInputValue,
  statusLabel,
  attendLabel,
} from '../utils/dates.js';

function mapRow(worker, index) {
  const passport = decryptPassport(worker.passportEncrypted);
  const report = worker.reports?.[0] || null;
  return {
    id: report?.id || `pending-${worker.id}`,
    reportId: report?.id || null,
    noReport: !report,
    sl: index + 1,
    status: report?.status || null,
    statusLabel: statusLabel(report?.status),
    details: report?.details || null,
    originalFilename: report?.originalFilename || null,
    hasFile: Boolean(report?.filePath),
    uploadedAt: formatDateTime(report?.uploadedAt),
    workerCode: worker.workerCode,
    workerName: worker.name,
    entryDate: formatDate(worker.entryDate),
    attendLabel: attendLabel(worker.attend),
    passportNumber: passport,
    agencyName: worker.agency?.name || '—',
    hospitalName: worker.hospital?.name || '—',
  };
}

async function listByScope({
  hospitalId = null,
  agencyId = null,
  filters,
}) {
  const where = {};
  if (hospitalId) where.hospitalId = hospitalId;
  if (agencyId) where.agencyId = agencyId;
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

  const summary = {
    totalWorker: workers.length,
    totalFit: workers.filter((w) => w.reports?.[0]?.status === 'FIT').length,
    totalUnfit: workers.filter((w) => w.reports?.[0]?.status === 'UNFIT').length,
    totalHeldUp: workers.filter((w) => w.reports?.[0]?.status === 'FAILED_UP').length,
  };

  let filtered = workers;
  if (filters.status === 'NO_REPORT') {
    filtered = workers.filter((w) => !w.reports?.[0]);
  } else if (filters.status) {
    filtered = workers.filter((w) => w.reports?.[0]?.status === filters.status);
  }

  return {
    items: filtered.map((w, i) => mapRow(w, i)),
    summary,
    emptyMessage: filtered.length === 0 ? 'No report found' : null,
  };
}

export async function hospitalReports(req, res) {
  if (!req.user.hospitalId) throw forbidden('Hospital context required');

  const today = todayInputValue();
  const filters = {
    agencyId: String(req.query.agencyId || ''),
    dateFrom: String(req.query.dateFrom || today),
    dateTo: String(req.query.dateTo || today),
    status: String(req.query.status || ''),
    passport: String(req.query.passport || '').trim(),
  };

  const { items, summary, emptyMessage } = await listByScope({
    hospitalId: req.user.hospitalId,
    filters,
  });

  const agencies = await Agency.findAll({
    where: {
      status: 'ACTIVE',
      [Op.or]: [{ hospitalId: req.user.hospitalId }, { hospitalId: null }],
    },
    attributes: ['id', 'name'],
    order: [['name', 'ASC']],
  });

  res.render('pages/hospital/reports', {
    title: 'Reports',
    layout: 'layouts/app',
    items,
    summary,
    agencies,
    filters,
    emptyMessage,
  });
}

export async function agencyReports(req, res) {
  if (!req.user.agencyId) throw forbidden('Agency context required');

  const today = todayInputValue();
  const filters = {
    agencyId: '',
    dateFrom: String(req.query.dateFrom || today),
    dateTo: String(req.query.dateTo || today),
    status: String(req.query.status || ''),
    passport: String(req.query.passport || '').trim(),
  };

  const { items, summary, emptyMessage } = await listByScope({
    agencyId: req.user.agencyId,
    filters,
  });

  res.render('pages/agency/reports', {
    title: 'Reports',
    layout: 'layouts/app',
    items,
    summary,
    filters,
    emptyMessage,
  });
}

async function loadHospitalReport(req) {
  if (!req.user.hospitalId) throw forbidden('Hospital context required');
  const report = await MedicalReport.findOne({
    where: { id: req.params.id, hospitalId: req.user.hospitalId },
    include: [{ model: Worker, as: 'worker' }],
  });
  if (!report) throw notFound('Report not found');
  return report;
}

export async function updateReport(req, res) {
  const file = req.file || null;
  let report;
  try {
    report = await loadHospitalReport(req);
  } catch (err) {
    discardUpload(file);
    throw err;
  }

  // All fields are optional and independent. A blank status keeps the
  // current one; a PDF can be replaced without touching status or details.
  const statusInput = String(req.body.status || '').trim().toUpperCase();
  const status = statusInput || report.status;
  const details = String(req.body.details ?? '').trim() || null;
  const changeReason = String(req.body.changeReason || '').trim() || 'Manual update';

  if (!REPORT_STATUSES.includes(status)) {
    discardUpload(file);
    throw new AppError('Invalid status', 400, 'INVALID_STATUS');
  }

  if (file) {
    try {
      if (!(await isPdfUpload(file))) {
        discardUpload(file);
        res.flash('error', 'Invalid PDF file content');
        return res.redirect(`/app/workers/${report.workerId}?editReport=${report.id}`);
      }
    } catch (err) {
      discardUpload(file);
      throw err;
    }
  }

  const previousStatus = report.status;
  const oldFilePath = file ? report.filePath : null;

  try {
  await sequelize.transaction(async (t) => {
    await report.update(
      {
        status,
        details,
        ...(file
          ? { ...fileColumns(file), uploadedAt: new Date(), uploadedById: req.user.id }
          : {}),
      },
      { transaction: t }
    );
    if (previousStatus !== status) {
      await ReportStatusHistory.create(
        {
          reportId: report.id,
          previousStatus,
          newStatus: status,
          changedById: req.user.id,
          changeReason,
        },
        { transaction: t }
      );
    }
  });
  } catch (err) {
    discardUpload(file);
    throw err;
  }

  if (file) removeStoredFile(oldFilePath);

  await writeAudit({
    userId: req.user.id,
    action: 'REPORT_UPDATED',
    entityType: 'medical_report',
    entityId: report.id,
    metadata: {
      previousStatus,
      status,
      workerId: report.workerId,
      fileUploaded: Boolean(file),
    },
    ipAddress: req.ip,
  });

  res.flash('success', 'Report updated');
  return res.redirect(`/app/workers/${report.workerId}`);
}

export async function deleteReport(req, res) {
  const report = await loadHospitalReport(req);
  const workerId = report.workerId;
  const filePath = report.filePath;

  await sequelize.transaction(async (t) => {
    await ReportStatusHistory.destroy({ where: { reportId: report.id }, transaction: t });
    await report.destroy({ transaction: t });
  });

  removeStoredFile(filePath);

  await writeAudit({
    userId: req.user.id,
    action: 'REPORT_DELETED',
    entityType: 'medical_report',
    entityId: req.params.id,
    metadata: { workerId },
    ipAddress: req.ip,
  });

  res.flash('success', 'Report deleted');
  return res.redirect(`/app/workers/${workerId}`);
}

export async function downloadFile(req, res) {
  const report = await MedicalReport.findByPk(req.params.id, {
    include: [{ model: Worker, as: 'worker' }],
  });
  if (!report) throw notFound('Report not found');

  const user = req.user;
  if (user.role === 'HOSPITAL' && report.hospitalId !== user.hospitalId) {
    throw forbidden();
  }
  if (user.role === 'AGENCY' && report.worker.agencyId !== user.agencyId) {
    throw forbidden();
  }
  if (!['HOSPITAL', 'AGENCY'].includes(user.role)) {
    throw forbidden();
  }

  if (!report.filePath) throw notFound('No PDF attached to this report');
  const absolute = path.resolve(report.filePath);
  if (!fs.existsSync(absolute)) throw notFound('Report file missing');

  await writeAudit({
    userId: user.id,
    action: 'REPORT_DOWNLOADED',
    entityType: 'medical_report',
    entityId: report.id,
  });

  res.setHeader('Content-Type', report.mimeType || 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `inline; filename="${report.originalFilename}"`
  );
  return fs.createReadStream(absolute).pipe(res);
}
