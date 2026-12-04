import { prisma } from '../../config/database.js';
import { logger } from '../../config/logger.js';

export async function writeAudit({
  userId = null,
  action,
  entityType = null,
  entityId = null,
  metadata = null,
  ipAddress = null,
}) {
  try {
    await prisma.auditLog.create({
      data: {
        userId,
        action,
        entityType,
        entityId,
        metadata: metadata ?? undefined,
        ipAddress,
      },
    });
  } catch (err) {
    logger.error({ err, action }, 'Failed to write audit log');
  }
}
