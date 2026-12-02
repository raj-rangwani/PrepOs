/**
 * applicationController.js — CRUD for Job Application Tracker
 *
 * All routes are PROTECTED (verifyToken runs before every handler)
 * req.user.userId is always available here — set by verifyToken
 *
 * OWNERSHIP RULE (critical):
 *   Every READ/UPDATE/DELETE query has: WHERE user_id = $n
 *   This means a user can ONLY touch their OWN data, even if they
 *   somehow guess another user's application ID.
 */

const db = require('../config/db');

// ─── CREATE ───────────────────────────────────────────────────────────────────
/**
 * POST /api/applications
 * Body: { company_name, role, status?, job_url?, applied_date?, notes? }
 */
const createApplication = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { company_name, role, status, job_url, applied_date, notes } = req.body;

    // Basic validation
    if (!company_name || !role) {
      return res.status(400).json({
        status: 'error',
        message: 'company_name and role are required.',
      });
    }

    const result = await db.query(
      `INSERT INTO applications
         (user_id, company_name, role, status, job_url, applied_date, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        userId,
        company_name.trim(),
        role.trim(),
        status || 'bookmarked',      // Default status
        job_url || null,
        applied_date || null,
        notes || null,
      ]
    );

    return res.status(201).json({
      status: 'success',
      message: 'Application added successfully.',
      application: result.rows[0],
    });
  } catch (err) {
    // Check constraint violation (invalid status value from DB)
    if (err.code === '23514') {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid status value. Allowed: bookmarked, applied, oa, interview, offer, rejected, withdrawn.',
      });
    }
    next(err);
  }
};

// ─── READ ALL ─────────────────────────────────────────────────────────────────
/**
 * GET /api/applications
 * Optional query params: ?status=applied  (filter by Kanban column)
 */
const getAllApplications = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { status } = req.query; // Optional filter

    let queryText;
    let queryParams;

    if (status) {
      // Filtered query — only a specific Kanban column
      queryText = `
        SELECT * FROM applications
        WHERE user_id = $1 AND status = $2
        ORDER BY created_at DESC
      `;
      queryParams = [userId, status];
    } else {
      // All applications for this user
      queryText = `
        SELECT * FROM applications
        WHERE user_id = $1
        ORDER BY created_at DESC
      `;
      queryParams = [userId];
    }

    const result = await db.query(queryText, queryParams);

    return res.status(200).json({
      status: 'success',
      count: result.rows.length,
      applications: result.rows,
    });
  } catch (err) {
    next(err);
  }
};

// ─── READ ONE ─────────────────────────────────────────────────────────────────
/**
 * GET /api/applications/:id
 */
const getApplicationById = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { id }  = req.params;

    const result = await db.query(
      // BOTH id AND user_id must match — prevents accessing another user's data
      `SELECT * FROM applications WHERE id = $1 AND user_id = $2`,
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Application not found.',
      });
    }

    return res.status(200).json({
      status: 'success',
      application: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

// ─── UPDATE ───────────────────────────────────────────────────────────────────
/**
 * PATCH /api/applications/:id
 * Body: any subset of { company_name, role, status, job_url, applied_date, notes }
 *
 * Why PATCH and not PUT?
 *   PUT = replace entire resource (must send all fields)
 *   PATCH = partial update (send only fields you want to change)
 *   Kanban drag-and-drop will only send { status: "interview" } — PATCH is perfect
 */
const updateApplication = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { id }  = req.params;

    // First check: does this application belong to this user?
    const existing = await db.query(
      `SELECT id FROM applications WHERE id = $1 AND user_id = $2`,
      [id, userId]
    );

    if (existing.rows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Application not found.',
      });
    }

    // Build dynamic SET clause — only update provided fields
    // This avoids overwriting fields the client didn't send
    const { company_name, role, status, job_url, applied_date, notes } = req.body;

    const result = await db.query(
      `UPDATE applications
       SET
         company_name = COALESCE($1, company_name),
         role         = COALESCE($2, role),
         status       = COALESCE($3, status),
         job_url      = COALESCE($4, job_url),
         applied_date = COALESCE($5, applied_date),
         notes        = COALESCE($6, notes),
         updated_at   = CURRENT_TIMESTAMP
       WHERE id = $7 AND user_id = $8
       RETURNING *`,
      [company_name, role, status, job_url, applied_date, notes, id, userId]
    );

    return res.status(200).json({
      status: 'success',
      message: 'Application updated.',
      application: result.rows[0],
    });
  } catch (err) {
    if (err.code === '23514') {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid status value.',
      });
    }
    next(err);
  }
};

// ─── DELETE ───────────────────────────────────────────────────────────────────
/**
 * DELETE /api/applications/:id
 */
const deleteApplication = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { id }  = req.params;

    const result = await db.query(
      `DELETE FROM applications
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Application not found.',
      });
    }

    return res.status(200).json({
      status: 'success',
      message: `Application #${id} deleted.`,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createApplication,
  getAllApplications,
  getApplicationById,
  updateApplication,
  deleteApplication,
};
