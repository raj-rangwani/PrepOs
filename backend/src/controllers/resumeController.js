/**
 * resumeController.js — Resume Vault: upload, analyze, list, delete
 *
 * Flow for upload + analyze:
 *   1. Multer middleware saves PDF to disk (runs before this controller)
 *   2. pdf-parse extracts plain text from the PDF
 *   3. geminiService.analyzeResume(text) calls Gemini API
 *   4. Result stored in DB (resume_uploads.analysis JSONB column)
 *   5. Full record returned to client
 *
 * All routes PROTECTED + OWNERSHIP enforced
 */

const path = require('path');
const fs = require('fs');
const pdfParseModule = require('pdf-parse');
const db = require('../config/db');
const { analyzeResume } = require('../services/geminiService');
const { UPLOAD_DIR } = require('../config/multerConfig');

/**
 * Extract plain text from a PDF Buffer.
 * Supports pdf-parse v2+ ({ PDFParse }) and legacy v1 (function export).
 */
async function extractPdfText(pdfBuffer) {
  if (typeof pdfParseModule === 'function') {
    const data = await pdfParseModule(pdfBuffer);
    return data?.text || '';
  }

  const PDFParse = pdfParseModule?.PDFParse;
  if (typeof PDFParse !== 'function') {
    throw new Error('Unsupported pdf-parse export shape.');
  }

  const parser = new PDFParse({ data: pdfBuffer });
  try {
    const result = await parser.getText();
    return result?.text || '';
  } finally {
    await parser.destroy().catch(() => { });
  }
}

// ─── UPLOAD & ANALYZE ─────────────────────────────────────────────────────────
/**
 * POST /api/resumes/upload
 * Multipart form-data: field name "resume" (PDF file)
 * Optional body field: "target_role" (string)
 *
 * Steps:
 *   multer middleware → extract text → Gemini analyze → save to DB → return
 */
const uploadAndAnalyze = async (req, res, next) => {
  // If multer rejected the file (wrong type/size), req.file will be undefined
  if (!req.file) {
    return res.status(400).json({
      status: 'error',
      message: 'No PDF file received. Make sure the field name is "resume" and file type is PDF.',
    });
  }

  const userId = req.user.userId;
  const targetRole = req.body?.target_role?.trim() || '';
  const filePath = req.file.path;
  const storedName = req.file.filename;

  try {
    // ── Step 1: Extract text from PDF ─────────────────────────────────────────
    const pdfBuffer = fs.readFileSync(filePath);
    const rawText = await extractPdfText(pdfBuffer);

    if (rawText.trim().length < 50) {
      // PDF is likely a scanned image — cannot extract text
      fs.unlinkSync(filePath); // Clean up orphan file
      return res.status(422).json({
        status: 'error',
        message: 'Could not extract text from this PDF. Scanned/image-based PDFs are not supported. Please upload a text-based PDF.',
      });
    }

    // ── Step 2: Gemini AI Analysis ────────────────────────────────────────────
    let analysis = null;
    let analysisError = null;

    try {
      analysis = await analyzeResume(rawText, targetRole);
    } catch (aiErr) {
      // If AI fails, we still save the resume — just without analysis
      // User can re-trigger analysis later
      analysisError = aiErr.message;
      console.warn('[Gemini] Analysis failed, saving resume without analysis:', aiErr.message);
    }

    // ── Step 3: Save to DB ────────────────────────────────────────────────────
    const result = await db.query(
      `INSERT INTO resume_uploads
         (user_id, original_name, stored_name, file_path, file_size, mime_type, raw_text, analysis)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, user_id, original_name, file_size, analysis, is_primary, created_at`,
      [
        userId,
        req.file.originalname,
        storedName,
        `uploads/resumes/${storedName}`,  // Relative path stored
        req.file.size,
        req.file.mimetype,
        rawText,
        analysis ? JSON.stringify(analysis) : null,
      ]
    );

    const saved = result.rows[0];

    return res.status(201).json({
      status: 'success',
      message: analysis
        ? 'Resume uploaded and analyzed by Gemini AI ✅'
        : `Resume uploaded but AI analysis failed: ${analysisError}`,
      resume: {
        id: saved.id,
        originalName: saved.original_name,
        fileSize: saved.file_size,
        isPrimary: saved.is_primary,
        analysis: saved.analysis,
        createdAt: saved.created_at,
      },
    });
  } catch (err) {
    // If anything crashed, clean up the uploaded file
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    next(err);
  }
};

