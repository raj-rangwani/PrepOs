/**
 * multerConfig.js — File upload configuration for resume vault
 *
 * Key decisions:
 *   - Disk storage (not memory): large PDFs should not sit in RAM
 *   - UUID-based filenames: prevent collisions & path traversal attacks
 *   - Strict MIME + extension filter: reject non-PDFs before they reach the controller
 *   - 5MB limit: typical resume PDFs are <1MB; 5MB gives generous room
 */

const multer = require('multer');
const path   = require('path');
const fs     = require('fs');
const crypto = require('crypto');

// ── Upload directory (create if missing) ──────────────────────────────────────
const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads', 'resumes');

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// ── Disk storage engine ───────────────────────────────────────────────────────
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    // <userId>_<randomUUID>.pdf — prevents any filename collision or traversal
    const uniqueName = `${req.user.userId}_${crypto.randomUUID()}.pdf`;
    cb(null, uniqueName);
  },
});

// ── MIME type filter ──────────────────────────────────────────────────────────
const fileFilter = (req, file, cb) => {
  const allowedMimes = ['application/pdf'];
  const allowedExts  = ['.pdf'];
  const ext          = path.extname(file.originalname).toLowerCase();

  if (allowedMimes.includes(file.mimetype) && allowedExts.includes(ext)) {
    cb(null, true);  // Accept
  } else {
    cb(new Error('Only PDF files are accepted for resume uploads.'), false);
  }
};

// ── Final multer instance ─────────────────────────────────────────────────────
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max
    files:    1,               // One file per request
  },
});

module.exports = { upload, UPLOAD_DIR };
