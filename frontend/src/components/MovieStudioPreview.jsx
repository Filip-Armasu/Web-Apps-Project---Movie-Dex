import { useRef, useState } from 'react'
import { isValidPosterUrl } from '../utils/movieValidation'
import './MovieStudioPreview.css'

function PosterImage({ src, title }) {
  const [failed, setFailed] = useState(false)

  if (!src || failed) {
    return (
      <div
        className="studio-preview__placeholder"
        aria-hidden="true"
      >
        <div className="studio-preview__planet" />
        <div className="studio-preview__orbit" />
        <div className="studio-preview__orbit studio-preview__orbit--second" />
        <span className="studio-preview__symbol">✧</span>
      </div>
    )
  }

  return (
    <img
      className="studio-preview__poster"
      src={src}
      alt={`${title} poster`}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  )
}

function MovieStudioPreview({
  title = '',
  posterUrl = '',
  localPreviewUrl = '',
  genres = [],
  number = 'NEW',
}) {
  const cardRef = useRef(null)

  const displayTitle =
    title.trim() || 'Untitled Movie'

  const trimmedPoster = posterUrl.trim()

  const validPoster =
    localPreviewUrl ||
    (isValidPosterUrl(trimmedPoster)
      ? trimmedPoster
      : '')

  function handlePointerMove(event) {
    if (
      event.pointerType !== 'mouse' ||
      window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches
    ) {
      return
    }

    const bounds =
      event.currentTarget.getBoundingClientRect()

    const x = Math.max(
      0,
      Math.min(1, (event.clientX - bounds.left) / bounds.width)
    )

    const y = Math.max(
      0,
      Math.min(1, (event.clientY - bounds.top) / bounds.height)
    )

    const card = cardRef.current

    if (!card) return

    card.style.setProperty(
      '--rotate-x',
      `${(0.5 - y) * 18}deg`
    )

    card.style.setProperty(
      '--rotate-y',
      `${(x - 0.5) * 18}deg`
    )

    card.style.setProperty(
      '--light-x',
      `${x * 100}%`
    )

    card.style.setProperty(
      '--light-y',
      `${y * 100}%`
    )
  }

  function resetTilt() {
    const card = cardRef.current

    if (!card) return

    card.style.setProperty('--rotate-x', '0deg')
    card.style.setProperty('--rotate-y', '0deg')
    card.style.setProperty('--light-x', '50%')
    card.style.setProperty('--light-y', '50%')
  }

  return (
    <div className="studio-preview">

      <div
        className="studio-preview__stage"
        onPointerMove={handlePointerMove}
        onPointerLeave={resetTilt}
        onPointerCancel={resetTilt}
      >
        <article
          ref={cardRef}
          className="studio-preview__card"
        >
          <PosterImage
            key={validPoster}
            src={validPoster}
            title={displayTitle}
          />

          <div
            className="studio-preview__shade"
            aria-hidden="true"
          />

          <div
            className="studio-preview__hologram"
            aria-hidden="true"
          />

          <div
            className="studio-preview__scan"
            aria-hidden="true"
          />

          <div
            className="studio-preview__frame"
            aria-hidden="true"
          />

          <div className="studio-preview__badge">
            <span />
            LIVE PREVIEW
          </div>

          <div className="studio-preview__content">

            <p className="studio-preview__number">
              MOVIEDEX #{number}
            </p>

            <h3 title={displayTitle}>
              {displayTitle}
            </h3>

            <div className="studio-preview__genres">
              {genres.length > 0 ? (
                genres.map((genre) => (
                  <span key={genre}>
                    {genre}
                  </span>
                ))
              ) : (
                <small>No genre selected</small>
              )}
            </div>

          </div>

        </article>
      </div>

      <div
        className="studio-preview__platform"
        aria-hidden="true"
      >
        <div />
        <div />
        <div />
      </div>

      <div className="studio-preview__status">
        <span />
        HOLOGRAPHIC SYSTEM ONLINE
      </div>

    </div>
  )
}

export default MovieStudioPreview
