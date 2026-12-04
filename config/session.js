import session from 'express-session';
import { PrismaSessionStore } from '../modules/auth/session.store.js';
import { env } from './environment.js';

export function createSessionMiddleware() {
  return session({
    name: env.sessionCookieName,
    secret: env.sessionSecret,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    store: new PrismaSessionStore(),
    cookie: {
      httpOnly: true,
      secure: env.isProd,
      sameSite: env.isProd ? 'lax' : 'lax',
      maxAge: env.sessionMaxAgeMs,
    },
  });
}
