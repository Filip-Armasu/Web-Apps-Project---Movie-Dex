
import { useState, useEffect, useRef } from 'react';
import './ProfileEditPanel.css';
import {
  updateProfile,
  validateAvatar,
  uploadAvatar,
  resetAvatar,
} from '../api/profileApi';

const DEFAULT_AVATAR = '/avatars/dexmon.png';

export default function ProfileEditPanel({
    user,
    onClose,
    onProfileUpdated,
    onSessionExpired,
  }) {
    const [username, setUsername] = useState(user.username);
    const [email, setEmail] = useState(user.email);
  
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [selectedAvatar, setSelectedAvatar] = useState(null);
const [avatarPreview, setAvatarPreview] = useState(null);
const [isAvatarPreviewReady, setIsAvatarPreviewReady] =
  useState(false);
const [avatarError, setAvatarError] = useState('');
const [avatarSuccess, setAvatarSuccess] = useState('');
const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
const uploadingAvatarRef = useRef(false);
const [isResettingAvatar, setIsResettingAvatar] = useState(false);

const resettingAvatarRef = useRef(false);

const isBusy =
  isSaving ||
  isUploadingAvatar ||
  isResettingAvatar;

const hasCustomAvatar =
  Boolean(user.avatar) &&
  user.avatar !== DEFAULT_AVATAR;

const avatarInputRef = useRef(null);
  
    const savingRef = useRef(false);
    const requestControllerRef = useRef(null);
  
    const hasChanges =
      username.trim() !== user.username ||
      email.trim().toLowerCase() !== user.email;

  const dialogRef = useRef(null);
  const usernameRef = useRef(null);
  useEffect(() => {
    return () => {
      requestControllerRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    const previousOverflow = document.body.style.overflow;

    dialog.showModal();
    document.body.style.overflow = 'hidden';

    usernameRef.current?.focus();

    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    setIsAvatarPreviewReady(false);
  
    if (!selectedAvatar) {
      setAvatarPreview(null);
      return;
    }
  
    const previewUrl = URL.createObjectURL(selectedAvatar);
    const image = new Image();
    let isActive = true;
  
    setAvatarPreview(null);
  
    image.onload = () => {
      if (!isActive) return;
  
      setAvatarPreview(previewUrl);
      setIsAvatarPreviewReady(true);
    };
  
    image.onerror = () => {
      if (!isActive) return;
  
      setSelectedAvatar(null);
      setAvatarPreview(null);
      setIsAvatarPreviewReady(false);
  
      setAvatarError(
        'Unable to preview this image. Please select a valid image.'
      );
    };
  
    image.src = previewUrl;
  
    return () => {
      isActive = false;
      image.onload = null;
      image.onerror = null;
  
      URL.revokeObjectURL(previewUrl);
    };
  }, [selectedAvatar]);

  function handleAvatarSelect(event) {
    if (
      savingRef.current ||
      uploadingAvatarRef.current ||
      resettingAvatarRef.current
    ) {
      event.target.value = '';
      return;
    }
  
    const file = event.target.files?.[0];
  
    if (!file) return;
  
    setAvatarSuccess('');
  
    const validationError = validateAvatar(file);
  
    if (validationError) {
      setAvatarError(validationError);
      event.target.value = '';
      return;
    }
  
    setAvatarError('');
setIsAvatarPreviewReady(false);
setAvatarPreview(null);
setSelectedAvatar(file);
  
    event.target.value = '';
  }
  
  function handleRemoveAvatarSelection() {
    if (
      savingRef.current ||
      uploadingAvatarRef.current ||
      resettingAvatarRef.current
    ) {
      return;
    }
  
    setSelectedAvatar(null);
    setAvatarError('');
    setAvatarSuccess('');
  
    if (avatarInputRef.current) {
      avatarInputRef.current.value = '';
    }
  }
  
  async function handleUploadAvatar() {
    if (
      savingRef.current ||
      uploadingAvatarRef.current ||
      resettingAvatarRef.current ||
      !selectedAvatar ||
      !isAvatarPreviewReady
    ) {
      return;
    }
  
    setAvatarError('');
    setAvatarSuccess('');
  
    const validationError = validateAvatar(selectedAvatar);
  
    if (validationError) {
      setAvatarError(validationError);
      return;
    }
  
    const controller = new AbortController();
    requestControllerRef.current = controller;
  
    uploadingAvatarRef.current = true;
    setIsUploadingAvatar(true);
  
    try {
      const updatedUser = await uploadAvatar(
        selectedAvatar,
        controller.signal
      );
  
      if (controller.signal.aborted) return;
  
      onProfileUpdated(updatedUser);
  
      setSelectedAvatar(null);
      setAvatarPreview(null);
  
      if (avatarInputRef.current) {
        avatarInputRef.current.value = '';
      }
  
      setAvatarSuccess(
        'Your avatar has been updated successfully.'
      );
  
    } catch (err) {
      if (controller.signal.aborted) return;
  
      if (err.status === 401) {
        onSessionExpired?.();
        return;
      }
  
      setAvatarError(
        err.message ||
        'Unable to upload your avatar. Please try again.'
      );
  
    } finally {
      if (requestControllerRef.current === controller) {
        requestControllerRef.current = null;
      }
  
      uploadingAvatarRef.current = false;
  
      if (!controller.signal.aborted) {
        setIsUploadingAvatar(false);
      }
    }
  }


  async function handleResetAvatar() {
    if (
      savingRef.current ||
      uploadingAvatarRef.current ||
      resettingAvatarRef.current ||
      !hasCustomAvatar
    ) {
      return;
    }
  
    const confirmed = window.confirm(
      'Are you sure you want to restore the default DEXMON avatar?'
    );
  
    if (!confirmed) return;
  
    setAvatarError('');
    setAvatarSuccess('');
  
    const controller = new AbortController();
    requestControllerRef.current = controller;
  
    resettingAvatarRef.current = true;
    setIsResettingAvatar(true);
  
    try {
      const updatedUser = await resetAvatar(
        controller.signal
      );
  
      if (controller.signal.aborted) return;
  
      onProfileUpdated(updatedUser);
  
      setSelectedAvatar(null);
      setAvatarPreview(null);
  
      if (avatarInputRef.current) {
        avatarInputRef.current.value = '';
      }
  
      setAvatarSuccess(
        'Your default avatar has been restored.'
      );
  
    } catch (err) {
      if (controller.signal.aborted) return;
  
      if (err.status === 401) {
        onSessionExpired?.();
        return;
      }
  
      setAvatarError(
        err.message ||
        'Unable to restore the default avatar.'
      );
  
    } finally {
      if (requestControllerRef.current === controller) {
        requestControllerRef.current = null;
      }
  
      resettingAvatarRef.current = false;
  
      if (!controller.signal.aborted) {
        setIsResettingAvatar(false);
      }
    }
  }

  function handleClose() {
    if (
      savingRef.current ||
      uploadingAvatarRef.current ||
      resettingAvatarRef.current
    ) {
      return;
    }
  
    onClose();
  }
  
  function handleCancel(event) {
    event.preventDefault();
    handleClose();
  }

  async function handleSave() {
    if (
      savingRef.current ||
      uploadingAvatarRef.current ||
      resettingAvatarRef.current ||
      !hasChanges
    ) {
      return;
    }
  
    setError('');
    setSuccess('');
  
    const cleanUsername = username.trim();
    const cleanEmail = email.trim().toLowerCase();
  
    if (
      cleanUsername.length < 2 ||
      cleanUsername.length > 50
    ) {
      setError(
        'Username must be between 2 and 50 characters.'
      );
      return;
    }
  
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  
    if (!emailPattern.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
  
    const controller = new AbortController();
    requestControllerRef.current = controller;
  
    savingRef.current = true;
    setIsSaving(true);
  
    try {
      const updatedUser = await updateProfile(
        {
          username: cleanUsername,
          email: cleanEmail,
        },
        controller.signal
      );
  
      if (controller.signal.aborted) return;
  
      onProfileUpdated(updatedUser);
  
      setUsername(updatedUser.username);
      setEmail(updatedUser.email);
  
      setSuccess(
        'Your identity has been updated successfully.'
      );
  
    } catch (err) {
      if (controller.signal.aborted) return;
  
      if (err.status === 401) {
        onSessionExpired?.();
        return;
      }
  
      setError(
        err.message ||
        'Unable to update your identity.'
      );
  
    } finally {
      if (requestControllerRef.current === controller) {
        requestControllerRef.current = null;
      }
  
      savingRef.current = false;
  
      if (!controller.signal.aborted) {
        setIsSaving(false);
      }
    }
  }
  return (
    <dialog
      ref={dialogRef}
      className="identity-editor"
      aria-labelledby="identity-editor-title"
      onCancel={handleCancel}
      onClick={event => {
        if (event.target === event.currentTarget) {
          handleClose();
        }
      }}
    >
      <div className="identity-editor-content">

        {/* HEADER */}

        <header className="identity-editor-header">
          <div>
            <div className="identity-editor-eyebrow">
              <span className="identity-editor-dot" />
              MOVIEDEX / IDENTITY SETTINGS
            </div>

            <h2 id="identity-editor-title">
              Edit Identity
            </h2>

            <p>Customize your collector identity.</p>
          </div>

          <button
            type="button"
            className="identity-editor-close"
            onClick={handleClose}
disabled={isBusy}
            aria-label="Close identity editor"
          >
            ×
          </button>
        </header>
        
               {/* AVATAR */}

               <section className="identity-editor-section">

<div className="identity-editor-section-label">
  01 / COLLECTOR AVATAR
</div>

<input
  ref={avatarInputRef}
  type="file"
  accept="image/jpeg,image/png,image/webp"
  onChange={handleAvatarSelect}
  disabled={isBusy}
  hidden
/>

<div className="identity-editor-avatar-row">

  <div className="identity-editor-avatar">
    <img
      src={
        avatarPreview ||
        user.avatar ||
        DEFAULT_AVATAR
      }
      alt="Collector avatar preview"
      onError={event => {
        if (avatarPreview) {
          setSelectedAvatar(null);
          setAvatarError(
            'Unable to preview this image.'
          );
          return;
        }

        if (
          !event.currentTarget.src.endsWith(
            DEFAULT_AVATAR
          )
        ) {
          event.currentTarget.src = DEFAULT_AVATAR;
        }
      }}
    />
  </div>

  <div className="identity-editor-avatar-info">

    <button
      type="button"
      className="identity-editor-secondary"
      onClick={() => avatarInputRef.current?.click()}
      disabled={isBusy}
    >
      Change Avatar
    </button>
    <p>JPG, PNG, WEBP · Max 2 MB</p>

{hasCustomAvatar && (
  <button
    type="button"
    className="identity-editor-reset-avatar"
    onClick={handleResetAvatar}
    disabled={isBusy}
  >
    <span aria-hidden="true">↺</span>

    {isResettingAvatar
      ? 'Restoring...'
      : 'Reset to Default'}
  </button>
)}

{selectedAvatar && (
  <div className="identity-editor-avatar-filename">
    {selectedAvatar.name}
  </div>
)}

  </div>

</div>

{avatarError && (
  <div
    className="identity-editor-feedback identity-editor-error identity-editor-avatar-feedback"
    role="alert"
  >
    {avatarError}
  </div>
)}

{avatarSuccess && (
  <div
    className="identity-editor-feedback identity-editor-success identity-editor-avatar-feedback"
    role="status"
  >
    ✓ {avatarSuccess}
  </div>
)}

{selectedAvatar && (
  <div className="identity-editor-avatar-selection">

    <p>
      New avatar selected.
      Your changes have not been saved yet.
    </p>

    <div className="identity-editor-avatar-actions">

      <button
        type="button"
        className="identity-editor-remove-selection"
        onClick={handleRemoveAvatarSelection}
        disabled={isBusy}
      >
        Remove Selection
      </button>

      <button
        type="button"
        className="identity-editor-primary identity-editor-upload-button"
        onClick={handleUploadAvatar}
        disabled={
          isBusy ||
          !avatarPreview ||
          !isAvatarPreviewReady
        }
      >
        {isUploadingAvatar
          ? 'Uploading...'
          : 'Upload Avatar'}
      </button>

    </div>

  </div>
)}

</section>

        {/* PERSONAL INFORMATION */}

        <section className="identity-editor-section">

          <div className="identity-editor-section-label">
            02 / PERSONAL INFORMATION
          </div>

          <div className="identity-editor-field">
            <label htmlFor="identity-username">
              COLLECTOR NAME
            </label>

            <input
  ref={usernameRef}
  id="identity-username"
  type="text"
  value={username}
  onChange={event => {
    setUsername(event.target.value);
    setError('');
    setSuccess('');
  }}
  minLength={2}
  maxLength={50}
  autoComplete="username"
  disabled={isBusy}
  required
/>

            <span className="identity-editor-hint">
              Your name in the MovieDex universe.
            </span>
          </div>

          <div className="identity-editor-field">
            <label htmlFor="identity-email">
              EMAIL ADDRESS
            </label>

            <input
  id="identity-email"
  type="email"
  value={email}
  onChange={event => {
    setEmail(event.target.value);
    setError('');
    setSuccess('');
  }}
  autoComplete="email"
  disabled={isBusy}
  required
/>

            <span className="identity-editor-hint">
              Used to sign in to your account.
            </span>
          </div>

        </section>

        {/* ACCESS LEVEL */}

        <section className="identity-editor-section">

          <div className="identity-editor-section-label">
            03 / SECURITY & ACCESS
          </div>

          <div className="identity-editor-field">
            <label htmlFor="identity-role">
              ACCESS LEVEL
            </label>

            <div className="identity-editor-locked">
              <input
                id="identity-role"
                value={
                  user.role === 'admin'
                    ? 'Administrator'
                    : 'Collector'
                }
                readOnly
              />

              <span aria-hidden="true">🔒</span>
            </div>

            <span className="identity-editor-hint">
              Your access level cannot be changed.
            </span>
          </div>

          <div className="identity-editor-field">
            <label htmlFor="identity-number">
              IDENTIFICATION NUMBER
            </label>

            <input
              id="identity-number"
              value={`MDX-${String(user.id).padStart(4, '0')}`}
              readOnly
            />
          </div>

        </section>

               {/* FOOTER */}

               {error && (
          <div
            className="identity-editor-feedback identity-editor-error"
            role="alert"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            className="identity-editor-feedback identity-editor-success"
            role="status"
          >
            ✓ {success}
          </div>
        )}

        <footer className="identity-editor-footer">

          <button
            type="button"
            className="identity-editor-secondary"
            onClick={handleClose}
            disabled={isBusy}
          >
            {success ? 'Close' : 'Cancel'}
          </button>

          <button
            type="button"
            className="identity-editor-primary"
            onClick={handleSave}
            disabled={isBusy || !hasChanges}
          >
            {isSaving ? 'Saving...' : 'Save Changes'}
          </button>

        </footer>

        <div className="identity-editor-signature">
          MOVIEDEX — YOUR IDENTITY. YOUR STORY.
        </div>

      </div>
    </dialog>
  );
}