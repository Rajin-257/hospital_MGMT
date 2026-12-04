import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const agencies = await prisma.agency.findMany({
  select: { id: true, name: true, hospitalId: true, status: true },
});
console.log(JSON.stringify(agencies, null, 2));
await prisma.$disconnect();
