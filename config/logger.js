import pino from 'pino';
import { env } from './environment.js';

export const logger = pino({
  level: env.isProd ? 'info' : 'debug',
  transport: env.isProd
    ? undefined
    : {
        target: 'pino-pretty',
        options: { colorize: true, translateTime: 'SYS:standard' },
      },
  redact: {
    paths: [
      'password',
      'passwordHash',
      'passport',
      'passportNumber',
      'req.headers.cookie',
      'req.headers.authorization',
      'req.headers["set-cookie"]',
      'req.raw.headers.cookie',
      'req.raw.headers.authorization',
      'res.headers["set-cookie"]',
      '*.headers.cookie',
      '*.headers.authorization',
      '*.headers["set-cookie"]',
    ],
    remove: true,
  },
});
