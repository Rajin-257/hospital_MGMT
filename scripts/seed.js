import dotenv from 'dotenv';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { User, Hospital, Agency } from '../models/index.js';
import { hashPassword } from '../utils/password.js';

dotenv.config();

async function ensureUser({ username, password, email, mobile, role, hospitalId, agencyId }) {
  const passwordHash = await hashPassword(password);
  const existing = await User.findOne({ where: { username } });
  if (existing) {
    await existing.update({
      passwordHash,
      email: email || null,
      mobile: mobile || null,
      role,
      status: 'ACTIVE',
      hospitalId: hospitalId || null,
      agencyId: agencyId || null,
    });
    return existing;
  }
  return User.create({
    username,
    passwordHash,
    email: email || null,
    mobile: mobile || null,
    role,
    status: 'ACTIVE',
    hospitalId: hospitalId || null,
    agencyId: agencyId || null,
  });
}

async function main() {
  await connectDatabase();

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

  let hospital = await Hospital.findOne({ where: { name: 'Demo Medical Center' } });
  if (!hospital) {
    hospital = await Hospital.create({
      name: 'Demo Medical Center',
      email: 'hospital@demo.local',
      mobile: '01700000001',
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

  let agency = await Agency.findOne({ where: { name: 'Demo Agency' } });
  if (!agency) {
    agency = await Agency.create({ name: 'Demo Agency', hospitalId: hospital.id });
  } else if (!agency.hospitalId) {
    await agency.update({ hospitalId: hospital.id });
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
    await disconnectDatabase();
  });
