export const MOVIE_LIMITS = Object.freeze({
    title: 200,
    director: 150,
    genre: 100,
    description: 3000,
    poster_url: 2048,
  })

  export const MIN_RELEASE_YEAR = 1888

  export function getMaxReleaseYear() {
    return new Date().getFullYear() + 5
  }

  // Validate local and external poster URLs
  export function isValidPosterUrl(value) {
    if (typeof value !== 'string') {
      return false
    }

    const trimmed = value.trim()

    if (trimmed === '') {
      return true
    }

    if (
      trimmed.length > MOVIE_LIMITS.poster_url ||
      /[\u0000-\u001F\u007F\\]/.test(trimmed)
    ) {
      return false
    }

    // Local poster assets
    if (trimmed.startsWith('/')) {
      return (
        /^\/posters\/[a-zA-Z0-9 _-]+\.(jpg|jpeg|png|webp|gif|svg)$/i.test(trimmed) ||
        /^\/uploads\/posters\/[a-zA-Z0-9_-]+\.(jpg|png|webp)$/i.test(trimmed)
      )
    }

    // External poster URLs
    if (!/^https?:\/\//i.test(trimmed)) {
      return false
    }

    try {
      const parsed = new URL(trimmed)

      return (
        (parsed.protocol === 'http:' ||
          parsed.protocol === 'https:') &&
        Boolean(parsed.hostname) &&
        !parsed.username &&
        !parsed.password
      )
    } catch {
      return false
    }
  }

  // Convert a stored genre string into individual tags
  export function parseGenres(value) {
    if (typeof value !== 'string') {
      return []
    }

    const seen = new Set()

    return value
      .split('/')
      .map((genre) => genre.trim())
      .filter((genre) => {
        const key = genre.toLowerCase()

        if (!genre || seen.has(key)) {
          return false
        }

        seen.add(key)
        return true
      })
  }

  // Convert selected genre tags into the database format
  export function serializeGenres(genres) {
    if (!Array.isArray(genres)) {
      return ''
    }

    return parseGenres(
      genres
        .filter((genre) => typeof genre === 'string')
        .join('/')
    ).join(' / ')
  }

  // Create initial form values for Add or Edit Movie
  export function createMovieForm(movie = null) {
    return {
      title: movie?.title ?? '',
      director: movie?.director ?? '',
      release_year: String(
        movie?.release_year ?? movie?.year ?? ''
      ),
      genres: parseGenres(movie?.genre),
      description: movie?.description ?? '',
      poster_url: movie?.poster_url ?? '',
    }
  }

  // Validate movie form values
  export function validateMovieForm(form) {
    const errors = {}

    const title = form.title.trim()
    const director = form.director.trim()
    const year = form.release_year.trim()
    const genre = serializeGenres(form.genres)
    const description = form.description.trim()
    const poster = form.poster_url.trim()

    // Movie title
    if (!title) {
      errors.title = 'Movie title is required.'
    } else if (title.length > MOVIE_LIMITS.title) {
      errors.title =
        'Movie title must be 200 characters or fewer.'
    }

    // Director
    if (director.length > MOVIE_LIMITS.director) {
      errors.director =
        'Director must be 150 characters or fewer.'
    }

    // Release year
    if (year) {
      const numericYear = Number(year)

      if (
        !/^\d{4}$/.test(year) ||
        !Number.isInteger(numericYear) ||
        numericYear < MIN_RELEASE_YEAR ||
        numericYear > getMaxReleaseYear()
      ) {
        errors.release_year =
          `Release year must be between ${MIN_RELEASE_YEAR} and ${getMaxReleaseYear()}.`
      }
    }

    // Genres
    if (genre.length > MOVIE_LIMITS.genre) {
      errors.genres =
        'Combined genres must be 100 characters or fewer.'
    }

    // Description
    if (description.length > MOVIE_LIMITS.description) {
      errors.description =
        'Description must be 3000 characters or fewer.'
    }

    // Poster URL
    if (!isValidPosterUrl(poster)) {
      errors.poster_url =
        'Enter a valid HTTP/HTTPS URL or local poster path.'
    }

    return errors
  }

  // Convert form values into a backend-compatible JSON payload
  export function buildMoviePayload(form) {
    const title = form.title.trim()
    const director = form.director.trim()
    const year = form.release_year.trim()
    const genre = serializeGenres(form.genres)
    const description = form.description.trim()
    const poster = form.poster_url.trim()

    return {
      title,
      director: director || null,
      release_year: year ? Number(year) : null,
      genre: genre || null,
      description: description || null,
      poster_url: poster || null,
    }
  }

  // Build a PATCH payload containing only changed fields
  export function buildMoviePatchPayload(form, originalMovie) {
    const currentPayload = buildMoviePayload(form)

    const originalPayload = buildMoviePayload(
      createMovieForm(originalMovie)
    )

    const changes = {}

    for (const key of Object.keys(currentPayload)) {
      if (currentPayload[key] !== originalPayload[key]) {
        changes[key] = currentPayload[key]
      }
    }

    return changes
  }

  // Check whether the form has been modified
  export function hasMovieFormChanges(form, originalMovie = null) {
    const changes = buildMoviePatchPayload(
      form,
      originalMovie
    )

    return Object.keys(changes).length > 0
  }
