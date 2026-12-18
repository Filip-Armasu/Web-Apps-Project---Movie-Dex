const express = require('express');
const router = express.Router();
const db = require('../database');
const { requireAuth } = require('./auth');
router.use(requireAuth);

function isValidPosterUrl(value) {
  if (typeof value !== 'string') return false;

  const trimmed = value.trim();

  if (trimmed === '') return true;

  // Reject excessively long URLs and unsafe characters
  if (
    trimmed.length > 2048 ||
    /[\u0000-\u001F\u007F\\]/.test(trimmed)
  ) {
    return false;
  }

  // Allow local movie poster assets
  if (trimmed.startsWith('/')) {
    return /^\/posters\/[a-zA-Z0-9 _-]+\.(jpg|jpeg|png|webp|gif|svg)$/i.test(trimmed);
  }

  // Allow external HTTP and HTTPS image URLs
  if (!/^https?:\/\//i.test(trimmed)) {
    return false;
  }

  try {
    const parsed = new URL(trimmed);

    return (
      (parsed.protocol === 'http:' ||
        parsed.protocol === 'https:') &&
      Boolean(parsed.hostname) &&
      !parsed.username &&
      !parsed.password
    );
  } catch {
    return false;
  }
}

// Movie field length limits
const MOVIE_LIMITS = {
  title: 200,
  director: 150,
  genre: 100,
  description: 3000,
};

// Validate and normalize movie input
function validateMovieInput(body, partial = false) {
  if (
    !body ||
    typeof body !== 'object' ||
    Array.isArray(body)
  ) {
    return {
      error: 'Request body must be an object.'
    };
  }

  const allowedFields = [
    'title',
    'director',
    'release_year',
    'genre',
    'description',
    'poster_url'
  ];

  const unknownFields = Object.keys(body).filter(
    key => !allowedFields.includes(key)
  );

  if (unknownFields.length > 0) {
    return {
      error: 'Request contains unsupported fields.'
    };
  }

  if (partial && Object.keys(body).length === 0) {
    return {
      error: 'At least one field must be provided.'
    };
  }

  const values = {};

  // Validate title
  if (!partial || body.title !== undefined) {
    if (
      typeof body.title !== 'string' ||
      body.title.trim() === ''
    ) {
      return {
        error: 'Title must be a non-empty string.'
      };
    }

    const title = body.title.trim();

    if (title.length > MOVIE_LIMITS.title) {
      return {
        error: 'Title must be 200 characters or fewer.'
      };
    }

    values.title = title;
  }

  // Validate optional text fields
  for (const field of [
    'director',
    'genre',
    'description'
  ]) {
    const value = body[field];

    if (value === undefined && partial) {
      continue;
    }

    if (value === undefined || value === null) {
      values[field] = null;
      continue;
    }

    if (typeof value !== 'string') {
      return {
        error: `${field} must be text or null.`
      };
    }

    const trimmed = value.trim();

    if (trimmed.length > MOVIE_LIMITS[field]) {
      return {
        error: `${field} must be ${MOVIE_LIMITS[field]} characters or fewer.`
      };
    }

    values[field] = trimmed || null;
  }

  // Validate release year
  const year = body.release_year;

  if (!partial || year !== undefined) {
    if (
      year === undefined ||
      year === null ||
      year === ''
    ) {
      values.release_year = null;
    } else {
      const maxYear = new Date().getFullYear() + 5;

      if (
        !Number.isInteger(year) ||
        year < 1888 ||
        year > maxYear
      ) {
        return {
          error: `Release year must be an integer between 1888 and ${maxYear}.`
        };
      }

      values.release_year = year;
    }
  }

  // Validate poster URL
  const poster = body.poster_url;

  if (!partial || poster !== undefined) {
    if (poster === undefined || poster === null) {
      values.poster_url = null;
    } else {
      if (!isValidPosterUrl(poster)) {
        return {
          error: 'Poster must be a valid HTTP/HTTPS URL or a local /posters/ image path.'
        };
      }

      values.poster_url = poster.trim() || null;
    }
  }

  return { values };
}

