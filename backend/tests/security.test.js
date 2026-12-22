const assert = require('node:assert/strict');

const BASE_URL = process.env.API_URL || 'http://localhost:3000';

const USER_CREDS = {
  email: process.env.TEST_USER_EMAIL || 'user@example.com',
  password: process.env.TEST_USER_PASSWORD || 'Password123!',
};

const ADMIN_CREDS = {
  email: process.env.TEST_ADMIN_EMAIL || 'admin@example.com',
  password: process.env.TEST_ADMIN_PASSWORD || 'Admin123!',
};

function extractCookieHeader(res) {
  const setCookie = res.headers.getSetCookie?.() || [];
  if (setCookie.length > 0) {
    return setCookie.map((cookie) => cookie.split(';')[0]).join('; ');
  }
  const singleHeader = res.headers.get('set-cookie');
  return singleHeader ? singleHeader.split(';')[0] : '';
}

async function login(creds) {
  const res = await fetch(`${BASE_URL}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(creds),
  });
  assert.equal(res.status, 200, `Login failed for ${creds.email}: got ${res.status}`);
  const cookie = extractCookieHeader(res);
  assert.ok(cookie, `Expected Set-Cookie header from login for ${creds.email}`);
  return cookie;
}

async function run() {
  console.log(`Testing Movie Watchlist security boundaries against ${BASE_URL}...\n`);

  // 1. Unauthenticated requests -> 401
  const unauthCreate = await fetch(`${BASE_URL}/api/movies`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Unauth Movie', release_year: 2025 }),
  });
  assert.equal(unauthCreate.status, 401, `Expected 401 for unauth POST /api/movies, got ${unauthCreate.status}`);
  console.log('✓ Unauthenticated POST /api/movies -> 401');

  const unauthUpload = await fetch(`${BASE_URL}/api/uploads/poster`, {
    method: 'POST',
  });
  assert.equal(unauthUpload.status, 401, `Expected 401 for unauth POST /api/uploads/poster, got ${unauthUpload.status}`);
  console.log('✓ Unauthenticated POST /api/uploads/poster -> 401');

  // 2. Non-admin user attempting admin-only movie management -> 403
  const userCookie = await login(USER_CREDS);

  const nonAdminCreate = await fetch(`${BASE_URL}/api/movies`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: userCookie,
    },
    body: JSON.stringify({ title: 'Non-Admin Movie', release_year: 2025 }),
  });
  assert.equal(nonAdminCreate.status, 403, `Expected 403 for non-admin POST /api/movies, got ${nonAdminCreate.status}`);
  console.log('✓ Regular user POST /api/movies -> 403');

  const nonAdminDelete = await fetch(`${BASE_URL}/api/movies/1`, {
    method: 'DELETE',
    headers: { Cookie: userCookie },
  });
  assert.equal(nonAdminDelete.status, 403, `Expected 403 for non-admin DELETE /api/movies/1, got ${nonAdminDelete.status}`);
  console.log('✓ Regular user DELETE /api/movies/1 -> 403');

  // 3. Invalid poster upload & unsafe poster URL -> 400
  const adminCookie = await login(ADMIN_CREDS);

  const formData = new FormData();
  const fakePng = new Blob(['not an actual png image'], { type: 'image/png' });
  formData.append('poster', fakePng, 'fake-poster.png');

  const invalidUpload = await fetch(`${BASE_URL}/api/uploads/poster`, {
    method: 'POST',
    headers: { Cookie: adminCookie },
    body: formData,
  });
  assert.equal(invalidUpload.status, 400, `Expected 400 for disguised poster upload, got ${invalidUpload.status}`);
  console.log('✓ Invalid/disguised poster upload -> 400');

  const badUrl = await fetch(`${BASE_URL}/api/movies`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: adminCookie,
    },
    body: JSON.stringify({
      title: 'Bad URL Movie',
      release_year: 2025,
      poster_url: 'javascript:alert(1)',
    }),
  });
  assert.equal(badUrl.status, 400, `Expected 400 for unsafe poster_url, got ${badUrl.status}`);
  console.log('✓ Unsafe poster_url -> 400');

  console.log('\nAll security checks passed!');
}

run().catch((err) => {
  console.error('\n✗ Security test failed:', err);
  process.exit(1);
});