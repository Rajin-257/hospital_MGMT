import session from 'express-session';
import { SequelizeSessionStore } from '../middleware/session.store.js';
import { env } from './environment.js';

export function createSessionMiddleware() {
  return session({
    name: env.sessionCookieName,
    secret: env.sessionSecret,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    store: new SequelizeSessionStore(),
    cookie: {
      httpOnly: true,
      secure: env.isProd,
      sameSite: 'lax',
      maxAge: env.sessionMaxAgeMs,
    },
  });
}
