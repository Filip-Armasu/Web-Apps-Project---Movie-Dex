const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');

const jwt = require('jsonwebtoken');

const {
  BASE_URL,
  start,
  stop,
  getTestJwtSecret
} = require('./securityEnvironment');

const USER_A = {
  email: 'demo1@example.com',
  password: 'MovieDexDemo2026!',
};

const USER_B = {
  email: 'demo2@example.com',
  password: 'MovieDexDemo2026!',
};

const ADMIN_CREDS = {
  email: 'admin1@example.com',
  password: 'MovieDexDemo2026!',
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

describe('Movie Watchlist security & access control', () => {
  let userACookie;
  let userBCookie;
  let adminCookie;

  after(async () => {
    await stop();
  });

  before(async () => {
    await start();
    userACookie = await login(USER_A);
    userBCookie = await login(USER_B);
    adminCookie = await login(ADMIN_CREDS);
  });

  // 1. Unauthenticated requests -> 401
  it('1. Rejects unauthenticated POST /api/movies with 401', async () => {
    const res = await fetch(`${BASE_URL}/api/movies`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Unauth Movie', release_year: 2025 }),
    });
    assert.equal(res.status, 401);
  });

  it('2. Rejects unauthenticated POST /api/uploads/poster with 401', async () => {
    const res = await fetch(`${BASE_URL}/api/uploads/poster`, {
      method: 'POST',
    });
    assert.equal(res.status, 401);
  });

  it('3. Rejects unauthenticated access to protected watchlist with 401', async () => {
    const res = await fetch(`${BASE_URL}/api/watchlist`);
    assert.equal(res.status, 401);
  });

  // 2. Access control checks -> 403 (3+ access control tests)
  it('4. [Access Control] Blocks regular user from creating a movie (403)', async () => {
    const res = await fetch(`${BASE_URL}/api/movies`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: userACookie,
      },
      body: JSON.stringify({ title: 'Non-Admin Movie', release_year: 2025 }),
    });
    assert.equal(res.status, 403);
  });

  it('5. [Access Control] Blocks regular user from deleting a movie (403)', async () => {
    const res = await fetch(`${BASE_URL}/api/movies/1`, {
      method: 'DELETE',
      headers: { Cookie: userACookie },
    });
    assert.equal(res.status, 403);
  });

  it('6. [Access Control] Blocks User A from editing User B review (403)', async () => {
    const me = await fetch(`${BASE_URL}/api/me`, {
      headers: { Cookie: userBCookie },
    });
    assert.equal(me.status, 200);

    const profile = await me.json();
    const userB = profile.user;
    assert.ok(userB?.id);

    const endpoint = `${BASE_URL}/api/movies/12/reviews`;

    const before = await fetch(endpoint, {
      headers: { Cookie: userBCookie },
    });
    assert.equal(before.status, 200);

    const data = await before.json();
    const review = data.reviews.find(
      r => Number(r.user_id) === Number(userB.id)
    );
    assert.ok(review, 'User B review must exist');

    const res = await fetch(`${BASE_URL}/api/reviews/${review.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: userACookie,
      },
      body: JSON.stringify({
        rating: 1,
        comment: 'Unauthorized modification',
      }),
    });
    assert.equal(res.status, 403);

    const after = await fetch(endpoint, {
      headers: { Cookie: userBCookie },
    });
    assert.equal(after.status, 200);

    const updated = await after.json();
    const unchanged = updated.reviews.find(r => r.id === review.id);

    assert.deepEqual(unchanged, review);
  });

  // 3. Upload & validation checks -> 400
  it('7. Rejects disguised/non-image poster upload with 400', async () => {
    const formData = new FormData();
    const fakePng = new Blob(['not an actual png image'], { type: 'image/png' });
    formData.append('poster', fakePng, 'fake-poster.png');

    const res = await fetch(`${BASE_URL}/api/uploads/poster`, {
      method: 'POST',
      headers: { Cookie: adminCookie },
      body: formData,
    });
    assert.equal(res.status, 400);
  });

  it('8. Rejects unsafe poster_url scheme with 400', async () => {
    const res = await fetch(`${BASE_URL}/api/movies`, {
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
    assert.equal(res.status, 400);
  });

  it('9. Rejects invalid movie release_year / missing title with 400', async () => {
    const res = await fetch(`${BASE_URL}/api/movies`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: adminCookie,
      },
      body: JSON.stringify({ title: '', release_year: 'not-a-year' }),
    });
    assert.equal(res.status, 400);
  });

  it('10. Rejects invalid login credentials with 401', async () => {
    const res = await fetch(`${BASE_URL}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: USER_A.email,
        password: 'WrongPassword999!',
      }),
    });
    assert.equal(res.status, 401);
  });

  // Additional registration security checks

  it('11. Rejects invalid registration data types (400)', async () => {
    const res = await fetch(`${BASE_URL}/api/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: { invalid: true },
        password: 123456
      })
    });

    assert.equal(res.status, 400);
  });

  it('12. Rejects passwords exceeding 72 bytes (400)', async () => {
    const res = await fetch(`${BASE_URL}/api/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'longpassword@example.com',
        password: 'a'.repeat(73)
      })
    });

    assert.equal(res.status, 400);
  });

  it('13. Rejects case-insensitive duplicate email (409)', async () => {
    const res = await fetch(`${BASE_URL}/api/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: ' DEMO1@EXAMPLE.COM ',
        password: 'TestPassword2026!'
      })
    });

    assert.equal(res.status, 409);
  });

  it('14. Registers a user with normalized email (201)', async () => {
    const res = await fetch(`${BASE_URL}/api/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: ' SecurityTest@Example.COM ',
        password: 'TestPassword2026!'
      })
    });

    assert.equal(res.status, 201);

    const data = await res.json();

    assert.equal(
      data.user.email,
      'securitytest@example.com'
    );

    assert.equal(data.user.username, 'securitytest');
    assert.ok(data.user.id);
    assert.equal('password' in data.user, false);
  });

  // Additional avatar upload security checks

  it('15. Rejects disguised avatar image (400)', async () => {
    const formData = new FormData();

    formData.append(
      'avatar',
      new Blob(['not a real image'], {
        type: 'image/png'
      }),
      'fake-avatar.png'
    );

    const res = await fetch(`${BASE_URL}/api/profile/avatar`, {
      method: 'POST',
      headers: { Cookie: userACookie },
      body: formData
    });

    assert.equal(res.status, 400);
  });

  it('16. Accepts a valid PNG avatar (200)', async () => {
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',
      'base64'
    );

    const formData = new FormData();

    formData.append(
      'avatar',
      new Blob([png], { type: 'image/png' }),
      'valid-avatar.png'
    );

    const res = await fetch(`${BASE_URL}/api/profile/avatar`, {
      method: 'POST',
      headers: { Cookie: userACookie },
      body: formData
    });

    assert.equal(res.status, 200);

    const data = await res.json();

    assert.ok(data.avatar.startsWith('/uploads/avatars/'));
    assert.ok(data.avatar.endsWith('.png'));
    assert.equal(data.user.avatar, data.avatar);

    const imageRes = await fetch(`${BASE_URL}${data.avatar}`);

    assert.equal(imageRes.status, 200);

    const savedImage = Buffer.from(
      await imageRes.arrayBuffer()
    );

    assert.deepEqual(savedImage, png);
  });

  // Additional JWT and login security checks

  it('17. Rejects tampered JWT token (401)', async () => {
    const token = userACookie.split('token=')[1];
    const parts = token.split('.');

    assert.equal(parts.length, 3);

    parts[2] =
      (parts[2][0] === 'A' ? 'B' : 'A') +
      parts[2].slice(1);

    const res = await fetch(`${BASE_URL}/api/me`, {
      headers: {
        Cookie: `token=${parts.join('.')}`
      }
    });

    assert.equal(res.status, 401);
  });

  it('18. Rejects expired JWT token (401)', async () => {
    const validToken = userACookie.split('token=')[1];

    const decoded = jwt.verify(
      validToken,
      getTestJwtSecret()
    );

    const expiredToken = jwt.sign(
      {
        id: decoded.id,
        email: decoded.email,
        username: decoded.username,
        role: decoded.role
      },
      getTestJwtSecret(),
      { expiresIn: -60 }
    );

    const res = await fetch(`${BASE_URL}/api/me`, {
      headers: {
        Cookie: `token=${expiredToken}`
      }
    });

    assert.equal(res.status, 401);
  });

  it('19. Clears authentication cookie on logout (200)', async () => {
    const res = await fetch(`${BASE_URL}/api/logout`, {
      method: 'POST',
      headers: { Cookie: userACookie }
    });

    assert.equal(res.status, 200);

    const cookie = res.headers.get('set-cookie');

    assert.ok(cookie);
    assert.match(cookie, /^token=;/i);
    assert.match(cookie, /HttpOnly/i);

    const expires = cookie.match(/Expires=([^;]+)/i);

    assert.ok(expires);
    assert.ok(Date.parse(expires[1]) < Date.now());

    const protectedRes = await fetch(`${BASE_URL}/api/me`);

    assert.equal(protectedRes.status, 401);
  });

  it('20. Blocks repeated failed login attempts (429)', async () => {
    // Test 10 already recorded one failed login.
    // Record nine more failures to reach the limit.

    for (let i = 0; i < 9; i++) {
      const res = await fetch(`${BASE_URL}/api/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email: USER_A.email,
          password: 'WrongPassword999!'
        })
      });

      assert.equal(res.status, 401);
      await res.text();
    }

    const blocked = await fetch(`${BASE_URL}/api/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(USER_A)
    });

    assert.equal(blocked.status, 429);
    assert.ok(blocked.headers.get('retry-after'));

    const data = await blocked.json();

    assert.match(data.error, /too many/i);
  });

});