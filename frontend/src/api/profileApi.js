
import { apiRequest } from './apiClient';

const ALLOWED_AVATAR_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
];

const MAX_AVATAR_SIZE = 2 * 1024 * 1024;

// Get the current user's profile
export async function getProfile(signal) {
  const data = await apiRequest('/api/me', {
    method: 'GET',
    signal,
  });

  return data.user;
}

// Update username and email
export async function updateProfile({ username, email }, signal) {
  const data = await apiRequest('/api/profile', {
    method: 'PATCH',
    body: JSON.stringify({
      username,
      email,
    }),
    signal,
  });

  return data.user;
}

// Validate avatar image
export function validateAvatar(file) {
  if (!file) {
    return 'Please select an image.';
  }

  if (!ALLOWED_AVATAR_TYPES.includes(file.type)) {
    return 'Only JPG, PNG, and WebP images are allowed.';
  }

  if (file.size === 0) {
    return 'The selected image is empty.';
  }

  if (file.size > MAX_AVATAR_SIZE) {
    return 'Avatar image must be 2 MB or smaller.';
  }

  return null;
}

// Upload avatar
export async function uploadAvatar(file, signal) {
  const validationError = validateAvatar(file);

  if (validationError) {
    throw new Error(validationError);
  }

  const formData = new FormData();

  formData.append('avatar', file);

  const data = await apiRequest('/api/profile/avatar', {
    method: 'POST',
    body: formData,
    signal,
  });

  return data.user;
}
// Reset avatar to default
export async function resetAvatar(signal) {
  const data = await apiRequest('/api/profile/avatar', {
    method: 'DELETE',
    signal,
  });

  return data.user;
}