const express = require('express');
const router = express.Router();

const verifyToken = require('../middlewares/verifyToken');
const { upload } = require('../config/multerConfig');
const {
  uploadAndAnalyze,
  reAnalyze,
  getAllResumes,
  getResumeById,
  setPrimary,
  deleteResume,
} = require('../controllers/resumeController');

// All resume routes are protected
router.use(verifyToken);

// POST /api/resumes          → Upload PDF + AI analysis
router.post('/', upload.single('resume'), uploadAndAnalyze);

// POST /api/resumes/:id/analyze → Re-run Gemini analysis on existing resume
router.post('/:id/analyze', reAnalyze);

// GET  /api/resumes          → List all resumes for logged-in user
router.get('/', getAllResumes);

// GET  /api/resumes/:id      → Get single resume with full AI analysis JSON
router.get('/:id', getResumeById);

// PATCH /api/resumes/:id/set-primary → Mark this resume as the primary one
router.patch('/:id/set-primary', setPrimary);

// DELETE /api/resumes/:id   → Delete resume record + file from disk
router.delete('/:id', deleteResume);

module.exports = router;
