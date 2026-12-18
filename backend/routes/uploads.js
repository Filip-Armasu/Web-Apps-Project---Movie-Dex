const express = require('express');
const multer = require('multer');
const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');

// Swap this to match whatever auth middleware ./routes/auth exports
const { requireAuth } = require('./auth');

const router = express.Router();

const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads/posters');
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

const ALLOWED_TYPES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter(_req, file, cb) {
    if (!ALLOWED_TYPES[file.mimetype]) {
      return cb(new Error('Only JPG, PNG, and WebP images are allowed.'));
    }
    cb(null, true);
  },
});

function detectImageExtension(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return '.jpg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return '.png';
  }

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return '.webp';
  }

  return null;
}

function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required.' });
  }
  next();
}

function handlePosterUpload(req, res, next) {
  upload.single('poster')(req, res, (err) => {
    if (!err) return next();

    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'Poster must be 5 MB or smaller.' });
    }
    return res.status(400).json({ error: err.message || 'Invalid upload.' });
  });
}

// POST /api/uploads/poster
router.post('/poster', requireAuth, requireAdmin, handlePosterUpload, async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No poster file provided.' });
    }

    const detectedExt = detectImageExtension(req.file.buffer);
    const expectedExt = ALLOWED_TYPES[req.file.mimetype];

    if (!detectedExt || detectedExt !== expectedExt) {
      return res.status(400).json({
        error: 'Uploaded file content does not match a valid JPG, PNG, or WebP image.',
      });
    }

    await fs.mkdir(UPLOAD_DIR, { recursive: true });

    const filename = `${crypto.randomUUID()}${detectedExt}`;
    const fullPath = path.join(UPLOAD_DIR, filename);
    await fs.writeFile(fullPath, req.file.buffer);

    const posterUrl = `/uploads/posters/${filename}`;

    return res.status(201).json({
      posterUrl,
      filename,
      mimeType: req.file.mimetype,
      size: req.file.size,
    });
  } catch (error) {
    console.error('Poster upload error:', error);
    return res.status(500).json({ error: 'Failed to save poster image.' });
  }
});

module.exports = router;