import { User, Hospital, Agency } from '../models/index.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { unauthorized } from '../utils/errors.js';
import { writeAudit } from '../utils/audit.js';

function toSessionUser(user) {
  return {
    id: user.id,
    username: user.username,
    role: user.role,
    hospitalId: user.hospitalId,
    agencyId: user.agencyId,
    hospitalName: user.hospital?.name || null,
    agencyName: user.agency?.name || null,
  };
}

export function showLogin(req, res) {
  res.render('pages/auth/login', {
    title: 'Sign in',
    layout: 'layouts/auth',
  });
}

export async function login(req, res) {
  const username = String(req.body.username || '').trim();
  const password = String(req.body.password || '');

  const user = await User.findOne({
    where: { username },
    include: [
      { model: Hospital, as: 'hospital' },
      { model: Agency, as: 'agency' },
    ],
  });

  if (!user || user.status !== 'ACTIVE') {
    await writeAudit({
      action: 'LOGIN_FAILED',
      metadata: { username },
      ipAddress: req.ip,
    });
    res.flash('error', 'Invalid username or password');
    return res.redirect('/login');
  }

  const valid = await verifyPassword(user.passwordHash, password);
  if (!valid) {
    await writeAudit({
      userId: user.id,
      action: 'LOGIN_FAILED',
      metadata: { username },
      ipAddress: req.ip,
    });
    res.flash('error', 'Invalid username or password');
    return res.redirect('/login');
  }

  const publicUser = toSessionUser(user);
  req.session.userId = publicUser.id;
  req.session.username = publicUser.username;
  req.session.role = publicUser.role;
  req.session.hospitalId = publicUser.hospitalId;
  req.session.agencyId = publicUser.agencyId;
  req.session.hospitalName = publicUser.hospitalName;
  req.session.agencyName = publicUser.agencyName;

  await writeAudit({
    userId: user.id,
    action: 'LOGIN_SUCCESS',
    ipAddress: req.ip,
  });

  await new Promise((resolve, reject) => {
    req.session.save((err) => (err ? reject(err) : resolve()));
  });

  return res.redirect('/app');
}

export async function logout(req, res) {
  const userId = req.session?.userId || null;
  await new Promise((resolve, reject) => {
    req.session.destroy((err) => (err ? reject(err) : resolve()));
  });
  await writeAudit({ userId, action: 'LOGOUT', ipAddress: req.ip });
  res.clearCookie(req.app.get('sessionCookieName') || 'mrs.sid');
  return res.redirect('/login');
}

export async function showAccount(req, res) {
  res.render('pages/account/index', {
    title: 'Account',
    layout: 'layouts/app',
  });
}

export async function changePassword(req, res) {
  const { currentPassword, newPassword, confirmPassword } = req.body;

  if (!newPassword || newPassword.length < 8) {
    res.flash('error', 'New password must be at least 8 characters');
    return res.redirect('/app/account');
  }
  if (newPassword !== confirmPassword) {
    res.flash('error', 'Password confirmation does not match');
    return res.redirect('/app/account');
  }

  const user = await User.findByPk(req.user.id);
  if (!user) throw unauthorized();

  const valid = await verifyPassword(user.passwordHash, currentPassword || '');
  if (!valid) {
    res.flash('error', 'Current password is incorrect');
    return res.redirect('/app/account');
  }

  user.passwordHash = await hashPassword(newPassword);
  await user.save();

  await writeAudit({
    userId: user.id,
    action: 'PASSWORD_CHANGED',
    ipAddress: req.ip,
  });

  res.flash('success', 'Password changed successfully');
  return res.redirect('/app/account');
}

