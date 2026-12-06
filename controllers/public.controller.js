import fs from 'fs';
import path from 'path';
import {
  Worker,
  MedicalReport,
  Agency,
  Hospital,
  PublicReportAccessToken,
} from '../models/index.js';
import {
  decryptPassport,
  hashToken,
  passportLookupHash,
  randomToken,
} from '../config/security.js';
import { notFound } from '../utils/errors.js';
import { writeAudit } from '../utils/audit.js';
import { attendLabel, formatDate, formatDateTime, statusLabel } from '../utils/dates.js';

export function showFindReport(req, res) {
  res.render('pages/public/find-report', {
    title: 'Find Report',
    layout: 'layouts/public',
    items: null,
    passportNumber: '',
    emptyMessage: null,
  });
}

export async function lookupReport(req, res) {
  const passportNumber = String(req.body.passportNumber || '').trim();
  if (!passportNumber) {
    res.flash('error', 'Passport number is required');
    return res.redirect('/');
  }

  const lookup = passportLookupHash(passportNumber);
  const workers = await Worker.findAll({
    where: { passportLookupHash: lookup },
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

  await writeAudit({
    action: 'PUBLIC_REPORT_LOOKUP',
    metadata: { found: workers.length > 0 },
    ipAddress: req.ip,
  });

  if (!workers.length) {
    return res.render('pages/public/find-report', {
      title: 'Find Report',
      layout: 'layouts/public',
      items: [],
      passportNumber,
      emptyMessage: 'No report found for this passport number',
    });
  }

  const items = [];
  for (let index = 0; index < workers.length; index += 1) {
    const w = workers[index];
    const passport = decryptPassport(w.passportEncrypted);
    const report = w.reports?.[0] || null;
    let accessToken = null;
    if (report && report.filePath) {
      accessToken = randomToken(24);
      await PublicReportAccessToken.create({
        workerId: w.id,
        tokenHash: hashToken(accessToken),
        expiresAt: new Date(Date.now() + 30 * 60 * 1000),
      });
    }
    items.push({
      id: report?.id || `pending-${w.id}`,
      reportId: report?.id || null,
      noReport: !report,
      accessToken,
      sl: index + 1,
      status: report?.status || null,
      statusLabel: statusLabel(report?.status),
      details: report?.details || null,
      uploadedAt: formatDateTime(report?.uploadedAt),
      originalFilename: report?.originalFilename || null,
      workerName: w.name,
      workerCode: w.workerCode,
      entryDate: formatDate(w.entryDate),
      attend: attendLabel(w.attend),
      passportNumber: passport,
      agencyName: w.agency?.name || '—',
      hospitalName: w.hospital?.name || '—',
    });
  }

  return res.render('pages/public/find-report', {
    title: 'Find Report',
    layout: 'layouts/public',
    items,
    passportNumber,
    emptyMessage: null,
  });
}

export async function viewPublicFile(req, res) {
  const tokenHash = hashToken(req.params.token);
  const row = await PublicReportAccessToken.findOne({
    where: { tokenHash },
    include: [
      {
        model: Worker,
        as: 'worker',
        include: [
          {
            model: MedicalReport,
            as: 'reports',
            separate: true,
            limit: 1,
            order: [['uploaded_at', 'DESC']],
          },
        ],
      },
    ],
  });

  if (!row || row.expiresAt.getTime() < Date.now()) {
    throw notFound('Access token invalid or expired');
  }

  const report = row.worker?.reports?.[0];
  if (!report || !report.filePath) throw notFound('No report found');

  const absolute = path.resolve(report.filePath);
  if (!fs.existsSync(absolute)) throw notFound('Report file missing');

  if (!row.usedAt) {
    row.usedAt = new Date();
    await row.save();
  }

  await writeAudit({
    action: 'PUBLIC_REPORT_FILE_VIEWED',
    entityType: 'medical_report',
    entityId: report.id,
    ipAddress: req.ip,
  });

  res.setHeader('Content-Type', report.mimeType || 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `${req.path.endsWith('/download') ? 'attachment' : 'inline'}; filename="${report.originalFilename}"`
  );
  return fs.createReadStream(absolute).pipe(res);
}
