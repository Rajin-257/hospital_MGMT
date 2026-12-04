import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const workers = await prisma.worker.findMany({ orderBy: { createdAt: 'asc' } });
let i = 1;
for (const w of workers) {
  await prisma.worker.update({
    where: { id: w.id },
    data: {
      workerCode: w.workerCode || `W${String(i).padStart(5, '0')}`,
      entryDate: w.entryDate || w.createdAt,
      attend: w.attend || 'PENDING',
    },
  });
  i += 1;
}
console.log('backfilled', workers.length);
await prisma.$disconnect();
