import { Sequelize } from 'sequelize';
import { env } from './environment.js';
import { logger } from './logger.js';

export const sequelize = new Sequelize(env.db.name, env.db.user, env.db.password, {
  host: env.db.host,
  port: env.db.port,
  dialect: 'mysql',
  logging: false,
  dialectOptions: {
    ...(env.db.allowPublicKeyRetrieval ? { allowPublicKeyRetrieval: true } : {}),
    ...(env.db.ssl ? { ssl: { rejectUnauthorized: true } } : {}),
  },
  define: {
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
});

export async function connectDatabase() {
  await sequelize.authenticate();
  await import('../models/index.js');
  await sequelize.sync();
  logger.info('Database connected (Sequelize)');
}

export async function disconnectDatabase() {
  await sequelize.close();
}
