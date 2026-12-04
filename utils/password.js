import argon2 from 'argon2';

const ARGON_OPTS = {
  type: argon2.argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
};

export async function hashPassword(password) {
  return argon2.hash(password, ARGON_OPTS);
}

export async function verifyPassword(hash, password) {
  return argon2.verify(hash, password);
}
