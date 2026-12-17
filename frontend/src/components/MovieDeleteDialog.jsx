import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import './MovieDeleteDialog.css'

const PLACEHOLDER = '/posters/placeholder.svg'

function MovieDeleteDialog({ movie, onClose, onConfirm }) {
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState('')

  const dialogRef = useRef(null)
  const cancelRef = useRef(null)
  const deleteLockRef = useRef(false)

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    const previousFocus = document.activeElement

    document.body.style.overflow = 'hidden'
    cancelRef.current?.focus()

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault()

        if (!deleteLockRef.current) {
          onClose()
        }

        return
      }

      if (event.key !== 'Tab') return

      const buttons = Array.from(
        dialogRef.current?.querySelectorAll(
          'button:not([disabled])'
        ) ?? []
      )

      if (!buttons.length) {
        event.preventDefault()
        return
      }

      const first = buttons[0]
      const last = buttons[buttons.length - 1]

      if (!dialogRef.current?.contains(document.activeElement)) {
        event.preventDefault()
        first.focus()
      } else if (
        event.shiftKey &&
        document.activeElement === first
      ) {
        event.preventDefault()
        last.focus()
      } else if (
        !event.shiftKey &&
        document.activeElement === last
      ) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)

      if (previousFocus?.isConnected) {
        previousFocus.focus()
      }
    }
  }, [onClose])

  function requestClose() {
    if (!deleteLockRef.current) {
      onClose()
    }
  }

  async function handleDelete() {
    if (deleteLockRef.current) return

    deleteLockRef.current = true
    setIsDeleting(true)
    setError('')

    try {
      await onConfirm(movie)
    } catch (err) {
      setError(err?.message || 'Unable to delete this movie.')
    } finally {
      deleteLockRef.current = false
      setIsDeleting(false)
    }
  }

  return createPortal(
    <div className="movie-delete">
      <div
        className="movie-delete__backdrop"
        onClick={requestClose}
        aria-hidden="true"
      />

      <section
        ref={dialogRef}
        className="movie-delete__dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="movie-delete-title"
        aria-describedby="movie-delete-warning"
        aria-busy={isDeleting}
      >
        <header className="movie-delete__header">
          <small>MOVIEDEX / RESTRICTED OPERATION</small>

          <button
            type="button"
            aria-label="Close confirmation"
            disabled={isDeleting}
            onClick={requestClose}
          >
            ×
          </button>
        </header>

        <div className="movie-delete__hero">
          <div
            className="movie-delete__warning-icon"
            aria-hidden="true"
          >
            <svg
              width="38"
              height="38"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M10.3 3.9 2.2 18a2 2 0 0 0 1.7 3h16.2a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
              <path d="M12 9v4" />
              <path d="M12 17h.01" />
            </svg>
          </div>

          <h2 id="movie-delete-title">
            Erase from the Universe?
         </h2>

          <p>PERMANENT DATABASE DELETION</p>
        </div>

        <div className="movie-delete__movie">
          <img
            src={movie.poster || PLACEHOLDER}
            alt=""
            onError={event => {
              if (!event.currentTarget.src.endsWith(PLACEHOLDER)) {
                event.currentTarget.src = PLACEHOLDER
              }
            }}
          />

          <div>
            <small>MOVIEDEX #{movie.number}</small>
            <strong>{movie.title}</strong>

            <p>
              {movie.year || 'Unknown year'}
              {' · '}
              {movie.genre || 'Unclassified'}
            </p>
          </div>
        </div>

        <div
          id="movie-delete-warning"
          className="movie-delete__warning"
        >
          <p>
            This movie will be permanently removed from
            the global catalog, including associated
            reviews, watchlists and collections.
          </p>

          <strong>This action cannot b undone.</strong>
        </div>

        {error && (
          <p className="movie-delete__error" role="alert">
            {error}
          </p>
        )}

        <footer className="movie-delete__actions">
          <button
            ref={cancelRef}
            type="button"
            className="movie-delete__cancel"
            disabled={isDeleting}
            onClick={requestClose}
          >
            Cancel
          </button>

          <button
            type="button"
            className="movie-delete__confirm"
            disabled={isDeleting}
            onClick={handleDelete}
          >
            {isDeleting ? 'ERASING...' : 'ERASE MOVIE'}
          </button>
        </footer>
      </section>
    </div>,
    document.body
  )
}

export default MovieDeleteDialog
