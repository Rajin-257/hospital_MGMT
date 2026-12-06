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

// sync() does not alter existing tables, so relax the file columns here
// (a report may now exist without a PDF). Safe to run on every start.
async function makeReportFileColumnsNullable() {
  const [rows] = await sequelize.query(
    `SELECT COLUMN_NAME, IS_NULLABLE FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'medical_reports'
       AND COLUMN_NAME IN ('file_path','original_filename','mime_type','file_size')`
  );
  const definitions = {
    file_path: 'VARCHAR(255) NULL',
    original_filename: 'VARCHAR(255) NULL',
    mime_type: 'VARCHAR(255) NULL',
    file_size: 'INT NULL',
  };
  for (const row of rows) {
    if (row.IS_NULLABLE === 'NO') {
      await sequelize.query(
        `ALTER TABLE medical_reports MODIFY ${row.COLUMN_NAME} ${definitions[row.COLUMN_NAME]}`
      );
      logger.info(`medical_reports.${row.COLUMN_NAME} is now nullable`);
    }
  }
}

export async function connectDatabase() {
  await sequelize.authenticate();
  await import('../models/index.js');
  await sequelize.sync();
  await makeReportFileColumnsNullable();
  logger.info('Database connected (Sequelize)');
}

export async function disconnectDatabase() {
  await sequelize.close();
}
