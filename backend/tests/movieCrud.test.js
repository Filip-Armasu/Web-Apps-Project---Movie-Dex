const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const sqlite3 = require('sqlite3').verbose();
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');

const BACKEND_DIR = path.resolve(__dirname, '..');

require('dotenv').config({
  path: path.join(BACKEND_DIR, '.env')
});

const SOURCE_DB = path.resolve(
  BACKEND_DIR,
  process.env.DB_FILE || 'database.sqlite'
);

const TEST_PORT = 3001;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}`;

let testDir;
let testDbFile;
let serverProcess;

let adminCookie;
let userCookie;
let movieId;

// Execute a database query
function queryDatabase(db, sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

// Close a database connection
function closeDatabase(db) {
  return new Promise((resolve, reject) => {
    db.close(err => {
      if (err) reject(err);
      else resolve();
    });
  });
}

// Create an isolated database snapshot
async function createTestDatabase() {
  assert.ok(
    fs.existsSync(SOURCE_DB),
    'Source database does not exist.'
  );

  testDir = fs.mkdtempSync(
    path.join(os.tmpdir(), 'moviedex-test-')
  );

  testDbFile = path.join(
    testDir,
    'database.sqlite'
  );

  const sourceDb = new sqlite3.Database(
    SOURCE_DB,
    sqlite3.OPEN_READONLY
  );

  try {
    await queryDatabase(
      sourceDb,
      'VACUUM INTO ?',
      [testDbFile]
    );
  } finally {
    await closeDatabase(sourceDb);
  }

  assert.ok(fs.existsSync(testDbFile));

  console.log('Isolated test database created.');
}

// Send an HTTP request to the test server
async function request(
  method,
  endpoint,
  body,
  cookie
) {
  const headers = {};

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (cookie) {
    headers.Cookie = cookie;
  }

  const response = await fetch(
    `${BASE_URL}${endpoint}`,
    {
      method,
      headers,
      body: body === undefined
        ? undefined
        : JSON.stringify(body),
      signal: AbortSignal.timeout(10000)
    }
  );

  const text = await response.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    throw new Error(
      `Expected JSON from ${method} ${endpoint} (status ${response.status}), got: ${text.slice(0, 120)}`
    );
  }
  return {
    status: response.status,
    data,
    headers: response.headers
  };
}

// Authenticate a test account
async function login(email, password, expectedRole) {
  const result = await request(
    'POST',
    '/api/login',
    { email, password }
  );

  assert.equal(result.status, 200);
  assert.equal(result.data.user.role, expectedRole);

  const setCookie = result.headers.get('set-cookie');

  assert.ok(setCookie, 'Authentication cookie missing.');

  return setCookie.split(';')[0];
}

// Start an isolated test server
async function startTestServer() {
    // Ensure the test port is not already occupied
    const net = require('node:net');

    await new Promise((resolve, reject) => {
      const probe = net.createServer();

      probe.once('error', reject);

      probe.listen(TEST_PORT, () => {
        probe.close(err => {
          if (err) reject(err);
          else resolve();
        });
      });
    });

    serverProcess = spawn(
      process.execPath,
      [path.join(BACKEND_DIR, 'server.js')],
      {
        cwd: testDir,
        env: {
          ...process.env,
          PORT: String(TEST_PORT),
          DB_FILE: testDbFile,
          NODE_ENV: 'test',
          JWT_SECRET: require('node:crypto')
            .randomBytes(32)
            .toString('hex')
        },
        stdio: ['ignore', 'pipe', 'pipe']
      }
    );

    await new Promise((resolve, reject) => {
      let output = '';

      const timeout = setTimeout(() => {
        reject(new Error('Test server startup timed out.'));
      }, 15000);

      function fail(error) {
        clearTimeout(timeout);
        reject(error);
      }

      serverProcess.once('error', fail);

      serverProcess.once('exit', code => {
        fail(new Error(`Test server exited: ${code}`));
      });

      serverProcess.stdout.on('data', chunk => {
        output += chunk.toString();

        if (
          output.includes(
            `Server is running on http://localhost:${TEST_PORT}`
          ) &&
          output.includes(
            'Movie deletion trigger is ready.'
          )
        ) {
          clearTimeout(timeout);
          resolve();
        }
      });

      serverProcess.stderr.on('data', chunk => {
        console.error(chunk.toString());
      });
    });

    const response = await fetch(`${BASE_URL}/api/watchlist`, { signal: AbortSignal.timeout(10000) });

    assert.equal(response.status, 401);

    console.log('Isolated test server is ready.');
  }

  // Stop the test server
  async function stopTestServer() {
    if (
      !serverProcess ||
      !serverProcess.pid ||
      serverProcess.exitCode !== null ||
      serverProcess.signalCode !== null
    ) {
      return;
    }

    await new Promise(resolve => {
      const timeout = setTimeout(() => {
        serverProcess.kill('SIGKILL');
      }, 3000);

      serverProcess.once('exit', () => {
        clearTimeout(timeout);
        resolve();
      });

      serverProcess.kill('SIGTERM');
    });
  }

  // Prepare the isolated test environment
  before(async () => {
    await createTestDatabase();
    await startTestServer();

    adminCookie = await login(
      process.env.TEST_ADMIN_EMAIL || 'admin1@example.com',
      process.env.TEST_ADMIN_PASSWORD || 'MovieDexDemo2026!',
      'admin'
    );

    userCookie = await login(
      process.env.TEST_USER_EMAIL || 'demo1@example.com',
      process.env.TEST_USER_PASSWORD || 'MovieDexDemo2026!',
      'user'
    );

    console.log('Test accounts authenticated.');
  });

  // Clean up after all tests
  after(async () => {
    await stopTestServer();

    if (testDir) {
      fs.rmSync(testDir, {
        recursive: true,
        force: true
      });
    }

    console.log('Test environment cleaned up.');
  });

  // ============================================
