import { PrismaClient } from '@prisma/client';
import argon2 from 'argon2';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

async function hash(password) {
  return argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });
}

async function ensureUser({ username, password, email, mobile, role, hospitalId, agencyId }) {
  const passwordHash = await hash(password);
  return prisma.user.upsert({
    where: { username },
    update: {
      passwordHash,
      email: email || null,
      mobile: mobile || null,
      role,
      status: 'ACTIVE',
      hospitalId: hospitalId || null,
      agencyId: agencyId || null,
    },
    create: {
      username,
      passwordHash,
      email: email || null,
      mobile: mobile || null,
      role,
      status: 'ACTIVE',
      hospitalId: hospitalId || null,
      agencyId: agencyId || null,
    },
  });
}

async function main() {
  const adminUser = process.env.SUPER_ADMIN_USERNAME || 'superadmin';
  const adminPass = process.env.SUPER_ADMIN_PASSWORD || 'ChangeMeNow!123';
  const adminEmail = process.env.SUPER_ADMIN_EMAIL || 'admin@example.com';

  await ensureUser({
    username: adminUser,
    password: adminPass,
    email: adminEmail,
    role: 'SUPER_ADMIN',
  });
  console.log(`Super Admin ready: ${adminUser} / ${adminPass}`);

  let hospital = await prisma.hospital.findFirst({ where: { name: 'Demo Medical Center' } });
  if (!hospital) {
    hospital = await prisma.hospital.create({
      data: {
        name: 'Demo Medical Center',
        email: 'hospital@demo.local',
        mobile: '01700000001',
      },
    });
  }

  await ensureUser({
    username: 'hospital1',
    password: 'Hospital@123',
    email: 'hospital@demo.local',
    mobile: '01700000001',
    role: 'HOSPITAL',
    hospitalId: hospital.id,
  });
  console.log('Hospital ready: hospital1 / Hospital@123');

  let agency = await prisma.agency.findFirst({ where: { name: 'Demo Agency' } });
  if (!agency) {
    agency = await prisma.agency.create({
      data: { name: 'Demo Agency', hospitalId: hospital.id },
    });
  } else if (!agency.hospitalId) {
    agency = await prisma.agency.update({
      where: { id: agency.id },
      data: { hospitalId: hospital.id },
    });
  }

  await ensureUser({
    username: 'agency1',
    password: 'Agency@123',
    email: 'agency@demo.local',
    mobile: '01700000002',
    role: 'AGENCY',
    agencyId: agency.id,
  });
  console.log('Agency ready: agency1 / Agency@123');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
