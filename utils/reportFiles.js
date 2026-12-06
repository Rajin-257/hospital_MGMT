import fs from 'fs';
import { fileTypeFromFile } from 'file-type';

export const REPORT_STATUSES = ['PENDING', 'FIT', 'UNFIT', 'FAILED_UP'];

export function discardUpload(file) {
  if (file?.path) fs.unlink(file.path, () => {});
}

export function removeStoredFile(filePath) {
  if (filePath) fs.unlink(filePath, () => {});
}

/** True when the uploaded file's real content is a PDF. */
export async function isPdfUpload(file) {
  const detected = await fileTypeFromFile(file.path);
  return Boolean(detected && detected.mime === 'application/pdf');
}

/** Maps a multer file to MedicalReport column values. */
export function fileColumns(file) {
  return {
    filePath: file.path,
    originalFilename: file.originalname,
    mimeType: 'application/pdf',
    fileSize: file.size,
  };
}
