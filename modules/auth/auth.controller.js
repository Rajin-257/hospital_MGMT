import * as authService from './auth.service.js';
import { ok } from '../shared/response.js';

export async function login(req, res) {
  const data = await authService.login({
    username: req.body.username,
    password: req.body.password,
    ipAddress: req.ip,
    session: req.session,
  });
  return ok(res, data, 'Logged in');
}

export async function logout(req, res) {
  const userId = req.session?.userId || null;
  await authService.logout({
    session: req.session,
    userId,
    ipAddress: req.ip,
  });
  return ok(res, null, 'Logged out');
}

export async function me(req, res) {
  const data = await authService.getMe(req.session.userId);
  return ok(res, data);
}

export async function changePassword(req, res) {
  await authService.changePassword({
    userId: req.session.userId,
    currentPassword: req.body.currentPassword,
    newPassword: req.body.newPassword,
    ipAddress: req.ip,
  });
  return ok(res, null, 'Password changed');
}
