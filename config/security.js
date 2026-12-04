import crypto from 'crypto';
import { env } from './environment.js';

function keyFromHex(hex, label) {
  const buf = Buffer.from(hex, 'hex');
  if (buf.length !== 32) {
    throw new Error(`${label} must be 32 bytes (64 hex characters)`);
  }
  return buf;
}

const encKey = keyFromHex(env.passportEncryptionKey, 'PASSPORT_ENCRYPTION_KEY');
const lookupKey = keyFromHex(env.passportLookupKey, 'PASSPORT_LOOKUP_KEY');

export function normalizePassport(passport) {
  return String(passport || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');
}

export function encryptPassport(passport) {
  const normalized = normalizePassport(passport);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', encKey, iv);
  const encrypted = Buffer.concat([cipher.update(normalized, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString('base64');
}

export function decryptPassport(payload) {
  const buf = Buffer.from(payload, 'base64');
  const iv = buf.subarray(0, 12);
  const tag = buf.subarray(12, 28);
  const data = buf.subarray(28);
  const decipher = crypto.createDecipheriv('aes-256-gcm', encKey, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
}

export function passportLookupHash(passport) {
  const normalized = normalizePassport(passport);
  return crypto.createHmac('sha256', lookupKey).update(normalized).digest('hex');
}

export function maskPassport(passport) {
  const value = normalizePassport(passport);
  if (value.length <= 4) return '****';
  return `${'*'.repeat(Math.max(0, value.length - 4))}${value.slice(-4)}`;
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function randomToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}
