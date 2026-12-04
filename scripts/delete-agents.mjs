import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
const deleted = await prisma.user.deleteMany({ where: { role: 'AGENT' } });
console.log('deleted_agents', deleted.count);
await prisma.$disconnect();
