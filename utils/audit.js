import { AuditLog } from '../models/index.js';
import { logger } from '../config/logger.js';

export async function writeAudit({
  userId = null,
  action,
  entityType = null,
  entityId = null,
  metadata = null,
  ipAddress = null,
}) {
  try {
    await AuditLog.create({
      userId,
      action,
      entityType,
      entityId,
      metadata: metadata ?? null,
      ipAddress,
    });
  } catch (err) {
    logger.error({ err, action }, 'Failed to write audit log');
  }
}
