import { useState } from 'react'
import {
  MOVIE_LIMITS,
  serializeGenres,
} from '../utils/movieValidation'

import './GenreSelector.css'

const DEFAULT_GENRES = [
  'Action',
  'Adventure',
  'Animation',
  'Comedy',
  'Crime',
  'Documentary',
  'Drama',
  'Fantasy',
  'Horror',
  'Mystery',
  'Romance',
  'Sci-Fi',
  'Thriller',
  'Family',
  'History',
  'Music',
  'War',
  'Western',
]

function GenreSelector({
  genres = [],
  onChange,
  disabled = false,
}) {
  const [customGenre, setCustomGenre] = useState('')
  const [customGenres, setCustomGenres] = useState([])
  const [error, setError] = useState('')

  const options = Array.from(
    new Map(
      [...DEFAULT_GENRES, ...customGenres, ...genres]
        .map((genre) => [genre.toLowerCase(), genre])
    ).values()
  )

  function isSelected(genre) {
    return genres.some(
      (item) => item.toLowerCase() === genre.toLowerCase()
    )
  }

  function applyGenres(next) {
    if (serializeGenres(next).length > MOVIE_LIMITS.genre) {
      setError('Combined genres must be 100 characters or fewer.')
      return false
    }

    setError('')
    onChange(next)
    return true
  }

  function toggleGenre(genre) {
    if (disabled) return

    const next = isSelected(genre)
      ? genres.filter(
          (item) => item.toLowerCase() !== genre.toLowerCase()
        )
      : [...genres, genre]

    applyGenres(next)
  }

  function addCustomGenre() {
    if (disabled) return

    const value = customGenre.trim()

    if (!value) {
      setError('Enter a genre name.')
      return
    }

    if (value.includes('/') || /[\u0000-\u001F\u007F]/.test(value)) {
      setError('Genre names cannot contain slashes or control characters.')
      return
    }

    if (options.some(
      (genre) => genre.toLowerCase() === value.toLowerCase()
    )) {
      setError('This genre already exists. Select it above.')
      return
    }

    if (applyGenres([...genres, value])) {
      setCustomGenres((previous) => [...previous, value])
      setCustomGenre('')
    }
  }

  return (
    <div className="genre-selector">
      <div className="genre-selector__header">
        <span>Select movie genres</span>
        <small>{genres.length} SELECTED</small>
      </div>

      <div
        className="genre-selector__options"
        role="group"
        aria-label="Movie genres"
      >
        {options.map((genre) => (
          <button
            key={genre.toLowerCase()}
            type="button"
            className={
              'genre-selector__chip' +
              (isSelected(genre) ? ' is-selected' : '')
            }
            aria-pressed={isSelected(genre)}
            disabled={disabled}
            onClick={() => toggleGenre(genre)}
          >
            {isSelected(genre) && (
              <span aria-hidden="true">✓ </span>
            )}
            {genre}
          </button>
        ))}
      </div>

      <div className="genre-selector__custom">
        <label htmlFor="custom-movie-genre">
          Create Custom Genre
        </label>

        <div className="genre-selector__custom-row">
          <input
            id="custom-movie-genre"
            type="text"
            value={customGenre}
            maxLength={MOVIE_LIMITS.genre}
            placeholder="Enter a custom genre"
            disabled={disabled}
            onChange={(event) => {
              setCustomGenre(event.target.value)
              setError('')
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                event.preventDefault()
                addCustomGenre()
              }
            }}
          />

          <button
            type="button"
          disabled={disabled || !customGenre.trim()}
            onClick={addCustomGenre}
          >
            + Add
          </button>
        </div>
      </div>

      {error && (
        <p className="genre-selector__error" role="alert">
          {error}
        </p>
      )}

      <div className="genre-selector__summary">
        <small>SELECTED GENRES</small>

        <p>
          {serializeGenres(genres) || 'No genre selected'}
        </p>

        <small>
          {serializeGenres(genres).length} / {MOVIE_LIMITS.genre} characters
        </small>
      </div>
    </div>
  )
}

export default GenreSelector
