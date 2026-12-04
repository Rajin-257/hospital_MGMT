import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { env } from './environment.js';

export function ensureReportStorage() {
  const dir = path.resolve(env.reportStoragePath);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    cb(null, ensureReportStorage());
  },
  filename(_req, file, cb) {
    const safeBase = path
      .basename(file.originalname)
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .slice(0, 80);
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2, 10)}-${safeBase}`);
  },
});

function pdfFilter(_req, file, cb) {
  const okMime = file.mimetype === 'application/pdf';
  const okExt = path.extname(file.originalname).toLowerCase() === '.pdf';
  if (okMime && okExt) {
    cb(null, true);
  } else {
    cb(new Error('Only PDF files are allowed'));
  }
}

export const reportUpload = multer({
  storage,
  fileFilter: pdfFilter,
  limits: {
    fileSize: env.maxReportSizeMb * 1024 * 1024,
    files: 1,
  },
});
