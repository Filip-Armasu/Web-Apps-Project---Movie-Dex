import { useRef, useState } from 'react'
import './PosterUpload.css'

const MAX_SIZE = 5 * 1024 * 1024

const ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
]

function PosterUpload({
  file,
  onChange,
  disabled = false,
  uploadStage = '',
}) {
  const inputRef = useRef(null)
  const [error, setError] = useState('')
  const [isDragging, setIsDragging] = useState(false)

  function selectFile(selected) {
    if (!selected || disabled) return

    setError('')

    if (!ALLOWED_TYPES.includes(selected.type)) {
      setError('Please select a JPG, PNG or WEBP image.')
      return
    }

    if (selected.size === 0 || selected.size > MAX_SIZE) {
      setError('Image must be between 1 byte and 5 MB.')
      return
    }

    onChange(selected)
  }

  function handleDrop(event) {
    event.preventDefault()
    setIsDragging(false)

    if (disabled) return

    if (event.dataTransfer.files.length !== 1) {
      setError('Please select one image.')
      return
    }

    selectFile(event.dataTransfer.files[0])
  }

  function removeFile() {
    onChange(null)
    setError('')

    if (inputRef.current) {
      inputRef.current.value = ''
    }
  }

  return (
    <div className="poster-upload">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        disabled={disabled}
        onChange={(event) => {
          selectFile(event.target.files?.[0])
          event.target.value = ''
        }}
      />

      <div
        className={
          'poster-upload__zone' +
          (isDragging ? ' is-dragging' : '')
        }
        onDragOver={(event) => {
          event.preventDefault()
          if (!disabled) setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
      >
        <div
          className="poster-upload__icon"
          aria-hidden="true"
        >
          <svg
            width="36"
            height="36"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 16V4M7 9l5-5 5 5" />
            <path d="M4 16v4h16v-4" />
          </svg>
        </div>

        <strong>
          {file
            ? 'Poster selected'
            : 'Drag & drop your movie poster'}
        </strong>

        {file ? (
          <p className="poster-upload__filename">
            {file.name}
            <small>
              {(file.size / 1024 / 1024).toFixed(2)} MB
            </small>
          </p>
        ) : (
          <p>or browse files from your device</p>
        )}

        <div className="poster-upload__actions">
          <button
            type="button"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
          >
            {file ? 'Change Image' : 'Choose Image'}
          </button>

          {file && (
            <button
              type="button"
              disabled={disabled}
              onClick={removeFile}
            >
              Remove
            </button>
          )}
        </div>

        <small>JPG, PNG, WEBP · Max 5 MB</small>
      </div>

      {error && (
        <p className="poster-upload__error" role="alert">
          {error}
        </p>
      )}

      {file && (
        <p className="poster-upload__notice" role="status">
          {uploadStage === 'uploading'
            ? 'Uploading your poster to the server...'
            : uploadStage === 'saving'
              ? 'Poster uploaded. Saving movie...'
              : 'Your poster will be uploaded when you save the movie.'}
        </p>
      )}
    </div>
  )
}

export default PosterUpload
