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
      'req.headers.cookie',
      'passport',
      'passportNumber',
    ],
    remove: true,
  },
});
