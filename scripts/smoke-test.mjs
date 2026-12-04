/**
 * Basic smoke test against a running server on PORT (default 3000).
 */
const base = `http://127.0.0.1:${process.env.PORT || 3000}/api/v1`;

function jarFrom(res) {
  const raw = res.headers.getSetCookie?.() || [];
  return raw.map((c) => c.split(';')[0]).join('; ');
}

async function main() {
  const health = await fetch(`${base}/health`);
  const healthJson = await health.json();
  if (!health.ok || !healthJson.success) throw new Error('Health check failed');

  const csrfRes = await fetch(`${base}/auth/csrf`);
  const csrfJson = await csrfRes.json();
  const cookie = jarFrom(csrfRes);
  const csrfToken = csrfJson.data.csrfToken;
  if (!csrfToken) throw new Error('No CSRF token');

  const loginRes = await fetch(`${base}/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: cookie,
      'X-CSRF-Token': csrfToken,
    },
    body: JSON.stringify({
      username: process.env.SUPER_ADMIN_USERNAME || 'superadmin',
      password: process.env.SUPER_ADMIN_PASSWORD || 'ChangeMeNow!123',
    }),
  });
  const loginJson = await loginRes.json();
  if (!loginRes.ok || !loginJson.success) {
    throw new Error(`Login failed: ${loginJson.message || loginRes.status}`);
  }

  const cookies = [cookie, ...jarFrom(loginRes)].filter(Boolean).join('; ');
  const meRes = await fetch(`${base}/auth/me`, { headers: { Cookie: cookies } });
  const meJson = await meRes.json();
  if (!meRes.ok || meJson.data?.role !== 'SUPER_ADMIN') {
    throw new Error('Auth/me failed');
  }

  console.log('Smoke test passed:', {
    health: healthJson.status,
    user: meJson.data.username,
    role: meJson.data.role,
  });
}

main().catch((err) => {
  console.error('Smoke test failed:', err.message);
  process.exit(1);
});
