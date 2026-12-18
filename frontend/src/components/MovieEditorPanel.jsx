import MovieStudioPreview from './MovieStudioPreview'
import PosterUpload from './PosterUpload'
import GenreSelector from './GenreSelector'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import {
  createMovieForm,
  validateMovieForm,
  hasMovieFormChanges,
  buildMoviePayload,
  buildMoviePatchPayload,
  MOVIE_LIMITS,
  MIN_RELEASE_YEAR,
  getMaxReleaseYear,
} from '../utils/movieValidation'

import { uploadPoster } from '../api/movieApi'
import './MovieEditorPanel.css'

function MovieEditorPanel({
  movie = null,
  onClose,
  onSubmit,
  isSaving = false,
  serverError = '',
}) {
  const isEdit = Boolean(movie)

  const [form, setForm] = useState(
    () => createMovieForm(movie)
  )

  const [posterFile, setPosterFile] = useState(null)
  const [localPreviewUrl, setLocalPreviewUrl] = useState('')

  const [errors, setErrors] = useState({})
  const [showDetails, setShowDetails] = useState(false)
  const [showDiscardConfirm, setShowDiscardConfirm] =
    useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitStage, setSubmitStage] = useState('')

  const panelRef = useRef(null)
  const titleInputRef = useRef(null)
  const discardRef = useRef(null)
  const submitLockRef = useRef(false)
  const uploadedPosterRef = useRef(null)

  const isBusy = isSaving || isSubmitting
  const isDirty =
    Boolean(posterFile) || hasMovieFormChanges(form, movie)

  // Manage temporary local poster preview
  useEffect(() => {
    if (!posterFile) {
      setLocalPreviewUrl('')
      return
    }

    const url = URL.createObjectURL(posterFile)
    setLocalPreviewUrl(url)

    return () => URL.revokeObjectURL(url)
  }, [posterFile])

  function handlePosterFileChange(file) {
    if (isBusy || submitLockRef.current) return

    uploadedPosterRef.current = null
    setPosterFile(file)

    setErrors((previous) => {
      const next = { ...previous }
      delete next.submit

      if (file) {
        delete next.poster_url
      }

      return next
    })
  }

  // Update form values
  function updateField(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }))

    setErrors((previous) => {
      const next = { ...previous }
      delete next[field]
      delete next.submit
      return next
    })
  }

  // Request panel closure
  function requestClose() {
    if (isBusy || submitLockRef.current) {
      return
    }

    if (isDirty) {
      setShowDiscardConfirm(true)
      return
    }

    onClose()
  }

  // Lock background scrolling
  useEffect(() => {
    const previousOverflow =
      document.body.style.overflow

    const previousFocus = document.activeElement

    document.body.style.overflow = 'hidden'
    titleInputRef.current?.focus()

    return () => {
      document.body.style.overflow = previousOverflow

      if (previousFocus?.isConnected) {
        previousFocus.focus()
      }
    }
  }, [])

  // Focus the discard confirmation
  useEffect(() => {
    if (showDiscardConfirm) {
      discardRef.current?.focus()
    }
  }, [showDiscardConfirm])

  // Keyboard navigation and Escape handling
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault()

        if (isBusy || submitLockRef.current) {
          return
        }

        if (showDiscardConfirm) {
          setShowDiscardConfirm(false)
          titleInputRef.current?.focus()
          return
        }

        if (isDirty) {
          setShowDiscardConfirm(true)
        } else {
          onClose()
        }

        return
      }

      if (event.key !== 'Tab') {
        return
      }

      const focusRoot = showDiscardConfirm
        ? discardRef.current
        : panelRef.current

      const focusable = Array.from(
        focusRoot?.querySelectorAll(
          'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex="0"]'
        ) ?? []
      ).filter(
        (element) => element.getClientRects().length > 0
      )

      if (focusable.length === 0) {
        event.preventDefault()
        return
      }

      const first = focusable[0]
      const last = focusable[focusable.length - 1]

      if (!focusable.includes(document.activeElement)) {
        event.preventDefault()

        if (event.shiftKey) {
          last.focus()
        } else {
          first.focus()
        }

        return
      }

      if (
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

    document.addEventListener(
      'keydown',
      handleKeyDown
    )

    return () => {
      document.removeEventListener(
        'keydown',
        handleKeyDown
      )
    }
  }, [
    isDirty,
    isBusy,
    showDiscardConfirm,
    onClose,
  ])

  // Validate and submit movie data
  async function handleSubmit(event) {
    event.preventDefault()

    if (
      isBusy ||
      submitLockRef.current ||
      showDiscardConfirm
    ) {
      return
    }

    // A selected file replaces the manually entered URL.
    const validationForm = posterFile
      ? { ...form, poster_url: '' }
      : form

    const validationErrors =
      validateMovieForm(validationForm)

    setErrors(validationErrors)

    if (Object.keys(validationErrors).length > 0) {
      if (
        validationErrors.director ||
        validationErrors.release_year ||
        validationErrors.description
      ) {
        setShowDetails(true)
      }

      if (validationErrors.title) {
        titleInputRef.current?.focus()
      }

      return
    }

    if (
      isEdit &&
      !posterFile &&
      !hasMovieFormChanges(form, movie)
    ) {
      return
    }

    submitLockRef.current = true
    setIsSubmitting(true)

    try {
      let finalForm = { ...form }

      if (posterFile) {
        let uploadedUrl

        // Reuse a successful upload if movie saving failed.
        if (uploadedPosterRef.current?.file === posterFile) {
          uploadedUrl = uploadedPosterRef.current.url
        } else {
          setSubmitStage('uploading')

          uploadedUrl = await uploadPoster(posterFile)

          uploadedPosterRef.current = {
            file: posterFile,
            url: uploadedUrl,
          }
        }

        finalForm = {
          ...form,
          poster_url: uploadedUrl,
        }
      }

      const payload = isEdit
        ? buildMoviePatchPayload(finalForm, movie)
        : buildMoviePayload(finalForm)

      if (
        isEdit &&
        Object.keys(payload).length === 0
      ) {
        return
      }

      setSubmitStage('saving')

      await onSubmit(payload)

    } catch (error) {
      const message = error?.status === 401
        ? 'Your session has expired. Please sign in again.'
        : error?.message || 'Unable to save movie.'

      setErrors((previous) => ({
        ...previous,
        submit: message,
      }))

    } finally {
      submitLockRef.current = false
      setIsSubmitting(false)
      setSubmitStage('')
    }
  }

  return createPortal(
    <div className="movie-editor">

      <div
        className="movie-editor__backdrop"
        onClick={requestClose}
        aria-hidden="true"
      />

      <section
        ref={panelRef}
        className="movie-editor__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="movie-editor-title"
      >

        {/* Studio header */}
        <header className="movie-editor__header">

          <div>
            <p className="movie-editor__eyebrow">
              MOVIEDEX / CREATION STUDIO
            </p>

            <h2 id="movie-editor-title">
              {isEdit
                ? 'Reforge a Movie'
                : 'Forge a Movie'}
            </h2>

            <p className="movie-editor__subtitle">
              {isEdit
                ? 'Refine an existing cinematic entry.'
                : 'Create a new entry in the cinematic universe.'}
            </p>
          </div>

          <button
            type="button"
            className="movie-editor__close"
            aria-label="Close movie editor"
            disabled={isBusy}
            onClick={requestClose}
          >
            ×
          </button>

        </header>

        <form
          className="movie-editor__form"
          onSubmit={handleSubmit}
          noValidate
        >

          <div className="movie-editor__body">

            {/* Left: live preview */}
            <section className="movie-editor__preview">

              <p className="movie-editor__section-label">
                01 / LIVE HOLOGRAPHIC PREVIEW
              </p>

              <MovieStudioPreview
                title={form.title}
                posterUrl={form.poster_url}
                localPreviewUrl={localPreviewUrl}
                genres={form.genres}
                number={movie?.number ?? 'NEW'}
              />

              <p className="movie-editor__hint">
                Card ID is automatically assigned.
              </p>

            </section>

            {/* Right: movie specifications */}
            <section className="movie-editor__fields">

              <p className="movie-editor__section-label">
                02 / CARD SPECIFICATIONS
              </p>

              {/* Movie title */}
              <div className="movie-editor__field">

                <label htmlFor="editor-movie-title">
                  Movie Title *
                </label>

                <input
                  ref={titleInputRef}
                  id="editor-movie-title"
                  type="text"
                  value={form.title}
                  maxLength={MOVIE_LIMITS.title}
                  placeholder="Enter movie title"
                  disabled={isBusy}
                  aria-required="true"
                  aria-invalid={Boolean(errors.title)}
                  onChange={(event) =>
                    updateField(
                      'title',
                      event.target.value
                    )
                  }
                />

                {errors.title && (
                  <p className="movie-editor__error">
                    {errors.title}
                  </p>
                )}

              </div>

              {/* Local poster selection */}
              <div className="movie-editor__field">
                <label>Movie Poster</label>

                <PosterUpload
                  file={posterFile}
                  onChange={handlePosterFileChange}
                  disabled={isBusy}
                  uploadStage={submitStage}
                />

                <div className="poster-upload__separator">
                  OR
                </div>
              </div>

              {/* Existing poster URL */}
              <div className="movie-editor__field">

                <label htmlFor="editor-movie-poster">
                  Poster URL
                </label>

                <input
                  id="editor-movie-poster"
                  type="text"
                  value={form.poster_url}
                  maxLength={MOVIE_LIMITS.poster_url}
                  placeholder="https://..."
                  disabled={isBusy || Boolean(posterFile)}
                  aria-invalid={Boolean(errors.poster_url)}
                  onChange={(event) =>
                    updateField(
                      'poster_url',
                      event.target.value
                    )
                  }
                />

                {errors.poster_url && (
                  <p className="movie-editor__error">
                    {errors.poster_url}
                  </p>
                )}

              </div>

              {/* Neon genre selector */}
              <div className="movie-editor__field">

                <span>Genres</span>

                <GenreSelector
                  genres={form.genres}
                  disabled={isBusy}
                  onChange={(genres) =>
                    updateField('genres', genres)
                  }
                />

                {errors.genres && (
                  <p className="movie-editor__error">
                    {errors.genres}
                  </p>
                )}

              </div>

              {/* Additional movie details */}
              <button
                type="button"
                className="movie-editor__details-toggle"
                aria-expanded={showDetails}
                aria-controls="editor-additional-details"
                disabled={isBusy}
                onClick={() =>
                  setShowDetails((previous) => !previous)
                }
              >

                <span>
                  Additional Movie Details
                  <small>Optional information</small>
                </span>

                <span aria-hidden="true">
                  {showDetails ? '−' : '+'}
                </span>

              </button>

              {showDetails && (
                <div
                  id="editor-additional-details"
                  className="movie-editor__details"
                >

                  {/* Director */}
                  <div className="movie-editor__field">

                    <label htmlFor="editor-movie-director">
                      Director
                    </label>

                    <input
                      id="editor-movie-director"
                      type="text"
                      value={form.director}
                      maxLength={MOVIE_LIMITS.director}
                      placeholder="Director name"
                      disabled={isBusy}
                      aria-invalid={Boolean(errors.director)}
                      onChange={(event) =>
                        updateField(
                          'director',
                          event.target.value
                        )
                      }
                    />

                    {errors.director && (
                      <p className="movie-editor__error">
                        {errors.director}
                      </p>
                    )}

                  </div>

                  {/* Release year */}
                  <div className="movie-editor__field">

                    <label htmlFor="editor-movie-year">
                      Release Year
                    </label>

                    <input
                      id="editor-movie-year"
                      type="text"
                      inputMode="numeric"
                      value={form.release_year}
                      maxLength={4}
                      placeholder="YYYY"
                      disabled={isBusy}
                      aria-invalid={Boolean(errors.release_year)}
                      onChange={(event) =>
                        updateField(
                          'release_year',
                          event.target.value
                        )
                      }
                    />

                    <p className="movie-editor__hint">
                      {MIN_RELEASE_YEAR} – {getMaxReleaseYear()}
                    </p>

                    {errors.release_year && (
                      <p className="movie-editor__error">
                        {errors.release_year}
                      </p>
                    )}

                  </div>

                  {/* Synopsis */}
                  <div className="movie-editor__field">

                    <label htmlFor="editor-movie-description">
                      Synopsis
                    </label>

                    <textarea
                      id="editor-movie-description"
                      value={form.description}
                      maxLength={MOVIE_LIMITS.description}
                      placeholder="Enter movie synopsis..."
                      rows={5}
                      disabled={isBusy}
                      aria-invalid={Boolean(errors.description)}
                      onChange={(event) =>
                        updateField(
                          'description',
                          event.target.value
                        )
                      }
                    />

                    <p className="movie-editor__hint">
                      {form.description.length} / {MOVIE_LIMITS.description}
                    </p>

                    {errors.description && (
                      <p className="movie-editor__error">
                        {errors.description}
                      </p>
                    )}

                  </div>

                </div>
              )}

            </section>

          </div>

          {/* Footer */}
          <footer className="movie-editor__footer">

            {(errors.submit || serverError) && (
              <p
                className="movie-editor__error"
                role="alert"
              >
                {errors.submit || serverError}
              </p>
            )}

            <div className="movie-editor__actions">

              <button
                type="button"
                className="movie-editor__cancel"
                disabled={isBusy}
                onClick={requestClose}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="movie-editor__submit"
                disabled={
                  isBusy || (isEdit && !isDirty)
                }
              >
                {isBusy
                  ? submitStage === 'uploading'
                    ? 'Uploading poster...'
                    : 'Saving movie...'
                  : isEdit
                    ? '✧ SAVE CHANGES'
                    : '✧ FORGE MOVIE'}
              </button>

            </div>

          </footer>

        </form>

        {/* Discard confirmation */}
        {showDiscardConfirm && (
          <div className="movie-editor__discard-overlay">

            <section
              ref={discardRef}
              className="movie-editor__discard"
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="editor-discard-title"
              aria-describedby="editor-discard-description"
              tabIndex={-1}
            >

              <h3 id="editor-discard-title">
                Discard changes?
              </h3>

              <p id="editor-discard-description">
                Your unsaved movie information will be lost.
              </p>

              <div className="movie-editor__actions">

                <button
                  type="button"
                  className="movie-editor__cancel"
                  onClick={() => {
                    setShowDiscardConfirm(false)
                    titleInputRef.current?.focus()
                  }}
                >
                  Keep Editing
                </button>

                <button
                  type="button"
                  className="movie-editor__discard-button"
                  onClick={onClose}
                >
                  Discard
                </button>

              </div>

            </section>

          </div>
        )}

      </section>

    </div>,
    document.body
  )
}

export default MovieEditorPanel
