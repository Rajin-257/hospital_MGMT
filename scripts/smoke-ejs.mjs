function parseCookies(setCookies = []) {
  const out = {};
  for (const raw of setCookies) {
    const first = String(raw).split(';')[0];
    const i = first.indexOf('=');
    if (i > 0) out[first.slice(0, i)] = first.slice(i + 1);
  }
  return out;
}

function cookieHeader(map) {
  return Object.entries(map)
    .map(([k, v]) => `${k}=${v}`)
    .join('; ');
}

async function loginAs(username, password) {
  const cookies = {};
  const loginPage = await fetch('http://localhost:3000/login');
  Object.assign(cookies, parseCookies(loginPage.headers.getSetCookie?.() || []));
  const html = await loginPage.text();
  const csrf = html.match(/name="_csrf" value="([^"]+)"/)?.[1];
  const login = await fetch('http://localhost:3000/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Cookie: cookieHeader(cookies),
    },
    body: new URLSearchParams({ _csrf: csrf, username, password }),
    redirect: 'manual',
  });
  Object.assign(cookies, parseCookies(login.headers.getSetCookie?.() || []));
  return cookies;
}

async function main() {
  const home = await fetch('http://localhost:3000/');
  console.log('home', home.status, (await home.text()).includes('Find Report') ? 'OK' : 'FAIL');

  const hospital = await loginAs('hospital1', 'Hospital@123');
  const app = await fetch('http://localhost:3000/app', { headers: { Cookie: cookieHeader(hospital) } });
  console.log('hospital app', app.status, (await app.text()).includes('Dashboard') ? 'OK' : 'FAIL');
  const workers = await fetch('http://localhost:3000/app/workers', {
    headers: { Cookie: cookieHeader(hospital) },
  });
  console.log('workers', workers.status, (await workers.text()).includes('Workers') ? 'OK' : 'FAIL');

  const admin = await loginAs('superadmin', 'ChangeMeNow!123');
  const hospitals = await fetch('http://localhost:3000/app/hospitals', {
    headers: { Cookie: cookieHeader(admin) },
  });
  console.log('admin hospitals', hospitals.status, (await hospitals.text()).includes('Medical Centers') ? 'OK' : 'FAIL');

  const agency = await loginAs('agency1', 'Agency@123');
  const agencyReports = await fetch('http://localhost:3000/app/agency-reports', {
    headers: { Cookie: cookieHeader(agency) },
  });
  console.log(
    'agency reports',
    agencyReports.status,
    (await agencyReports.text()).includes('Reports') ? 'OK' : 'FAIL'
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
