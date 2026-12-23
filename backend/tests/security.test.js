const { describe, it, before } = require('node:test');
const assert = require('node:assert/strict');

const BASE_URL = process.env.API_URL || 'http://localhost:3000';

const USER_A = {
  email: process.env.TEST_USER_EMAIL || 'demo1@example.com',
  password: process.env.TEST_USER_PASSWORD || 'MovieDexDemo2026!',
};

const USER_B = {
  email: process.env.TEST_USER_B_EMAIL || 'demo2@example.com',
  password: process.env.TEST_USER_B_PASSWORD || 'MovieDexDemo2026!',
};

const ADMIN_CREDS = {
  email: process.env.TEST_ADMIN_EMAIL || 'admin1@example.com',
  password: process.env.TEST_ADMIN_PASSWORD || 'MovieDexDemo2026!',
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

  before(async () => {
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

 it('6. [Access Control] Blocks User A from editing another user review (403)', async () => {
  // Check movie 12 (Parasite) or movie 6 (Arrival) for a review authored by demo2
  const movieRes = await fetch(`${BASE_URL}/api/movies/12`, {
    headers: { Cookie: userBCookie },
  });

  let targetReviewId = null;
  if (movieRes.ok) {
    const movieData = await movieRes.json();
    const reviews = Array.isArray(movieData.reviews) ? movieData.reviews : [];
    const userBReview = reviews.find((r) => r.user_email === USER_B.email || r.username === 'demo2' || r.user_id === 4);
    if (userBReview?.id) {
      targetReviewId = userBReview.id;
    }
  }

  // Fallback IDs if movie detail doesn't include reviews
  const candidateIds = targetReviewId ? [targetReviewId] : [2, 4, 5, 6];
  let got403 = false;

  for (const id of candidateIds) {
    const res = await fetch(`${BASE_URL}/api/reviews/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: userACookie,
      },
      body: JSON.stringify({ rating: 1, comment: 'Tampered by User A' }),
    });
    if (res.status === 403) {
      got403 = true;
      break;
    }
  }

  assert.equal(got403, true, 'Expected 403 when User A attempts to edit User B\'s review');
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
});