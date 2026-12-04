import { Op } from 'sequelize';
import { Hospital, Agency, Worker, MedicalReport } from '../models/index.js';
import { decryptPassport } from '../config/security.js';
import { formatDateTime, statusLabel } from '../utils/dates.js';

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

export async function showDashboard(req, res) {
  const { role, hospitalId, agencyId } = req.user;

  if (role === 'SUPER_ADMIN') {
    const [hospitals, agencies, workers, reports] = await Promise.all([
      Hospital.count(),
      Agency.count(),
      Worker.count(),
      MedicalReport.count(),
    ]);
    return res.render('pages/dashboard/admin', {
      title: 'Overview',
      layout: 'layouts/app',
      stats: { hospitals, agencies, workers, reports },
    });
  }

  if (role === 'HOSPITAL') {
    const today = startOfToday();
    const [workers, reports, todayUploads, byStatus] = await Promise.all([
      Worker.count({ where: { hospitalId } }),
      MedicalReport.count({ where: { hospitalId } }),
      MedicalReport.count({
        where: { hospitalId, uploadedAt: { [Op.gte]: today } },
      }),
      MedicalReport.findAll({
        attributes: ['status', [MedicalReport.sequelize.fn('COUNT', MedicalReport.sequelize.col('id')), 'count']],
        where: { hospitalId },
        group: ['status'],
        raw: true,
      }),
    ]);

    const statusMap = Object.fromEntries(byStatus.map((s) => [s.status, Number(s.count)]));
    return res.render('pages/dashboard/hospital', {
      title: 'Dashboard',
      layout: 'layouts/app',
      subtitle: req.user.hospitalName || 'Your hospital',
      stats: {
        workers,
        reports,
        todayUploads,
        fit: statusMap.FIT || 0,
        unfit: statusMap.UNFIT || 0,
        failedUp: statusMap.FAILED_UP || 0,
        pending: statusMap.PENDING || 0,
      },
    });
  }

  // AGENCY
  const workers = await Worker.findAll({
    where: { agencyId },
    include: [
      {
        model: MedicalReport,
        as: 'reports',
        separate: true,
        limit: 1,
        order: [['uploaded_at', 'DESC']],
      },
    ],
  });

  const withReport = workers.filter((w) => w.reports?.length > 0);
  const statuses = withReport.map((w) => w.reports[0].status);
  const today = startOfToday();

  const todayCount = await MedicalReport.count({
    where: { uploadedAt: { [Op.gte]: today } },
    include: [
      {
        model: Worker,
        as: 'worker',
        attributes: [],
        where: { agencyId },
        required: true,
      },
    ],
    distinct: true,
    col: 'id',
  });

  const recent = await MedicalReport.findAll({
    include: [
      {
        model: Worker,
        as: 'worker',
        where: { agencyId },
        required: true,
      },
      { model: Hospital, as: 'hospital' },
    ],
    order: [['uploaded_at', 'DESC']],
    limit: 10,
  });

  return res.render('pages/dashboard/agency', {
    title: 'Dashboard',
    layout: 'layouts/app',
    subtitle: req.user.agencyName || 'Your agency',
    summary: {
      total: withReport.length,
      fit: statuses.filter((s) => s === 'FIT').length,
      unfit: statuses.filter((s) => s === 'UNFIT').length,
      failedUp: statuses.filter((s) => s === 'FAILED_UP').length,
      pending: statuses.filter((s) => s === 'PENDING').length,
    },
    today: {
      uploadedReports: todayCount,
      date: today.toISOString().slice(0, 10),
    },
    recentReports: recent.map((r) => ({
      id: r.id,
      status: r.status,
      statusLabel: statusLabel(r.status),
      uploadedAt: formatDateTime(r.uploadedAt),
      workerName: r.worker.name,
      passportNumber: decryptPassport(r.worker.passportEncrypted),
      hospitalName: r.hospital?.name || '—',
    })),
  });
}
