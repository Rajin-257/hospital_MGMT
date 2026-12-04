import { sequelize, User, Hospital, Agency, Worker, MedicalReport } from '../models/index.js';
import { hashPassword } from '../utils/password.js';
import { writeAudit } from '../utils/audit.js';
import { formatDateTime } from '../utils/dates.js';

export async function listHospitals(req, res) {
  const hospitals = await Hospital.findAll({
    order: [['created_at', 'DESC']],
    include: [
      {
        model: User,
        as: 'users',
        where: { role: 'HOSPITAL' },
        required: false,
        attributes: ['username', 'email', 'mobile', 'status'],
      },
    ],
  });

  const items = await Promise.all(
    hospitals.map(async (h) => {
      const [workersCount, reportsCount] = await Promise.all([
        Worker.count({ where: { hospitalId: h.id } }),
        MedicalReport.count({ where: { hospitalId: h.id } }),
      ]);
      return {
        id: h.id,
        name: h.name,
        email: h.email,
        mobile: h.mobile,
        status: h.status,
        username: h.users?.[0]?.username || null,
        workersCount,
        reportsCount,
        createdAt: formatDateTime(h.createdAt),
      };
    })
  );

  res.render('pages/admin/hospitals', {
    title: 'Medical Centers',
    layout: 'layouts/app',
    items,
    form: req.session.formData || null,
    showForm: req.query.create === '1' || Boolean(req.session.formData),
  });
  delete req.session.formData;
}

export async function createHospital(req, res) {
  const payload = {
    hospitalName: String(req.body.hospitalName || '').trim(),
    username: String(req.body.username || '').trim(),
    password: String(req.body.password || ''),
    confirmPassword: String(req.body.confirmPassword || ''),
    email: String(req.body.email || '').trim() || null,
    mobile: String(req.body.mobile || '').trim() || null,
  };

  const fail = (message) => {
    req.session.formData = payload;
    res.flash('error', message);
    return res.redirect('/app/hospitals?create=1');
  };

  if (!payload.hospitalName || !payload.username || !payload.password) {
    return fail('Hospital name, username and password are required');
  }
  if (payload.password !== payload.confirmPassword) {
    return fail('Password confirmation does not match');
  }

  const existing = await User.findOne({ where: { username: payload.username } });
  if (existing) return fail('Username already exists');

  const passwordHash = await hashPassword(payload.password);

  const result = await sequelize.transaction(async (t) => {
    const hospital = await Hospital.create(
      {
        name: payload.hospitalName,
        email: payload.email,
        mobile: payload.mobile,
      },
      { transaction: t }
    );

    const user = await User.create(
      {
        username: payload.username,
        email: payload.email,
        mobile: payload.mobile,
        passwordHash,
        role: 'HOSPITAL',
        hospitalId: hospital.id,
      },
      { transaction: t }
    );

    return { hospital, user };
  });

  await writeAudit({
    userId: req.user.id,
    action: 'HOSPITAL_CREATED',
    entityType: 'hospital',
    entityId: result.hospital.id,
    metadata: { username: payload.username },
    ipAddress: req.ip,
  });

  res.flash('success', 'Hospital created successfully');
  return res.redirect('/app/hospitals');
}

export async function listAgencies(req, res) {
  const agencies = await Agency.findAll({
    order: [['created_at', 'DESC']],
    include: [
      {
        model: User,
        as: 'users',
        where: { role: 'AGENCY' },
        required: false,
        attributes: ['username', 'email', 'mobile', 'status'],
      },
    ],
  });

  const items = await Promise.all(
    agencies.map(async (a) => ({
      id: a.id,
      name: a.name,
      status: a.status,
      username: a.users?.[0]?.username || null,
      workersCount: await Worker.count({ where: { agencyId: a.id } }),
      createdAt: formatDateTime(a.createdAt),
    }))
  );

  const hospitals = await Hospital.findAll({
    where: { status: 'ACTIVE' },
    attributes: ['id', 'name'],
    order: [['name', 'ASC']],
  });

  res.render('pages/admin/agencies', {
    title: 'Agencies',
    layout: 'layouts/app',
    items,
    hospitals,
    form: req.session.formData || null,
    showForm: req.query.create === '1' || Boolean(req.session.formData),
  });
  delete req.session.formData;
}

export async function createAgency(req, res) {
  const payload = {
    name: String(req.body.name || '').trim(),
    username: String(req.body.username || '').trim(),
    password: String(req.body.password || ''),
    confirmPassword: String(req.body.confirmPassword || ''),
    email: String(req.body.email || '').trim() || null,
    mobile: String(req.body.mobile || '').trim() || null,
    hospitalId: String(req.body.hospitalId || '').trim() || null,
  };

  const fail = (message) => {
    req.session.formData = payload;
    res.flash('error', message);
    return res.redirect('/app/agencies?create=1');
  };

  if (!payload.name || !payload.username || !payload.password) {
    return fail('Name, username and password are required');
  }
  if (payload.password !== payload.confirmPassword) {
    return fail('Password confirmation does not match');
  }

  const existing = await User.findOne({ where: { username: payload.username } });
  if (existing) return fail('Username already exists');

  const passwordHash = await hashPassword(payload.password);

  const result = await sequelize.transaction(async (t) => {
    const agency = await Agency.create(
      {
        name: payload.name,
        hospitalId: payload.hospitalId,
      },
      { transaction: t }
    );

    const user = await User.create(
      {
        username: payload.username,
        email: payload.email,
        mobile: payload.mobile,
        passwordHash,
        role: 'AGENCY',
        agencyId: agency.id,
      },
      { transaction: t }
    );

    return { agency, user };
  });

  await writeAudit({
    userId: req.user.id,
    action: 'AGENCY_CREATED',
    entityType: 'agency',
    entityId: result.agency.id,
    metadata: { username: payload.username },
    ipAddress: req.ip,
  });

  res.flash('success', 'Agency created successfully');
  return res.redirect('/app/agencies');
}
