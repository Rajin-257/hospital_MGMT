import { Store } from 'express-session';
import { UserSession } from '../models/index.js';

export class SequelizeSessionStore extends Store {
  async get(sid, callback) {
    try {
      const row = await UserSession.findByPk(sid);
      if (!row) return callback(null, null);
      if (row.expiresAt.getTime() < Date.now()) {
        await UserSession.destroy({ where: { id: sid } }).catch(() => {});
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

      const existing = await UserSession.findByPk(sid);
      if (existing) {
        await existing.update({ userId, sessionData, expiresAt });
      } else {
        await UserSession.create({ id: sid, userId, sessionData, expiresAt });
      }
      callback?.(null);
    } catch (err) {
      callback?.(err);
    }
  }

  async destroy(sid, callback) {
    try {
      await UserSession.destroy({ where: { id: sid } }).catch(() => {});
      callback?.(null);
    } catch (err) {
      callback?.(err);
    }
  }

  async touch(sid, session, callback) {
    return this.set(sid, session, callback);
  }
}
