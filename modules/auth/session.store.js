import { Store } from 'express-session';
import { prisma } from '../../config/database.js';

export class PrismaSessionStore extends Store {
  async get(sid, callback) {
    try {
      const row = await prisma.userSession.findUnique({ where: { id: sid } });
      if (!row) return callback(null, null);
      if (row.expiresAt.getTime() < Date.now()) {
        await prisma.userSession.delete({ where: { id: sid } }).catch(() => {});
        return callback(null, null);
      }
      return callback(null, JSON.parse(row.sessionData));
    } catch (err) {
      return callback(err);
    }
  }

  async set(sid, session, callback) {
    try {
      const expiresAt = session.cookie?.expires
        ? new Date(session.cookie.expires)
        : new Date(Date.now() + (session.cookie?.maxAge || 8 * 60 * 60 * 1000));
      const userId = session.userId || null;
      const sessionData = JSON.stringify(session);
      await prisma.userSession.upsert({
        where: { id: sid },
        create: { id: sid, userId, sessionData, expiresAt },
        update: { userId, sessionData, expiresAt },
      });
      callback?.(null);
    } catch (err) {
      callback?.(err);
    }
  }

  async destroy(sid, callback) {
    try {
      await prisma.userSession.delete({ where: { id: sid } }).catch(() => {});
      callback?.(null);
    } catch (err) {
      callback?.(err);
    }
  }

  async touch(sid, session, callback) {
    return this.set(sid, session, callback);
  }
}
