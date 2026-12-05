import { Op } from 'sequelize';
import { sequelize, User, Agency, Worker } from '../models/index.js';
import { hashPassword } from '../utils/password.js';
import { writeAudit } from '../utils/audit.js';
import { parseDayEnd, parseDayStart, formatDateTime } from '../utils/dates.js';
import { forbidden, notFound } from '../utils/errors.js';

export async function list(req, res) {
  if (!req.user.hospitalId) throw forbidden('Hospital context required');

  const filters = {
    name: String(req.query.name || '').trim(),
    dateFrom: String(req.query.dateFrom || ''),
    dateTo: String(req.query.dateTo || ''),
  };

  const where = { hospitalId: req.user.hospitalId };
  if (filters.name) where.name = { [Op.like]: `%${filters.name}%` };

  const gte = parseDayStart(filters.dateFrom);
  const lte = parseDayEnd(filters.dateTo);
  if (gte || lte) {
    where.createdAt = {
      ...(gte ? { [Op.gte]: gte } : {}),
      ...(lte ? { [Op.lte]: lte } : {}),
    };
  }

  const agencies = await Agency.findAll({
    where,
    order: [['created_at', 'DESC']],
    include: [
      {
        model: User,
        as: 'users',
        where: { role: 'AGENCY' },
        required: false,
        attributes: ['id', 'username', 'email', 'mobile', 'status'],
      },
    ],
  });

  const items = await Promise.all(
    agencies.map(async (a) => ({
      id: a.id,
      name: a.name,
      status: a.status,
      username: a.users?.[0]?.username || null,
      email: a.users?.[0]?.email || null,
      mobile: a.users?.[0]?.mobile || null,
      workersCount: await Worker.count({ where: { agencyId: a.id } }),
      createdAt: formatDateTime(a.createdAt),
    }))
  );

  const editId = String(req.query.edit || '').trim();
  const editItem = editId ? items.find((a) => a.id === editId) || null : null;

  res.render('pages/hospital/agencies', {
    title: 'Agencies',
    layout: 'layouts/app',
    items,
    filters,
    emptyMessage: items.length === 0 ? 'No agency found' : null,
    form: req.session.formData || (editItem
      ? {
          name: editItem.name,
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

export async function create(req, res) {
  if (!req.user.hospitalId) throw forbidden('Hospital context required');

  const payload = {
    name: String(req.body.name || '').trim(),
    username: String(req.body.username || '').trim(),
    password: String(req.body.password || ''),
    confirmPassword: String(req.body.confirmPassword || ''),
    email: String(req.body.email || '').trim() || null,
    mobile: String(req.body.mobile || '').trim() || null,
  };

  const fail = (message) => {
    req.session.formData = payload;
    res.flash('error', message);
    return res.redirect('/app/hospital-agencies?create=1');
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
        hospitalId: req.user.hospitalId,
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
    metadata: {
      username: payload.username,
      hospitalId: req.user.hospitalId,
      by: 'HOSPITAL',
    },
    ipAddress: req.ip,
  });

  res.flash('success', 'Agency created successfully');
  return res.redirect('/app/hospital-agencies');
}

export async function update(req, res) {
  if (!req.user.hospitalId) throw forbidden('Hospital context required');

  const id = String(req.params.id || '').trim();
  const payload = {
    name: String(req.body.name || '').trim(),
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
    return res.redirect(`/app/hospital-agencies?edit=${id}`);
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

  const agency = await Agency.findOne({
    where: { id, hospitalId: req.user.hospitalId },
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

  await sequelize.transaction(async (t) => {
    await agency.update(
      {
        name: payload.name,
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
    metadata: {
      username: payload.username,
      hospitalId: req.user.hospitalId,
      by: 'HOSPITAL',
      status: payload.status,
    },
    ipAddress: req.ip,
  });

  res.flash('success', 'Agency updated successfully');
  return res.redirect('/app/hospital-agencies');
}

export async function remove(req, res) {
  if (!req.user.hospitalId) throw forbidden('Hospital context required');

  const id = String(req.params.id || '').trim();
  const agency = await Agency.findOne({
    where: { id, hospitalId: req.user.hospitalId },
  });
  if (!agency) throw notFound('Agency not found');

  const workersCount = await Worker.count({ where: { agencyId: id } });
  if (workersCount > 0) {
    res.flash('error', `Cannot delete agency with ${workersCount} worker(s). Remove workers first.`);
    return res.redirect('/app/hospital-agencies');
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
    metadata: {
      name: agency.name,
      hospitalId: req.user.hospitalId,
      by: 'HOSPITAL',
    },
    ipAddress: req.ip,
  });

  res.flash('success', 'Agency deleted');
  return res.redirect('/app/hospital-agencies');
}
