import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

function required(name, fallback) {
  const value = process.env[name] ?? fallback;
  if (value === undefined || value === '') {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

const db = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  name: process.env.DB_NAME || 'medical_report_system',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  // Local dev only: lets mysql2 fetch the RSA key for caching_sha2_password without TLS.
  allowPublicKeyRetrieval: process.env.DB_ALLOW_PUBLIC_KEY === 'true',
  ssl: process.env.DB_SSL === 'true',
};

const databaseUrl = `mysql://${encodeURIComponent(db.user)}:${encodeURIComponent(db.password)}@${db.host}:${db.port}/${db.name}`;

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT || 3000),
  appName: process.env.APP_NAME || 'Medical Report System',
  appUrl: process.env.APP_URL || 'http://localhost:3000',
  db,
  databaseUrl,
  sessionSecret: required('SESSION_SECRET', 'dev-only-session-secret-change-me-32chars'),
  sessionCookieName: process.env.SESSION_COOKIE_NAME || 'mrs.sid',
  sessionMaxAgeMs: Number(process.env.SESSION_MAX_AGE_MS || 8 * 60 * 60 * 1000),
  passportEncryptionKey: required(
    'PASSPORT_ENCRYPTION_KEY',
    '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef'
  ),
  passportLookupKey: required(
    'PASSPORT_LOOKUP_KEY',
    'fedcba9876543210fedcba9876543210fedcba9876543210fedcba9876543210'
  ),
  reportStoragePath: process.env.REPORT_STORAGE_PATH || './storage/reports',
  maxReportSizeMb: Number(process.env.MAX_REPORT_SIZE_MB || 10),
  superAdmin: {
    username: process.env.SUPER_ADMIN_USERNAME || 'superadmin',
    password: process.env.SUPER_ADMIN_PASSWORD || 'ChangeMeNow!123',
    email: process.env.SUPER_ADMIN_EMAIL || 'admin@example.com',
  },
};