// GROUP A: Authentication and Authorization
// ============================================

const validMoviePayload = {
    title: 'MovieDex Automated Test Movie',
    director: 'Test Director',
    release_year: 2020,
    genre: 'Drama',
    description: 'Temporary movie for automated testing.',
    poster_url: '/posters/placeholder.svg'
  };

  // A1. Unauthenticated users cannot create movies
  test('A1: Unauthenticated movie creation returns 401', async () => {
    const result = await request(
      'POST',
      '/api/movies',
      validMoviePayload
    );

    assert.equal(result.status, 401);
  });

  // A2. Unauthenticated users cannot update movies
  test('A2: Unauthenticated movie update returns 401', async () => {
    const result = await request(
      'PATCH',
      '/api/movies/1',
      { title: 'Unauthorized Update' }
    );

    assert.equal(result.status, 401);
  });

  // A3. Unauthenticated users cannot delete movies
  test('A3: Unauthenticated movie deletion returns 401', async () => {
    const result = await request(
      'DELETE',
      '/api/movies/1'
    );

    assert.equal(result.status, 401);
  });

  // A4. Regular users cannot create movies
  test('A4: Regular user movie creation returns 403', async () => {
    const result = await request(
      'POST',
      '/api/movies',
      validMoviePayload,
      userCookie
    );

    assert.equal(result.status, 403);
  });

  // A5. Regular users cannot update movies
  test('A5: Regular user movie update returns 403', async () => {
    const result = await request(
      'PATCH',
      '/api/movies/1',
      { title: 'Forbidden Update' },
      userCookie
    );

    assert.equal(result.status, 403);
  });

  // A6. Regular users cannot delete movies
  test('A6: Regular user movie deletion returns 403', async () => {
    const result = await request(
      'DELETE',
      '/api/movies/1',
      undefined,
      userCookie
    );

    assert.equal(result.status, 403);
  });

  // ============================================
// GROUP B: Input Validation
// ============================================

