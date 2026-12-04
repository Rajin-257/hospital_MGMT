import { prisma } from '../../config/database.js';
import { decryptPassport, passportLookupHash } from '../../config/security.js';
import { conflict, forbidden, notFound } from '../shared/errors.js';
import { hashPassword } from '../auth/auth.service.js';
import { writeAudit } from '../audit/audit.service.js';
import { getAgencyDashboard } from '../dashboard/dashboard.service.js';
import { parseDayEnd, parseDayStart } from '../shared/dates.js';

export async function getDashboard(agencyId) {
  return getAgencyDashboard(agencyId);
}

export async function createHospitalAgency(payload, actor, ipAddress) {
  if (!actor.hospitalId) throw forbidden('Hospital context required');

  const existing = await prisma.user.findUnique({ where: { username: payload.username } });
  if (existing) throw conflict('Username already exists');

  const passwordHash = await hashPassword(payload.password);

  const result = await prisma.$transaction(async (tx) => {
    const agency = await tx.agency.create({
      data: {
        name: payload.name,
        hospitalId: actor.hospitalId,
      },
    });

    const user = await tx.user.create({
      data: {
        username: payload.username,
        email: payload.email || null,
        mobile: payload.mobile || null,
        passwordHash,
        role: 'AGENCY',
        agencyId: agency.id,
      },
    });

    return { agency, user };
  });

  await writeAudit({
    userId: actor.id,
    action: 'AGENCY_CREATED',
    entityType: 'agency',
    entityId: result.agency.id,
    metadata: {
      username: payload.username,
      hospitalId: actor.hospitalId,
      by: 'HOSPITAL',
    },
    ipAddress,
  });

  return {
    id: result.agency.id,
    name: result.agency.name,
    hospitalId: result.agency.hospitalId,
    username: result.user.username,
    status: result.agency.status,
    createdAt: result.agency.createdAt,
    workersCount: 0,
  };
}

export async function listHospitalAgencies(hospitalId, { name, dateFrom, dateTo } = {}) {
  const where = {
    hospitalId,
    ...(name ? { name: { contains: name } } : {}),
  };
  const gte = parseDayStart(dateFrom);
  const lte = parseDayEnd(dateTo);
  if (gte || lte) {
    where.createdAt = {
      ...(gte ? { gte } : {}),
      ...(lte ? { lte } : {}),
    };
  }

  const agencies = await prisma.agency.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      users: {
        where: { role: 'AGENCY' },
        select: { username: true, email: true, mobile: true, status: true },
      },
      _count: { select: { workers: true } },
    },
  });

  const items = agencies.map((a) => ({
    id: a.id,
    name: a.name,
    hospitalId: a.hospitalId,
    status: a.status,
    username: a.users[0]?.username || null,
    workersCount: a._count.workers,
    createdAt: a.createdAt,
  }));

  return {
    items,
    emptyMessage: items.length === 0 ? 'No report found' : null,
  };
}

export async function listAgencyReports({
  agencyId,
  q,
  passport,
  status,
  dateFrom,
  dateTo,
  page,
  pageSize,
}) {
  const workerFilter = {
    agencyId,
    ...(q ? { name: { contains: q } } : {}),
    ...(passport ? { passportLookupHash: passportLookupHash(passport) } : {}),
  };
  const entryGte = parseDayStart(dateFrom);
  const entryLte = parseDayEnd(dateTo);
  if (entryGte || entryLte) {
    workerFilter.entryDate = {
      ...(entryGte ? { gte: entryGte } : {}),
      ...(entryLte ? { lte: entryLte } : {}),
    };
  }

  const workers = await prisma.worker.findMany({
    where: workerFilter,
    include: {
      agency: true,
      hospital: true,
      reports: { orderBy: { uploadedAt: 'desc' }, take: 1 },
    },
    orderBy: [{ entryDate: 'desc' }, { createdAt: 'desc' }],
  });

  const summary = {
    totalWorker: workers.length,
    totalFit: workers.filter((w) => w.reports[0]?.status === 'FIT').length,
    totalUnfit: workers.filter((w) => w.reports[0]?.status === 'UNFIT').length,
    totalHeldUp: workers.filter((w) => w.reports[0]?.status === 'FAILED_UP').length,
  };

  let filtered = workers;
  if (status === 'NO_REPORT') {
    filtered = workers.filter((w) => !w.reports[0]);
  } else if (status) {
    filtered = workers.filter((w) => w.reports[0]?.status === status);
  }

  const total = filtered.length;
  const rows = filtered.slice((page - 1) * pageSize, page * pageSize);

  return {
    items: rows.map((w, index) => {
      const passportNumber = decryptPassport(w.passportEncrypted);
      const report = w.reports[0] || null;
      return {
        id: report?.id || `pending-${w.id}`,
        reportId: report?.id || null,
        noReport: !report,
        sl: (page - 1) * pageSize + index + 1,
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
          passportNumber,
          passportMasked: passportNumber,
          agency: w.agency ? { id: w.agency.id, name: w.agency.name } : null,
        },
        hospital: w.hospital ? { id: w.hospital.id, name: w.hospital.name } : null,
      };
    }),
    summary,
    page,
    pageSize,
    total,
    totalPages: Math.ceil(total / pageSize) || 1,
    emptyMessage: total === 0 ? 'No report found' : null,
  };
}

export async function getAgencyReport(reportId, agencyId) {
  const report = await prisma.medicalReport.findFirst({
    where: { id: reportId, worker: { agencyId } },
    include: {
      worker: { include: { agency: true } },
      hospital: true,
      uploadedBy: { select: { username: true } },
    },
  });
  if (!report) throw notFound('Report not found');

  const passport = decryptPassport(report.worker.passportEncrypted);
  return {
    id: report.id,
    status: report.status,
    details: report.details,
    uploadedAt: report.uploadedAt,
    originalFilename: report.originalFilename,
    fileSize: report.fileSize,
    worker: {
      id: report.worker.id,
      workerCode: report.worker.workerCode,
      name: report.worker.name,
      entryDate: report.worker.entryDate,
      attend: report.worker.attend,
      passportNumber: passport,
      passportMasked: passport,
      agency: report.worker.agency
        ? { id: report.worker.agency.id, name: report.worker.agency.name }
        : null,
    },
    hospital: { id: report.hospital.id, name: report.hospital.name },
    uploadedBy: report.uploadedBy?.username || null,
  };
}

export async function listAgencyWorkers({ agencyId, q, passport, page, pageSize }) {
  const where = {
    agencyId,
    ...(passport ? { passportLookupHash: passportLookupHash(passport) } : {}),
    ...(q && !passport ? { name: { contains: q } } : {}),
  };

  const [total, rows] = await Promise.all([
    prisma.worker.count({ where }),
    prisma.worker.findMany({
      where,
      include: {
        hospital: true,
        reports: { orderBy: { uploadedAt: 'desc' }, take: 1 },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return {
    items: rows.map((w) => ({
      id: w.id,
      workerCode: w.workerCode,
      name: w.name,
      entryDate: w.entryDate,
      attend: w.attend,
      passportNumber: decryptPassport(w.passportEncrypted),
      passportMasked: decryptPassport(w.passportEncrypted),
      hospital: { id: w.hospital.id, name: w.hospital.name },
      latestReport: w.reports[0]
        ? {
            id: w.reports[0].id,
            status: w.reports[0].status,
            uploadedAt: w.reports[0].uploadedAt,
          }
        : null,
      createdAt: w.createdAt,
    })),
    page,
    pageSize,
    total,
    totalPages: Math.ceil(total / pageSize) || 1,
  };
}
