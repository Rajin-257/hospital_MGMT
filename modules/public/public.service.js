import fs from 'fs';
import path from 'path';
import { prisma } from '../../config/database.js';
import {
  decryptPassport,
  hashToken,
  passportLookupHash,
  randomToken,
} from '../../config/security.js';
import { AppError, notFound } from '../shared/errors.js';
import { writeAudit } from '../audit/audit.service.js';

function namesMatch(a, b) {
  return a.trim().toLowerCase().replace(/\s+/g, ' ') === b.trim().toLowerCase().replace(/\s+/g, ' ');
}

/** Direct public passport lookup — returns report rows (or No report) for matching workers. */
export async function lookupByPassport(passportNumber, ipAddress) {
  const lookup = passportLookupHash(passportNumber);
  const workers = await prisma.worker.findMany({
    where: { passportLookupHash: lookup },
    include: {
      agency: true,
      hospital: true,
      reports: { orderBy: { uploadedAt: 'desc' }, take: 1 },
    },
    orderBy: [{ entryDate: 'desc' }, { createdAt: 'desc' }],
  });

  await writeAudit({
    action: 'PUBLIC_REPORT_LOOKUP',
    metadata: { found: workers.length > 0 },
    ipAddress,
  });

  if (!workers.length) {
    return {
      items: [],
      emptyMessage: 'No report found for this passport number',
    };
  }

  const items = [];
  for (let index = 0; index < workers.length; index += 1) {
    const w = workers[index];
    const passport = decryptPassport(w.passportEncrypted);
    const report = w.reports[0] || null;
    let accessToken = null;
    if (report) {
      accessToken = randomToken(24);
      await prisma.publicReportAccessToken.create({
        data: {
          workerId: w.id,
          tokenHash: hashToken(accessToken),
          expiresAt: new Date(Date.now() + 30 * 60 * 1000),
        },
      });
    }
    items.push({
      id: report?.id || `pending-${w.id}`,
      reportId: report?.id || null,
      noReport: !report,
      accessToken,
      sl: index + 1,
      status: report?.status || null,
      details: report?.details || null,
      uploadedAt: report?.uploadedAt || null,
      originalFilename: report?.originalFilename || null,
      worker: {
        id: w.id,
        workerCode: w.workerCode,
        name: w.name,
        entryDate: w.entryDate,
        attend: w.attend,
        passportNumber: passport,
        passportMasked: passport,
        agency: w.agency ? { id: w.agency.id, name: w.agency.name } : null,
      },
      hospital: w.hospital ? { id: w.hospital.id, name: w.hospital.name } : null,
    });
  }

  return {
    items,
    emptyMessage: null,
  };
}

export async function getPublicReportFile(token, ipAddress) {
  const tokenHash = hashToken(token);
  const row = await prisma.publicReportAccessToken.findFirst({
    where: { tokenHash },
    include: {
      worker: {
        include: {
          reports: { orderBy: { uploadedAt: 'desc' }, take: 1 },
        },
      },
    },
  });

  if (!row || row.expiresAt.getTime() < Date.now()) {
    throw notFound('Access token invalid or expired');
  }

  const report = row.worker.reports[0];
  if (!report) throw notFound('No report found');

  const absolute = path.resolve(report.filePath);
  if (!fs.existsSync(absolute)) throw notFound('Report file missing');

  if (!row.usedAt) {
    await prisma.publicReportAccessToken.update({
      where: { id: row.id },
      data: { usedAt: new Date() },
    });
  }

  await writeAudit({
    action: 'PUBLIC_REPORT_FILE_VIEWED',
    entityType: 'medical_report',
    entityId: report.id,
    ipAddress,
  });

  return {
    absolute,
    filename: report.originalFilename,
    mimeType: report.mimeType,
  };
}

export async function searchByPassport(passportNumber, ipAddress) {
  const lookup = passportLookupHash(passportNumber);
  const count = await prisma.worker.count({ where: { passportLookupHash: lookup } });

  await writeAudit({
    action: 'PUBLIC_REPORT_SEARCH',
    metadata: { found: count > 0 },
    ipAddress,
  });

  return {
    verificationRequired: true,
    message: 'Enter the registered worker name to verify identity',
  };
}

export async function verifyIdentity({ passportNumber, workerName, ipAddress }) {
  const lookup = passportLookupHash(passportNumber);
  const workers = await prisma.worker.findMany({
    where: { passportLookupHash: lookup },
    include: {
      reports: { orderBy: { uploadedAt: 'desc' }, take: 1 },
      hospital: true,
    },
  });

  const match = workers.find((w) => namesMatch(w.name, workerName));
  if (!match || !match.reports[0]) {
    await writeAudit({
      action: 'PUBLIC_REPORT_VERIFY_FAILED',
      ipAddress,
    });
    throw new AppError('Verification failed', 404, 'VERIFY_FAILED');
  }

  const token = randomToken(24);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await prisma.publicReportAccessToken.create({
    data: {
      workerId: match.id,
      tokenHash: hashToken(token),
      expiresAt,
    },
  });

  await writeAudit({
    action: 'PUBLIC_REPORT_VERIFY_SUCCESS',
    entityType: 'worker',
    entityId: match.id,
    ipAddress,
  });

  return {
    accessToken: token,
    expiresAt,
  };
}

export async function getPublicReport(token, ipAddress) {
  const tokenHash = hashToken(token);
  const row = await prisma.publicReportAccessToken.findFirst({
    where: { tokenHash },
    include: {
      worker: {
        include: {
          reports: { orderBy: { uploadedAt: 'desc' }, take: 1 },
          hospital: true,
          agency: true,
        },
      },
    },
  });

  if (!row || row.expiresAt.getTime() < Date.now()) {
    throw notFound('Access token invalid or expired');
  }

  if (!row.usedAt) {
    await prisma.publicReportAccessToken.update({
      where: { id: row.id },
      data: { usedAt: new Date() },
    });
  }

  const report = row.worker.reports[0];
  const passport = decryptPassport(row.worker.passportEncrypted);

  await writeAudit({
    action: 'PUBLIC_REPORT_VIEWED',
    entityType: report ? 'medical_report' : 'worker',
    entityId: report?.id || row.worker.id,
    ipAddress,
  });

  return {
    workerName: row.worker.name,
    workerCode: row.worker.workerCode,
    passportNumber: passport,
    passportMasked: passport,
    agencyName: row.worker.agency?.name || null,
    hospitalName: row.worker.hospital.name,
    status: report?.status || null,
    noReport: !report,
    uploadedAt: report?.uploadedAt || null,
    details: report?.details || null,
  };
}
