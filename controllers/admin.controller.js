import { sequelize, User, Hospital, Agency, Worker, MedicalReport } from '../models/index.js';
import { hashPassword } from '../utils/password.js';
import { writeAudit } from '../utils/audit.js';
import { formatDateTime } from '../utils/dates.js';
import { notFound } from '../utils/errors.js';

async function mapHospital(h) {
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
    userEmail: h.users?.[0]?.email || h.email || null,
    userMobile: h.users?.[0]?.mobile || h.mobile || null,
    workersCount,
    reportsCount,
    createdAt: formatDateTime(h.createdAt),
  };
}

export async function listHospitals(req, res) {
  const hospitals = await Hospital.findAll({
    order: [['created_at', 'DESC']],
    include: [
      {
        model: User,
        as: 'users',
        where: { role: 'HOSPITAL' },
        required: false,
        attributes: ['id', 'username', 'email', 'mobile', 'status'],
      },
    ],
  });

  const items = await Promise.all(hospitals.map((h) => mapHospital(h)));
  const editId = String(req.query.edit || '').trim();
  const editItem = editId ? items.find((h) => h.id === editId) || null : null;

  res.render('pages/admin/hospitals', {
    title: 'Medical Centers',
    layout: 'layouts/app',
    items,
    form: req.session.formData || (editItem
      ? {
          hospitalName: editItem.name,
          username: editItem.username || '',
          email: editItem.email || '',
          mobile: editItem.mobile || '',
          status: editItem.status,
        }
      : null),
    showForm: req.query.create === '1' || Boolean(req.session.formData) || Boolean(editItem),
    editId: editItem ? editItem.id : null,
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

export async function updateHospital(req, res) {
  const id = String(req.params.id || '').trim();
  const payload = {
    hospitalName: String(req.body.hospitalName || '').trim(),
    username: String(req.body.username || '').trim(),
    password: String(req.body.password || ''),
    confirmPassword: String(req.body.confirmPassword || ''),
    email: String(req.body.email || '').trim() || null,
    mobile: String(req.body.mobile || '').trim() || null,
    status: String(req.body.status || 'ACTIVE').toUpperCase(),
  };

  const fail = (message) => {
    req.session.formData = payload;
    res.flash('error', message);
    return res.redirect(`/app/hospitals?edit=${id}`);
  };

  if (!payload.hospitalName || !payload.username) {
    return fail('Hospital name and username are required');
  }
  if (!['ACTIVE', 'INACTIVE'].includes(payload.status)) {
    return fail('Invalid status');
  }
  if (payload.password || payload.confirmPassword) {
    if (payload.password !== payload.confirmPassword) {
      return fail('Password confirmation does not match');
    }
    if (payload.password.length < 8) {
      return fail('Password must be at least 8 characters');
    }
  }

  const hospital = await Hospital.findByPk(id, {
    include: [
      {
        model: User,
        as: 'users',
        where: { role: 'HOSPITAL' },
        required: false,
      },
    ],
  });
  if (!hospital) throw notFound('Hospital not found');

  const loginUser = hospital.users?.[0] || null;
  const usernameTaken = await User.findOne({ where: { username: payload.username } });
  if (usernameTaken && (!loginUser || usernameTaken.id !== loginUser.id)) {
    return fail('Username already exists');
  }

  await sequelize.transaction(async (t) => {
    await hospital.update(
      {
        name: payload.hospitalName,
        email: payload.email,
        mobile: payload.mobile,
        status: payload.status,
      },
      { transaction: t }
    );

    if (loginUser) {
      const userPatch = {
        username: payload.username,
        email: payload.email,
        mobile: payload.mobile,
        status: payload.status,
      };
      if (payload.password) {
        userPatch.passwordHash = await hashPassword(payload.password);
      }
      await loginUser.update(userPatch, { transaction: t });
    }
  });

  await writeAudit({
    userId: req.user.id,
    action: 'HOSPITAL_UPDATED',
    entityType: 'hospital',
    entityId: hospital.id,
    metadata: { username: payload.username, status: payload.status },
    ipAddress: req.ip,
  });

  res.flash('success', 'Hospital updated successfully');
  return res.redirect('/app/hospitals');
}

export async function deleteHospital(req, res) {
  const id = String(req.params.id || '').trim();
  const hospital = await Hospital.findByPk(id);
  if (!hospital) throw notFound('Hospital not found');

  const workersCount = await Worker.count({ where: { hospitalId: id } });
  if (workersCount > 0) {
    res.flash('error', `Cannot delete hospital with ${workersCount} worker(s). Remove workers first.`);
    return res.redirect('/app/hospitals');
  }

  await sequelize.transaction(async (t) => {
    await User.destroy({ where: { hospitalId: id, role: 'HOSPITAL' }, transaction: t });
    await Agency.update({ hospitalId: null }, { where: { hospitalId: id }, transaction: t });
    await hospital.destroy({ transaction: t });
  });

  await writeAudit({
    userId: req.user.id,
    action: 'HOSPITAL_DELETED',
    entityType: 'hospital',
    entityId: id,
    metadata: { name: hospital.name },
    ipAddress: req.ip,
  });

  res.flash('success', 'Hospital deleted');
  return res.redirect('/app/hospitals');
}

async function mapAgency(a) {
  return {
    id: a.id,
    name: a.name,
    status: a.status,
    hospitalId: a.hospitalId || '',
    hospitalName: a.hospital?.name || null,
    username: a.users?.[0]?.username || null,
    email: a.users?.[0]?.email || null,
    mobile: a.users?.[0]?.mobile || null,
    workersCount: await Worker.count({ where: { agencyId: a.id } }),
    createdAt: formatDateTime(a.createdAt),
  };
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
        attributes: ['id', 'username', 'email', 'mobile', 'status'],
      },
      {
        model: Hospital,
        as: 'hospital',
        attributes: ['id', 'name'],
        required: false,
      },
    ],
  });

  const items = await Promise.all(agencies.map((a) => mapAgency(a)));
  const hospitals = await Hospital.findAll({
    where: { status: 'ACTIVE' },
    attributes: ['id', 'name'],
    order: [['name', 'ASC']],
  });

  const editId = String(req.query.edit || '').trim();
  const editItem = editId ? items.find((a) => a.id === editId) || null : null;

  res.render('pages/admin/agencies', {
    title: 'Agencies',
    layout: 'layouts/app',
    items,
    hospitals,
    form: req.session.formData || (editItem
      ? {
          name: editItem.name,
          username: editItem.username || '',
          email: editItem.email || '',
          mobile: editItem.mobile || '',
          hospitalId: editItem.hospitalId || '',
          status: editItem.status,
        }
      : null),
    showForm: req.query.create === '1' || Boolean(req.session.formData) || Boolean(editItem),
    editId: editItem ? editItem.id : null,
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

export async function updateAgency(req, res) {
  const id = String(req.params.id || '').trim();
  const payload = {
    name: String(req.body.name || '').trim(),
    username: String(req.body.username || '').trim(),
    password: String(req.body.password || ''),
    confirmPassword: String(req.body.confirmPassword || ''),
    email: String(req.body.email || '').trim() || null,
    mobile: String(req.body.mobile || '').trim() || null,
    hospitalId: String(req.body.hospitalId || '').trim() || null,
    status: String(req.body.status || 'ACTIVE').toUpperCase(),
  };

  const fail = (message) => {
    req.session.formData = payload;
    res.flash('error', message);
    return res.redirect(`/app/agencies?edit=${id}`);
  };

  if (!payload.name || !payload.username) {
    return fail('Name and username are required');
  }
  if (!['ACTIVE', 'INACTIVE'].includes(payload.status)) {
    return fail('Invalid status');
  }
  if (payload.password || payload.confirmPassword) {
    if (payload.password !== payload.confirmPassword) {
      return fail('Password confirmation does not match');
    }
    if (payload.password.length < 8) {
      return fail('Password must be at least 8 characters');
    }
  }

  const agency = await Agency.findByPk(id, {
    include: [
      {
        model: User,
        as: 'users',
        where: { role: 'AGENCY' },
        required: false,
      },
    ],
  });
  if (!agency) throw notFound('Agency not found');

  const loginUser = agency.users?.[0] || null;
  const usernameTaken = await User.findOne({ where: { username: payload.username } });
  if (usernameTaken && (!loginUser || usernameTaken.id !== loginUser.id)) {
    return fail('Username already exists');
  }

  if (payload.hospitalId) {
    const hospital = await Hospital.findByPk(payload.hospitalId);
    if (!hospital) return fail('Hospital not found');
  }

  await sequelize.transaction(async (t) => {
    await agency.update(
      {
        name: payload.name,
        hospitalId: payload.hospitalId,
        status: payload.status,
      },
      { transaction: t }
    );

    if (loginUser) {
      const userPatch = {
        username: payload.username,
        email: payload.email,
        mobile: payload.mobile,
        status: payload.status,
      };
      if (payload.password) {
        userPatch.passwordHash = await hashPassword(payload.password);
      }
      await loginUser.update(userPatch, { transaction: t });
    }
  });

  await writeAudit({
    userId: req.user.id,
    action: 'AGENCY_UPDATED',
    entityType: 'agency',
    entityId: agency.id,
    metadata: { username: payload.username, status: payload.status },
    ipAddress: req.ip,
  });

  res.flash('success', 'Agency updated successfully');
  return res.redirect('/app/agencies');
}

export async function deleteAgency(req, res) {
  const id = String(req.params.id || '').trim();
  const agency = await Agency.findByPk(id);
  if (!agency) throw notFound('Agency not found');

  const workersCount = await Worker.count({ where: { agencyId: id } });
  if (workersCount > 0) {
    res.flash('error', `Cannot delete agency with ${workersCount} worker(s). Remove workers first.`);
    return res.redirect('/app/agencies');
  }

  await sequelize.transaction(async (t) => {
    await User.destroy({ where: { agencyId: id, role: 'AGENCY' }, transaction: t });
    await agency.destroy({ transaction: t });
  });

  await writeAudit({
    userId: req.user.id,
    action: 'AGENCY_DELETED',
    entityType: 'agency',
    entityId: id,
    metadata: { name: agency.name },
    ipAddress: req.ip,
  });

  res.flash('success', 'Agency deleted');
  return res.redirect('/app/agencies');
}
