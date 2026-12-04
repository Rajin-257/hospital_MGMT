import { prisma } from '../../config/database.js';
import { decryptPassport } from '../../config/security.js';

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

export async function getAgencyDashboard(agencyId) {
  const workers = await prisma.worker.findMany({
    where: { agencyId },
    include: {
      reports: { orderBy: { uploadedAt: 'desc' }, take: 1 },
    },
  });

  const withReport = workers.filter((w) => w.reports.length > 0);
  const statuses = withReport.map((w) => w.reports[0].status);

  const summary = {
    total: withReport.length,
    fit: statuses.filter((s) => s === 'FIT').length,
    unfit: statuses.filter((s) => s === 'UNFIT').length,
    failedUp: statuses.filter((s) => s === 'FAILED_UP').length,
    pending: statuses.filter((s) => s === 'PENDING').length,
    workersTotal: workers.length,
  };

  const todayStart = startOfToday();
  const todayCount = await prisma.medicalReport.count({
    where: {
      uploadedAt: { gte: todayStart },
      worker: { agencyId },
    },
  });

  const recent = await prisma.medicalReport.findMany({
    where: { worker: { agencyId } },
    include: {
      worker: true,
      hospital: true,
    },
    orderBy: { uploadedAt: 'desc' },
    take: 10,
  });

  return {
    summary,
    today: {
      uploadedReports: todayCount,
      date: todayStart.toISOString().slice(0, 10),
    },
    recentReports: recent.map((r) => ({
      id: r.id,
      status: r.status,
      uploadedAt: r.uploadedAt,
      workerName: r.worker.name,
      passportNumber: decryptPassport(r.worker.passportEncrypted),
      passportMasked: decryptPassport(r.worker.passportEncrypted),
      hospitalName: r.hospital.name,
    })),
  };
}

export async function getHospitalDashboard(hospitalId) {
  const [workers, reports, todayReports] = await Promise.all([
    prisma.worker.count({ where: { hospitalId } }),
    prisma.medicalReport.count({ where: { hospitalId } }),
    prisma.medicalReport.count({
      where: { hospitalId, uploadedAt: { gte: startOfToday() } },
    }),
  ]);

  const byStatus = await prisma.medicalReport.groupBy({
    by: ['status'],
    where: { hospitalId },
    _count: { _all: true },
  });

  const statusMap = Object.fromEntries(byStatus.map((s) => [s.status, s._count._all]));

  return {
    workers,
    reports,
    todayUploads: todayReports,
    status: {
      fit: statusMap.FIT || 0,
      unfit: statusMap.UNFIT || 0,
      failedUp: statusMap.FAILED_UP || 0,
      pending: statusMap.PENDING || 0,
    },
  };
}

export async function getAdminDashboard() {
  const [hospitals, agencies, workers, reports] = await Promise.all([
    prisma.hospital.count(),
    prisma.agency.count(),
    prisma.worker.count(),
    prisma.medicalReport.count(),
  ]);
  return { hospitals, agencies, workers, reports };
}