// B1. Reject an empty movie title
test('B1: Empty movie title returns 400', async () => {
    const result = await request(
      'POST',
      '/api/movies',
      {
        ...validMoviePayload,
        title: '   '
      },
      adminCookie
    );

    assert.equal(result.status, 400);
  });

  // B2. Reject a non-string movie title
  test('B2: Object movie title returns 400', async () => {
    const result = await request(
      'POST',
      '/api/movies',
      {
        ...validMoviePayload,
        title: { name: 'Invalid Title' }
      },
      adminCookie
    );

    assert.equal(result.status, 400);
  });

  // B3. Reject an excessively long title
  test('B3: Movie title exceeding 200 characters returns 400', async () => {
    const result = await request(
      'POST',
      '/api/movies',
      {
        ...validMoviePayload,
        title: 'A'.repeat(201)
      },
      adminCookie
    );

    assert.equal(result.status, 400);
  });

  // B4. Reject an invalid release year
  test('B4: Invalid release year returns 400', async () => {
    const result = await request(
      'POST',
      '/api/movies',
      {
        ...validMoviePayload,
        release_year: 1800
      },
      adminCookie
    );

    assert.equal(result.status, 400);
  });

  // B5. Reject a string release year
  test('B5: String release year returns 400', async () => {
    const result = await request(
      'POST',
      '/api/movies',
      {
        ...validMoviePayload,
        release_year: '2020'
      },
      adminCookie
    );

    assert.equal(result.status, 400);
  });

  // B6. Reject unauthorized input fields
  test('B6: Unsupported movie field returns 400', async () => {
    const result = await request(
      'POST',
      '/api/movies',
      {
        ...validMoviePayload,
        user_id: 999
      },
      adminCookie
    );

    assert.equal(result.status, 400);
  });

  // B7. Reject unsafe poster URLs
  test('B7: Unsafe poster URL returns 400', async () => {
    const result = await request(
      'POST',
      '/api/movies',
      {
        ...validMoviePayload,
        poster_url: 'javascript:alert(1)'
      },
      adminCookie
    );

    assert.equal(result.status, 400);
  });

  // B8. Reject an invalid movie ID
  test('B8: Invalid movie ID returns 400', async () => {
    const result = await request(
      'PATCH',
      '/api/movies/-1',
      { title: 'Invalid Movie' },
      adminCookie
    );

    assert.equal(result.status, 400);
  });

  // B9. Reject an empty update request
  test('B9: Empty PATCH request returns 400', async () => {
    const result = await request(
      'PATCH',
      '/api/movies/1',
      {},
      adminCookie
    );

    assert.equal(result.status, 400);
  });
  // ============================================
// GROUP C: Administrator Movie CRUD
// ============================================

const updatedMovieTitle = 'MovieDex Updated Test Movie';
const updatedMovieGenre = 'Science Fiction';
const updatedPosterUrl = '/posters/interstellar.JPG';

// C1. Administrator creates a movie
test('C1: Admin can create a movie', async () => {
  const result = await request(
    'POST',
    '/api/movies',
    validMoviePayload,
    adminCookie
  );

  assert.equal(result.status, 201);
  assert.ok(result.data.movie);
  assert.ok(Number.isSafeInteger(result.data.movie.id));

  movieId = result.data.movie.id;

  assert.ok(movieId > 0);

  for (const [field, value] of Object.entries(validMoviePayload)) {
    assert.equal(result.data.movie[field], value);
  }
});

// C2. Created movie is visible in the catalog
test('C2: Created movie is available in the catalog', async () => {
  assert.ok(movieId);

  const result = await request(
    'GET',
    '/api/movies',
    undefined,
    userCookie
  );

  assert.equal(result.status, 200);
  assert.ok(Array.isArray(result.data.movies));

  const movie = result.data.movies.find(
    item => item.id === movieId
  );

  assert.ok(movie, 'Created movie not found in catalog.');
  assert.equal(movie.title, validMoviePayload.title);
});

// C3. Administrator updates movie information
test('C3: Admin can update movie title and genre', async () => {
  assert.ok(movieId);

  const result = await request(
    'PATCH',
    `/api/movies/${movieId}`,
    {
      title: updatedMovieTitle,
      genre: updatedMovieGenre
    },
    adminCookie
  );

  assert.equal(result.status, 200);
  assert.equal(result.data.movie.id, movieId);
  assert.equal(result.data.movie.title, updatedMovieTitle);
  assert.equal(result.data.movie.genre, updatedMovieGenre);
});

// C4. Administrator updates the poster URL
test('C4: Admin can update movie poster URL', async () => {
  assert.ok(movieId);

  const result = await request(
    'PATCH',
    `/api/movies/${movieId}`,
    {
      poster_url: updatedPosterUrl
    },
    adminCookie
  );

  assert.equal(result.status, 200);
  assert.equal(
    result.data.movie.poster_url,
    updatedPosterUrl
  );
});

