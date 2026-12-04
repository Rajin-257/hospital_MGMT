import argon2 from 'argon2';
import { prisma } from '../../config/database.js';
import { AppError, unauthorized } from '../shared/errors.js';
import { writeAudit } from '../audit/audit.service.js';

const ARGON_OPTS = {
  type: argon2.argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
};

export async function hashPassword(password) {
  return argon2.hash(password, ARGON_OPTS);
}

export async function verifyPassword(hash, password) {
  return argon2.verify(hash, password);
}

function toPublicUser(user) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    mobile: user.mobile,
    role: user.role,
    hospitalId: user.hospitalId,
    agencyId: user.agencyId,
    hospital: user.hospital
      ? { id: user.hospital.id, name: user.hospital.name }
      : null,
    agency: user.agency ? { id: user.agency.id, name: user.agency.name } : null,
  };
}

export async function login({ username, password, ipAddress, session }) {
  const user = await prisma.user.findUnique({
    where: { username },
    include: { hospital: true, agency: true },
  });

  if (!user || user.status !== 'ACTIVE') {
    await writeAudit({
      action: 'LOGIN_FAILED',
      metadata: { username },
      ipAddress,
    });
    throw unauthorized('Invalid username or password');
  }

  const valid = await verifyPassword(user.passwordHash, password);
  if (!valid) {
    await writeAudit({
      userId: user.id,
      action: 'LOGIN_FAILED',
      metadata: { username },
      ipAddress,
    });
    throw unauthorized('Invalid username or password');
  }

  session.userId = user.id;
  session.username = user.username;
  session.role = user.role;
  session.hospitalId = user.hospitalId;
  session.agencyId = user.agencyId;

  await writeAudit({
    userId: user.id,
    action: 'LOGIN_SUCCESS',
    ipAddress,
  });

  return toPublicUser(user);
}

export async function logout({ session, userId, ipAddress }) {
  await new Promise((resolve, reject) => {
    session.destroy((err) => (err ? reject(err) : resolve()));
  });
  await writeAudit({ userId, action: 'LOGOUT', ipAddress });
}

export async function getMe(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { hospital: true, agency: true },
  });
  if (!user || user.status !== 'ACTIVE') {
    throw unauthorized();
  }
  return toPublicUser(user);
}

export async function changePassword({
  userId,
  currentPassword,
  newPassword,
  ipAddress,
}) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw unauthorized();

  const valid = await verifyPassword(user.passwordHash, currentPassword);
  if (!valid) {
    throw new AppError('Current password is incorrect', 400, 'INVALID_PASSWORD');
  }

  const passwordHash = await hashPassword(newPassword);
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash },
  });

  await writeAudit({
    userId,
    action: 'PASSWORD_CHANGED',
    ipAddress,
  });
}
