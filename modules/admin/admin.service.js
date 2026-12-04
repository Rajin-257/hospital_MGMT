import { prisma } from '../../config/database.js';
import { conflict } from '../shared/errors.js';
import { hashPassword } from '../auth/auth.service.js';
import { writeAudit } from '../audit/audit.service.js';

export async function createHospital(payload, actor, ipAddress) {
  const existing = await prisma.user.findUnique({ where: { username: payload.username } });
  if (existing) throw conflict('Username already exists');

  const passwordHash = await hashPassword(payload.password);

  const result = await prisma.$transaction(async (tx) => {
    const hospital = await tx.hospital.create({
      data: {
        name: payload.hospitalName,
        email: payload.email,
        mobile: payload.mobile,
      },
    });

    const user = await tx.user.create({
      data: {
        username: payload.username,
        email: payload.email,
        mobile: payload.mobile,
        passwordHash,
        role: 'HOSPITAL',
        hospitalId: hospital.id,
      },
    });

    return { hospital, user };
  });

  await writeAudit({
    userId: actor.id,
    action: 'HOSPITAL_CREATED',
    entityType: 'hospital',
    entityId: result.hospital.id,
    metadata: { username: payload.username },
    ipAddress,
  });

  return {
    id: result.hospital.id,
    name: result.hospital.name,
    email: result.hospital.email,
    mobile: result.hospital.mobile,
    username: result.user.username,
    createdAt: result.hospital.createdAt,
  };
}

export async function listHospitals() {
  const hospitals = await prisma.hospital.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      users: {
        where: { role: 'HOSPITAL' },
        select: { username: true, email: true, mobile: true, status: true },
      },
      _count: { select: { workers: true, reports: true } },
    },
  });

  return hospitals.map((h) => ({
    id: h.id,
    name: h.name,
    email: h.email,
    mobile: h.mobile,
    status: h.status,
    username: h.users[0]?.username || null,
    workersCount: h._count.workers,
    reportsCount: h._count.reports,
    createdAt: h.createdAt,
  }));
}

export async function getHospital(id) {
  const hospital = await prisma.hospital.findUnique({
    where: { id },
    include: {
      users: {
        where: { role: 'HOSPITAL' },
        select: { id: true, username: true, email: true, mobile: true, status: true },
      },
      _count: { select: { workers: true, reports: true } },
    },
  });
  return hospital;
}

export async function createAgency(payload, actor, ipAddress) {
  const existing = await prisma.user.findUnique({ where: { username: payload.username } });
  if (existing) throw conflict('Username already exists');

  const passwordHash = await hashPassword(payload.password);

  const result = await prisma.$transaction(async (tx) => {
    const agency = await tx.agency.create({
      data: {
        name: payload.name,
        ...(payload.hospitalId ? { hospitalId: payload.hospitalId } : {}),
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
    metadata: { username: payload.username },
    ipAddress,
  });

  return {
    id: result.agency.id,
    name: result.agency.name,
    username: result.user.username,
    createdAt: result.agency.createdAt,
  };
}

export async function listAgencies() {
  const agencies = await prisma.agency.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      users: {
        where: { role: 'AGENCY' },
        select: { username: true, email: true, mobile: true, status: true },
      },
      _count: { select: { workers: true } },
    },
  });

  return agencies.map((a) => ({
    id: a.id,
    name: a.name,
    status: a.status,
    username: a.users[0]?.username || null,
    workersCount: a._count.workers,
    createdAt: a.createdAt,
  }));
}