// C5. Partial updates preserve unchanged fields
test('C5: Partial updates preserve unchanged fields', async () => {
  assert.ok(movieId);

  const result = await request(
    'GET',
    '/api/movies',
    undefined,
    adminCookie
  );

  assert.equal(result.status, 200);

  const movie = result.data.movies.find(
    item => item.id === movieId
  );

  assert.ok(movie);

  assert.equal(movie.title, updatedMovieTitle);
  assert.equal(movie.genre, updatedMovieGenre);
  assert.equal(movie.poster_url, updatedPosterUrl);

  assert.equal(
    movie.director,
    validMoviePayload.director
  );

  assert.equal(
    movie.release_year,
    validMoviePayload.release_year
  );

  assert.equal(
    movie.description,
    validMoviePayload.description
  );
});

// C6. Updating a nonexistent movie returns 404
test('C6: Updating nonexistent movie returns 404', async () => {
  const result = await request(
    'PATCH',
    '/api/movies/9007199254740991',
    {
      title: 'Nonexistent Movie'
    },
    adminCookie
  );

  assert.equal(result.status, 404);
});

// C7. Administrator deletes the temporary movie
test('C7: Admin can delete a movie', async () => {
  assert.ok(movieId);

  const result = await request(
    'DELETE',
    `/api/movies/${movieId}`,
    undefined,
    adminCookie
  );

  assert.equal(result.status, 200);

  const catalog = await request(
    'GET',
    '/api/movies',
    undefined,
    adminCookie
  );

  assert.equal(catalog.status, 200);

  assert.ok(
    !catalog.data.movies.some(
      movie => movie.id === movieId
    ),
    'Deleted movie still exists in catalog.'
  );
});

// C8. Deleting the same movie again returns 404
test('C8: Deleting an already deleted movie returns 404', async () => {
  assert.ok(movieId);

  const result = await request(
    'DELETE',
    `/api/movies/${movieId}`,
    undefined,
    adminCookie
  );

  assert.equal(result.status, 404);
});

// ============================================
// GROUP D: Database Integrity
// ============================================

let dependencyMovieId;
let originalDatabaseState;

// Read directly from the isolated test database
async function readTestDatabase(sql, params = []) {
  const db = new sqlite3.Database(
    testDbFile,
    sqlite3.OPEN_READONLY
  );

  try {
    return await queryDatabase(db, sql, params);
  } finally {
    await closeDatabase(db);
  }
}

// Capture existing database records
async function captureDatabaseState() {
  return {
    movies: await readTestDatabase(
      'SELECT * FROM movies ORDER BY id'
    ),
    reviews: await readTestDatabase(
      'SELECT * FROM reviews ORDER BY id'
    ),
    userMovies: await readTestDatabase(
      'SELECT * FROM user_movies ORDER BY id'
    ),
    users: await readTestDatabase(
      'SELECT id, username, email, role, avatar FROM users ORDER BY id'
    )
  };
}

// D1. Create a movie and add it to personal lists
test('D1: Temporary movie can be added to personal lists', async () => {
  originalDatabaseState = await captureDatabaseState();

  const created = await request(
    'POST',
    '/api/movies',
    {
      ...validMoviePayload,
      title: 'MovieDex Dependency Test Movie'
    },
    adminCookie
  );

  assert.equal(created.status, 201);

  dependencyMovieId = created.data.movie.id;

  assert.ok(Number.isSafeInteger(dependencyMovieId));
  assert.ok(dependencyMovieId > 0);

  const userEntry = await request(
    'POST',
    '/api/watchlist',
    {
      movie_id: dependencyMovieId,
      status: 'watchlist'
    },
    userCookie
  );

  assert.equal(userEntry.status, 201);
  assert.equal(userEntry.data.item.status, 'watchlist');

  const adminEntry = await request(
    'POST',
    '/api/watchlist',
    {
      movie_id: dependencyMovieId,
      status: 'watchlist'
    },
    adminCookie
  );

  assert.equal(adminEntry.status, 201);
  assert.equal(adminEntry.data.item.status, 'watchlist');

  const rows = await readTestDatabase(
    'SELECT * FROM user_movies WHERE movie_id = ?',
    [dependencyMovieId]
  );

  assert.equal(rows.length, 2);
});

