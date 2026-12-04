import { Sequelize } from 'sequelize';
import { env } from './environment.js';
import { logger } from './logger.js';

function dbConfigFromUrl(databaseUrl) {
  const url = new URL(databaseUrl);
  return {
    database: url.pathname.replace(/^\//, ''),
    username: decodeURIComponent(url.username || 'root'),
    password: decodeURIComponent(url.password || ''),
    host: url.hostname || 'localhost',
    port: Number(url.port || 3306),
  };
}

const db = dbConfigFromUrl(env.databaseUrl);

export const sequelize = new Sequelize(db.database, db.username, db.password, {
  host: db.host,
  port: db.port,
  dialect: 'mysql',
  logging: false,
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
