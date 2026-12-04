import { prisma } from '../../config/database.js';
import {
  decryptPassport,
  encryptPassport,
  passportLookupHash,
} from '../../config/security.js';
import { conflict, forbidden, notFound } from '../shared/errors.js';
import { parseDayEnd, parseDayStart } from '../shared/dates.js';
import { writeAudit } from '../audit/audit.service.js';

function mapWorker(worker, { revealPassport = true } = {}) {
  const passport = decryptPassport(worker.passportEncrypted);
  return {
    id: worker.id,
    workerCode: worker.workerCode,
    name: worker.name,
    entryDate: worker.entryDate,
    attend: worker.attend,
    passportMasked: passport,
    passportNumber: revealPassport ? passport : passport,
    hospitalId: worker.hospitalId,
    agencyId: worker.agencyId,
    agency: worker.agency ? { id: worker.agency.id, name: worker.agency.name } : null,
    hospital: worker.hospital ? { id: worker.hospital.id, name: worker.hospital.name } : null,
    createdAt: worker.createdAt,
    reportsCount: worker._count?.reports ?? worker.reports?.length ?? 0,
    latestReport: worker.reports?.[0]
      ? {
          id: worker.reports[0].id,
          status: worker.reports[0].status,
          uploadedAt: worker.reports[0].uploadedAt,
          details: worker.reports[0].details,
        }
      : null,
  };
}

async function nextWorkerCode(hospitalId, tx = prisma) {
  const count = await tx.worker.count({ where: { hospitalId } });
  return `W${String(count + 1).padStart(5, '0')}`;
}

export async function registerWorker(payload, actor, ipAddress) {
  if (!actor.hospitalId) throw forbidden('Hospital context required');

  const agency = await prisma.agency.findFirst({
    where: {
      id: payload.agencyId,
      status: 'ACTIVE',
      OR: [{ hospitalId: actor.hospitalId }, { hospitalId: null }],
    },
  });
  if (!agency) throw notFound('Agency not found for this hospital');

  if (!agency.hospitalId) {
    await prisma.agency.update({
      where: { id: agency.id },
      data: { hospitalId: actor.hospitalId },
    });
  }

  const lookup = passportLookupHash(payload.passportNumber);
  const existing = await prisma.worker.findUnique({
    where: {
      hospitalId_passportLookupHash: {
        hospitalId: actor.hospitalId,
        passportLookupHash: lookup,
      },
    },
  });
  if (existing) throw conflict('Worker with this passport already registered at this hospital');

  const entryDate = parseDayStart(payload.entryDate) || new Date();

  const worker = await prisma.$transaction(async (tx) => {
    const workerCode = await nextWorkerCode(actor.hospitalId, tx);
    return tx.worker.create({
      data: {
        name: payload.name,
        hospitalId: actor.hospitalId,
        agencyId: payload.agencyId,
        workerCode,
        entryDate,
        attend: 'PENDING',
        passportEncrypted: encryptPassport(payload.passportNumber),
        passportLookupHash: lookup,
        createdById: actor.id,
      },
      include: {
        agency: true,
        hospital: true,
        _count: { select: { reports: true } },
      },
    });
  });

  await writeAudit({
    userId: actor.id,
    action: 'WORKER_REGISTERED',
    entityType: 'worker',
    entityId: worker.id,
    metadata: { hospitalId: actor.hospitalId, agencyId: payload.agencyId, workerCode: worker.workerCode },
    ipAddress,
  });

  return mapWorker(worker, { revealPassport: true });
}

export async function listWorkers({
  hospitalId,
  q,
  passport,
  agencyId,
  status,
  dateFrom,
  dateTo,
  page,
  pageSize,
}) {
  const where = {
    hospitalId,
    ...(agencyId ? { agencyId } : {}),
    ...(passport ? { passportLookupHash: passportLookupHash(passport) } : {}),
    ...(q && !passport ? { name: { contains: q } } : {}),
  };

  const gte = parseDayStart(dateFrom);
  const lte = parseDayEnd(dateTo);
  if (gte || lte) {
    where.entryDate = {
      ...(gte ? { gte } : {}),
      ...(lte ? { lte } : {}),
    };
  }

  const allRows = await prisma.worker.findMany({
    where,
    include: {
      agency: true,
      hospital: true,
      reports: { orderBy: { uploadedAt: 'desc' }, take: 1 },
      _count: { select: { reports: true } },
    },
    orderBy: [{ entryDate: 'desc' }, { createdAt: 'desc' }],
  });

  let filtered = allRows;
  if (status === 'NO_REPORT') {
    filtered = allRows.filter((w) => !w.reports[0]);
  } else if (status) {
    filtered = allRows.filter((w) => w.reports[0]?.status === status);
  }

  const total = filtered.length;
  const rows = filtered.slice((page - 1) * pageSize, page * pageSize);

  return {
    items: rows.map((w, index) => ({
      ...mapWorker(w, { revealPassport: true }),
      sl: (page - 1) * pageSize + index + 1,
    })),
    page,
    pageSize,
    total,
    totalPages: Math.ceil(total / pageSize) || 1,
    emptyMessage: total === 0 ? 'No worker found' : null,
  };
}

export async function getWorkerForHospital(workerId, hospitalId) {
  const worker = await prisma.worker.findFirst({
    where: { id: workerId, hospitalId },
    include: {
      agency: true,
      hospital: true,
      reports: { orderBy: { uploadedAt: 'desc' } },
      _count: { select: { reports: true } },
    },
  });
  if (!worker) throw notFound('Worker not found');
  return {
    ...mapWorker(worker, { revealPassport: true }),
    reports: worker.reports.map((r) => ({
      id: r.id,
      status: r.status,
      details: r.details,
      originalFilename: r.originalFilename,
      uploadedAt: r.uploadedAt,
      fileSize: r.fileSize,
    })),
  };
}

export async function updateAttend({ workerId, hospitalId, attend, actor, ipAddress }) {
  const worker = await prisma.worker.findFirst({
    where: { id: workerId, hospitalId },
    include: {
      agency: true,
      reports: { orderBy: { uploadedAt: 'desc' }, take: 1 },
      _count: { select: { reports: true } },
    },
  });
  if (!worker) throw notFound('Worker not found');

  const updated = await prisma.worker.update({
    where: { id: workerId },
    data: { attend },
    include: {
      agency: true,
      hospital: true,
      reports: { orderBy: { uploadedAt: 'desc' }, take: 1 },
      _count: { select: { reports: true } },
    },
  });

  await writeAudit({
    userId: actor.id,
    action: 'WORKER_ATTEND_UPDATED',
    entityType: 'worker',
    entityId: workerId,
    metadata: { attend },
    ipAddress,
  });

  return mapWorker(updated);
}

export async function listAgenciesForHospital(hospitalId) {
  return prisma.agency.findMany({
    where: {
      status: 'ACTIVE',
      OR: [{ hospitalId }, { hospitalId: null }],
    },
    select: { id: true, name: true },
    orderBy: { name: 'asc' },
  });
}