// D2. Move the user's movie to Collection
test('D2: Watchlist movie can be marked as watched', async () => {
  assert.ok(dependencyMovieId);

  const result = await request(
    'PATCH',
    `/api/watchlist/${dependencyMovieId}`,
    { status: 'watched' },
    userCookie
  );

  assert.equal(result.status, 200);
  assert.equal(result.data.item.status, 'watched');

  const rows = await readTestDatabase(
    `SELECT status FROM user_movies
     WHERE movie_id = ?
     ORDER BY status`,
    [dependencyMovieId]
  );

  assert.deepEqual(
    rows.map(row => row.status),
    ['watched', 'watchlist']
  );
});

// D3. Create and read a public review
test('D3: Watched movie can receive a public review', async () => {
  assert.ok(dependencyMovieId);

  const result = await request(
    'POST',
    `/api/movies/${dependencyMovieId}/reviews`,
    {
      rating: 5,
      comment: 'Temporary automated test review.'
    },
    userCookie
  );

  assert.equal(result.status, 201);
  assert.equal(result.data.review.rating, 5);
  assert.equal(
    result.data.review.movie_id,
    dependencyMovieId
  );

  const publicReviews = await request(
    'GET',
    `/api/movies/${dependencyMovieId}/reviews`,
    undefined,
    adminCookie
  );

  assert.equal(publicReviews.status, 200);
  assert.equal(publicReviews.data.reviews.length, 1);

  assert.equal(
    publicReviews.data.reviews[0].comment,
    'Temporary automated test review.'
  );

  const rows = await readTestDatabase(
    'SELECT * FROM reviews WHERE movie_id = ?',
    [dependencyMovieId]
  );

  assert.equal(rows.length, 1);
});

// D4. Delete the movie and its dependent reviews
test('D4: Movie deletion removes dependent reviews', async () => {
  assert.ok(dependencyMovieId);

  const result = await request(
    'DELETE',
    `/api/movies/${dependencyMovieId}`,
    undefined,
    adminCookie
  );

  assert.equal(result.status, 200);

  const movies = await readTestDatabase(
    'SELECT * FROM movies WHERE id = ?',
    [dependencyMovieId]
  );

  const reviews = await readTestDatabase(
    'SELECT * FROM reviews WHERE movie_id = ?',
    [dependencyMovieId]
  );

  assert.equal(movies.length, 0);
  assert.equal(reviews.length, 0);

  const reviewResponse = await request(
    'GET',
    `/api/movies/${dependencyMovieId}/reviews`,
    undefined,
    userCookie
  );

  assert.equal(reviewResponse.status, 404);
});

// D5. Delete dependent personal movie entries
test('D5: Movie deletion removes all dependent personal entries', async () => {
  assert.ok(dependencyMovieId);

  const rows = await readTestDatabase(
    'SELECT * FROM user_movies WHERE movie_id = ?',
    [dependencyMovieId]
  );

  assert.equal(rows.length, 0);

  for (const cookie of [userCookie, adminCookie]) {
    const result = await request(
      'GET',
      '/api/watchlist',
      undefined,
      cookie
    );

    assert.equal(result.status, 200);
    assert.ok(Array.isArray(result.data.items));

    assert.ok(
      !result.data.items.some(
        item => item.id === dependencyMovieId
      )
    );
  }
});

// D6. Verify unrelated records remain unchanged
test('D6: Existing database records remain unchanged', async () => {
  assert.ok(originalDatabaseState);

  const currentDatabaseState =
    await captureDatabaseState();

  assert.deepEqual(
    currentDatabaseState,
    originalDatabaseState
  );
});

// D7. Verify database integrity
test('D7: Database integrity and foreign key checks pass', async () => {
  const integrity = await readTestDatabase(
    'PRAGMA integrity_check'
  );

  assert.deepEqual(
    integrity,
    [{ integrity_check: 'ok' }]
  );

  const violations = await readTestDatabase(
    'PRAGMA foreign_key_check'
  );

  assert.equal(violations.length, 0);

  const triggers = await readTestDatabase(
    `SELECT name FROM sqlite_master
     WHERE type = 'trigger'
     AND name = ?`,
    ['trg_movies_delete_dependencies']
  );

  assert.equal(triggers.length, 1);
});