function isValidPosterUrl(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return false;

  // Local uploaded poster (matches UUID + image extension from /api/uploads/poster)
  if (/^\/uploads\/posters\/[a-zA-Z0-9_-]+\.(jpg|png|webp)$/i.test(trimmed)) {
    return true;
  }

  // External manual URL
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

// 1. CREATE: POST /api/movies
router.post('/', (req, res) => {
  // Authentication check
  if (!req.user?.id) {
    return res.status(401).json({
      error: 'Unauthorized.',
    });
  }

  // Administrator authorization check
  if (req.user.role !== 'admin') {
    return res.status(403).json({
      error: 'Forbidden. Only admins can add movies.',
    });
  }

  // Normalize camelCase posterUrl if sent by the client
  const normalizedBody = {
    ...req.body,
    poster_url:
      typeof req.body.poster_url === 'string'
        ? req.body.poster_url.trim()
        : typeof req.body.posterUrl === 'string'
          ? req.body.posterUrl.trim()
          : req.body.poster_url,
  };

  // Validate and normalize movie input
  const validation = validateMovieInput(normalizedBody);

  if (validation.error) {
    return res.status(400).json({
      error: validation.error,
    });
  }

  const {
    title,
    director,
    release_year,
    genre,
    description,
    poster_url,
  } = validation.values;

  // Explicit poster_url check (allows both uploaded /uploads/posters/... and http(s) URLs)
  if (poster_url && !isValidPosterUrl(poster_url)) {
    return res.status(400).json({
      error: 'poster_url must be a valid http(s) URL or an uploaded /uploads/posters/ path.',
    });
  }

  // Insert the movie into the global catalog
  const sql = `
    INSERT INTO movies (
      title,
      director,
      release_year,
      genre,
      description,
      poster_url,
      user_id
    )
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `;

  const params = [
    title,
    director,
    release_year,
    genre,
    description,
    poster_url || null,
    req.user.id,
  ];

  db.run(sql, params, function (err) {
    if (err) {
      console.error(err);
      return res.status(500).json({
        error: 'Internal server error',
      });
    }

    db.get(
      'SELECT * FROM movies WHERE id = ?',
      [this.lastID],
      (selectErr, movie) => {
        if (selectErr || !movie) {
          console.error(selectErr || 'Created movie not found.');
          return res.status(500).json({
            error: 'Internal server error',
          });
        }

        return res.status(201).json({
          movie,
        });
      }
    );
  });
});

// 2. READ: GET /api/movies (public catalog)
router.get('/', (req, res) => {
  const { search, genre } = req.query;

  // Validate query parameters
  if (search !== undefined && typeof search !== 'string') {
    return res.status(400).json({
      error: 'Search must be a text value.'
    });
  }

  if (genre !== undefined && typeof genre !== 'string') {
    return res.status(400).json({
      error: 'Genre must be a text value.'
    });
  }

  // Shared movie catalog
  let sql = 'SELECT * FROM movies WHERE 1 = 1';
  const params = [];

  // Search by movie title
  if (search && search.trim()) {
    sql += ' AND instr(LOWER(title), LOWER(?)) > 0';
    params.push(search.trim());
  }

  // Filter by genre
  if (
    genre &&
    genre.trim() &&
    genre.trim().toLowerCase() !== 'all'
  ) {
    sql += `
      AND instr(
        '/' || LOWER(REPLACE(genre, ' ', '')) || '/',
        '/' || LOWER(REPLACE(?, ' ', '')) || '/'
      ) > 0
    `;
    params.push(genre.trim());
  }

  // Keep the original movie order
  sql += ' ORDER BY id ASC';

  db.all(sql, params, (err, movies) => {
    if (err) {
      console.error(err.message);
      return res.status(500).json({
        error: 'Internal server error.'
      });
    }

    const formattedMovies = movies.map((movie) => ({
      ...movie,
      poster_url: movie.poster_url && movie.poster_url.trim() !== '' ? movie.poster_url.trim() : null
    }));

    return res.status(200).json({ movies: formattedMovies });
  });
});

// 3. UPDATE: PATCH /api/movies/:id
router.patch('/:id', (req, res) => {
  // Authentication check
  if (!req.user?.id) {
    return res.status(401).json({
      error: 'Unauthorized.',
    });
  }

  // Administrator authorization check
  if (req.user.role !== 'admin') {
    return res.status(403).json({
      error: 'Forbidden. Admin access required.',
    });
  }

  // Validate movie ID
  const movieId = Number(req.params.id);

  if (!Number.isSafeInteger(movieId) || movieId <= 0) {
    return res.status(400).json({
      error: 'Invalid movie ID.',
    });
  }

  // Normalize camelCase posterUrl only if provided
  const hasPosterField =
    Object.prototype.hasOwnProperty.call(req.body, 'poster_url') ||
    Object.prototype.hasOwnProperty.call(req.body, 'posterUrl');

  const rawPoster = Object.prototype.hasOwnProperty.call(req.body, 'poster_url')
    ? req.body.poster_url
    : req.body.posterUrl;

  const normalizedBody = { ...req.body };
  if (hasPosterField) {
    const trimmedPoster = typeof rawPoster === 'string' ? rawPoster.trim() : rawPoster;
    if (trimmedPoster && !isValidPosterUrl(trimmedPoster)) {
      return res.status(400).json({
        error: 'poster_url must be a valid http(s) URL or an uploaded /uploads/posters/ path.',
      });
    }
    normalizedBody.poster_url = trimmedPoster || null;
  }

  // Validate partial movie input
  const validation = validateMovieInput(normalizedBody, true);

  if (validation.error) {
    return res.status(400).json({
      error: validation.error,
    });
  }

  const values = validation.values;

  // Only update validated fields
  const fields = Object.keys(values);

  if (fields.length === 0) {
    return res.status(400).json({
      error: 'At least one field must be provided.',
    });
  }

  const assignments = fields.map((field) => `${field} = ?`).join(', ');
  const params = [...fields.map((field) => values[field]), movieId];

  const updateSql = `
    UPDATE movies
    SET ${assignments}
    WHERE id = ?
  `;

  db.run(updateSql, params, function (updateErr) {
    if (updateErr) {
      console.error(updateErr);
      return res.status(500).json({
        error: 'Internal server error',
      });
    }

    if (this.changes === 0) {
      return res.status(404).json({
        error: 'Movie not found.',
      });
    }

    // Return the updated movie
    db.get(
      'SELECT * FROM movies WHERE id = ?',
      [movieId],
      (selectErr, updatedMovie) => {
        if (selectErr) {
          console.error(selectErr);
          return res.status(500).json({
            error: 'Internal server error',
          });
        }

        if (!updatedMovie) {
          return res.status(404).json({
            error: 'Movie not found.',
          });
        }

        return res.status(200).json({
          movie: updatedMovie,
        });
      }
    );
  });
});

// 4. DELETE: DELETE /api/movies/:id
router.delete('/:id', (req, res) => {
  // Authentication check
  if (!req.user?.id) {
    return res.status(401).json({
      error: 'Unauthorized.'
    });
  }

  // Administrator authorization check
  if (req.user.role !== 'admin') {
    return res.status(403).json({
      error: 'Forbidden. Admin access required.'
    });
  }

  // Validate movie ID
  const movieId = Number(req.params.id);

  if (!Number.isSafeInteger(movieId) || movieId <= 0) {
    return res.status(400).json({
      error: 'Invalid movie ID.'
    });
  }

  // The database trigger automatically removes
  // related reviews and user movie entries.
  const sql = 'DELETE FROM movies WHERE id = ?';

  db.run(sql, [movieId], function (err) {
    if (err) {
      console.error('Movie deletion failed:', err);

      return res.status(500).json({
        error: 'Internal server error'
      });
    }

    if (this.changes === 0) {
      return res.status(404).json({
        error: 'Movie not found.'
      });
    }

    return res.status(200).json({
      message: 'Movie deleted successfully.'
    });
  });
});

// Create a review: POST /api/movies/:id/reviews
router.post('/:id/reviews', (req, res) => {
  if (!req.user?.id) {
    return res.status(401).json({ error: 'Unauthorized.' });
  }

  const movieId = Number(req.params.id);
  if (!Number.isInteger(movieId) || movieId <= 0) {
    return res.status(400).json({ error: 'Invalid movie ID.' });
  }
  const { rating: ratingNumber, comment: rawComment } =
  req.body || {};

  if (!Number.isInteger(ratingNumber) || ratingNumber < 1 || ratingNumber > 5) {
    return res.status(400).json({ error: 'Rating must be an integer between 1 and 5.' });
  }

  if (rawComment !== undefined && rawComment !== null && typeof rawComment !== 'string') {
    return res.status(400).json({ error: 'Comment must be a string.' });
  }

 // Validate the original comment length
if (
  typeof rawComment === 'string' &&
  rawComment.length > 1000
) {
  return res.status(400).json({
    error: 'Comment must be 1000 characters or fewer.'
  });
}

// Sanitize the comment
const cleanedComment =
  typeof rawComment === 'string'
    ? rawComment.trim().replace(/[<>]/g, '')
    : '';

const sanitizedComment =
  cleanedComment.length > 0 ? cleanedComment : null;

  // Verify the target movie exists
  db.get('SELECT id FROM movies WHERE id = ?', [movieId], (err, movie) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Internal server error' });
    }
    if (!movie) {
      return res.status(404).json({ error: 'Movie not found.' });
    }

    const watchedSql = `
      SELECT id FROM user_movies
      WHERE user_id = ? AND movie_id = ? AND status = 'watched'
    `;

    db.get(watchedSql, [req.user.id, movieId], (err, watchedEntry) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ error: 'Internal server error' });
      }
      if (!watchedEntry) {
        return res.status(403).json({
          error: 'You can only review movies you have marked as watched.'
        });
      }

      const insertSql = `
        INSERT INTO reviews (movie_id, user_id, rating, comment)
        VALUES (?, ?, ?, ?)
      `;

      db.run(insertSql, [movieId, req.user.id, ratingNumber, sanitizedComment], function (err) {
        if (err) {
          if (err.code === 'SQLITE_CONSTRAINT') {
            return res.status(409).json({ error: 'You have already reviewed this movie.' });
          }
          console.error(err);
          return res.status(500).json({ error: 'Internal server error' });
        }

        db.get('SELECT * FROM reviews WHERE id = ?', [this.lastID], (err, review) => {
          if (err) {
            console.error(err);
            return res.status(500).json({ error: 'Internal server error' });
          }
          return res.status(201).json({ review });
        });
      });
    });
  });
});

// Read reviews for a movie: GET /api/movies/:id/reviews
router.get('/:id/reviews', (req, res) => {
  if (!req.user?.id) {
    return res.status(401).json({ error: 'Unauthorized.' });
  }

  const movieId = Number(req.params.id);
  if (!Number.isInteger(movieId) || movieId <= 0) {
    return res.status(400).json({ error: 'Invalid movie ID.' });
  }

  db.get('SELECT id FROM movies WHERE id = ?', [movieId], (err, movie) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Internal server error' });
    }
    if (!movie) {
      return res.status(404).json({ error: 'Movie not found.' });
    }

    const sql = `
      SELECT reviews.*, users.username
      FROM reviews
      JOIN users ON reviews.user_id = users.id
      WHERE reviews.movie_id = ?
      ORDER BY reviews.id DESC
    `;

    db.all(sql, [movieId], (err, reviews) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ error: 'Internal server error' });
      }
      return res.status(200).json({ reviews });
    });
  });
});

module.exports = router;