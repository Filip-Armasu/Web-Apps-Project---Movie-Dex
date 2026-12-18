import { apiRequest } from './apiClient'

// Convert backend movie data into frontend format
export function normalizeMovie(movie) {
  return {
    ...movie,

    id: movie.id,

    poster:
      movie.poster_url || '/posters/placeholder.svg',

    year: movie.release_year,

    number: String(movie.id).padStart(3, '0'),

    genre: movie.genre || '',

    description: movie.description || '',
  }
}

// Fetch movies with optional search and genre filters
export async function getMovies({
  search = '',
  genre = 'All',
  signal,
} = {}) {
  const params = new URLSearchParams()

  if (search.trim()) {
    params.set('search', search.trim())
  }

  if (genre !== 'All') {
    params.set('genre', genre)
  }

  const query = params.toString()

  const endpoint = query
    ? `/api/movies?${query}`
    : '/api/movies'

  const data = await apiRequest(endpoint, {
    signal,
  })

  return data.movies.map(normalizeMovie)
}

// Create a new movie (administrator only)
export async function createMovie(payload, signal) {
  const data = await apiRequest('/api/movies', {
    method: 'POST',
    body: JSON.stringify(payload),
    signal,
  })

  return normalizeMovie(data.movie)
}

// Update an existing movie (administrator only)
export async function updateMovie(movieId, payload, signal) {
  const data = await apiRequest(`/api/movies/${movieId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
    signal,
  })

  return normalizeMovie(data.movie)
}

// Delete an existing movie (administrator only)
export async function deleteMovie(movieId, signal) {
  return apiRequest(`/api/movies/${movieId}`, {
    method: 'DELETE',
    signal,
  })
}


// Upload a movie poster (administrator only)
export async function uploadPoster(file, signal) {
  const formData = new FormData()

  formData.append('poster', file)

  const data = await apiRequest('/api/uploads/poster', {
    method: 'POST',
    body: formData,
    signal,
  })

  if (
    typeof data?.posterUrl !== 'string' ||
    !/^\/uploads\/posters\/[a-zA-Z0-9_-]+\.(jpg|png|webp)$/i.test(
      data.posterUrl
    )
  ) {
    throw new Error('The server returned an invalid poster URL.')
  }

  return data.posterUrl
}