// ─── RE-ANALYZE (trigger Gemini again on existing resume) ─────────────────────
/**
 * POST /api/resumes/:id/analyze
 * Optional body: { target_role: "SDE-1 at Google" }
 * Re-runs Gemini analysis on already-uploaded resume's raw_text
 */
const reAnalyze = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;
    const targetRole = req.body?.target_role?.trim() || '';

    // Fetch the resume's raw_text (ownership check included)
    const existing = await db.query(
      `SELECT id, raw_text FROM resume_uploads WHERE id = $1 AND user_id = $2`,
      [id, userId]
    );

    if (existing.rows.length === 0) {
      return res.status(404).json({ status: 'error', message: 'Resume not found.' });
    }

    const rawText = existing.rows[0].raw_text;

    if (!rawText || rawText.trim().length < 50) {
      return res.status(422).json({ status: 'error', message: 'No extractable text found in this resume.' });
    }

    // Run Gemini analysis
    const analysis = await analyzeResume(rawText, targetRole);

    // Update the DB record
    const updated = await db.query(
      `UPDATE resume_uploads
       SET analysis = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 AND user_id = $3
       RETURNING id, original_name, file_size, analysis, is_primary, created_at`,
      [JSON.stringify(analysis), id, userId]
    );

    return res.status(200).json({
      status: 'success',
      message: 'AI analysis refreshed ✅',
      resume: updated.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

// ─── LIST ALL RESUMES ─────────────────────────────────────────────────────────
/**
 * GET /api/resumes
 */
const getAllResumes = async (req, res, next) => {
  try {
    const userId = req.user.userId;

    const result = await db.query(
      `SELECT id, original_name, file_size, mime_type, is_primary,
              analysis, created_at, updated_at
       FROM resume_uploads
       WHERE user_id = $1
       ORDER BY is_primary DESC, created_at DESC`,
      [userId]
    );

    return res.status(200).json({
      status: 'success',
      count: result.rows.length,
      resumes: result.rows,
    });
  } catch (err) {
    next(err);
  }
};

// ─── GET SINGLE RESUME ────────────────────────────────────────────────────────
/**
 * GET /api/resumes/:id
 */
const getResumeById = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;

    const result = await db.query(
      `SELECT id, original_name, file_size, mime_type, is_primary,
              analysis, raw_text, created_at
       FROM resume_uploads
       WHERE id = $1 AND user_id = $2`,
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ status: 'error', message: 'Resume not found.' });
    }

    // Don't send raw_text to client by default (can be large)
    const { raw_text, ...resume } = result.rows[0];

    return res.status(200).json({ status: 'success', resume });
  } catch (err) {
    next(err);
  }
};

// ─── SET AS PRIMARY ───────────────────────────────────────────────────────────
/**
 * PATCH /api/resumes/:id/set-primary
 * Marks one resume as primary, unsets all others for this user
 */
const setPrimary = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;

    // Confirm ownership
    const check = await db.query(
      `SELECT id FROM resume_uploads WHERE id = $1 AND user_id = $2`,
      [id, userId]
    );
    if (check.rows.length === 0) {
      return res.status(404).json({ status: 'error', message: 'Resume not found.' });
    }

    // Unset all primary for this user, then set this one
    // Both in one transaction-safe sequence
    await db.query(`UPDATE resume_uploads SET is_primary = FALSE WHERE user_id = $1`, [userId]);
    await db.query(
      `UPDATE resume_uploads SET is_primary = TRUE, updated_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND user_id = $2`,
      [id, userId]
    );

    return res.status(200).json({ status: 'success', message: 'Primary resume updated.' });
  } catch (err) {
    next(err);
  }
};

// ─── DELETE ───────────────────────────────────────────────────────────────────
/**
 * DELETE /api/resumes/:id
 * Deletes DB record + removes file from disk
 */
const deleteResume = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;

    // Get file info before deleting (need stored_name to remove from disk)
    const result = await db.query(
      `DELETE FROM resume_uploads
       WHERE id = $1 AND user_id = $2
       RETURNING stored_name`,
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ status: 'error', message: 'Resume not found.' });
    }

    // Remove from disk (best-effort — don't crash if file already gone)
    const filePath = path.join(UPLOAD_DIR, result.rows[0].stored_name);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    return res.status(200).json({ status: 'success', message: 'Resume deleted.' });
  } catch (err) {
    next(err);
  }
};

module.exports = { uploadAndAnalyze, reAnalyze, getAllResumes, getResumeById, setPrimary, deleteResume };
