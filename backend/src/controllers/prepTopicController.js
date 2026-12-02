/**
 * prepTopicController.js — CRUD for Prep Tracker
 *
 * All routes PROTECTED — verifyToken runs before every handler.
 * Ownership rule: every query filters by user_id = req.user.userId
 *
 * Special action beyond basic CRUD:
 *   PATCH /api/prep-topics/:id/revise
 *   → increments revision_count by 1 (the "Mark Revised" button)
 */

const db = require('../config/db');

// ─── CREATE ───────────────────────────────────────────────────────────────────
/**
 * POST /api/prep-topics
 * Body: { topic_name, category?, confidence_level?, notes? }
 */
const createTopic = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { topic_name, category, confidence_level, notes } = req.body;

    if (!topic_name) {
      return res.status(400).json({
        status: 'error',
        message: 'topic_name is required.',
      });
    }

    // Validate confidence_level range if provided
    if (confidence_level !== undefined && (confidence_level < 1 || confidence_level > 5)) {
      return res.status(400).json({
        status: 'error',
        message: 'confidence_level must be between 1 and 5.',
      });
    }

    const result = await db.query(
      `INSERT INTO prep_topics
         (user_id, topic_name, category, confidence_level, notes)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        userId,
        topic_name.trim(),
        category || 'DSA',
        confidence_level || 1,
        notes || null,
      ]
    );

    return res.status(201).json({
      status: 'success',
      message: 'Topic added successfully.',
      topic: result.rows[0],
    });
  } catch (err) {
    if (err.code === '23514') { // DB CHECK constraint violated
      return res.status(400).json({
        status: 'error',
        message: 'Invalid category or confidence_level. Allowed categories: DSA, System Design, Behavioural, Core CS, Language, Other.',
      });
    }
    next(err);
  }
};

// ─── READ ALL ─────────────────────────────────────────────────────────────────
/**
 * GET /api/prep-topics
 * Optional filters: ?category=DSA  ?is_completed=false
 */
const getAllTopics = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { category, is_completed } = req.query;

    // Build the WHERE clause dynamically based on filters provided
    // $1 is always userId — additional filters are added as $2, $3...
    const conditions = ['user_id = $1'];
    const params = [userId];

    if (category) {
      params.push(category);
      conditions.push(`category = $${params.length}`);
    }

    if (is_completed !== undefined) {
      // Query param is a string "true"/"false" — convert to boolean
      params.push(is_completed === 'true');
      conditions.push(`is_completed = $${params.length}`);
    }

    const queryText = `
      SELECT * FROM prep_topics
      WHERE ${conditions.join(' AND ')}
      ORDER BY category, topic_name
    `;

    const result = await db.query(queryText, params);

    return res.status(200).json({
      status: 'success',
      count: result.rows.length,
      topics: result.rows,
    });
  } catch (err) {
    next(err);
  }
};

// ─── READ ONE ─────────────────────────────────────────────────────────────────
/**
 * GET /api/prep-topics/:id
 */
const getTopicById = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;

    const result = await db.query(
      `SELECT * FROM prep_topics WHERE id = $1 AND user_id = $2`,
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Topic not found.',
      });
    }

    return res.status(200).json({
      status: 'success',
      topic: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

// ─── UPDATE ───────────────────────────────────────────────────────────────────
/**
 * PATCH /api/prep-topics/:id
 * Body: any subset of { topic_name, category, confidence_level, is_completed, notes }
 *
 * COALESCE trick: if new value is NULL (not sent), keep the old DB value
 */
const updateTopic = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;

    // Ownership check first
    const existing = await db.query(
      `SELECT id FROM prep_topics WHERE id = $1 AND user_id = $2`,
      [id, userId]
    );

    if (existing.rows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Topic not found.',
      });
    }

    const { topic_name, category, confidence_level, is_completed, notes } = req.body;

    const result = await db.query(
      `UPDATE prep_topics
       SET
         topic_name       = COALESCE($1, topic_name),
         category         = COALESCE($2, category),
         confidence_level = COALESCE($3, confidence_level),
         is_completed     = COALESCE($4, is_completed),
         notes            = COALESCE($5, notes),
         updated_at       = CURRENT_TIMESTAMP
       WHERE id = $6 AND user_id = $7
       RETURNING *`,
      [topic_name, category, confidence_level, is_completed, notes, id, userId]
    );

    return res.status(200).json({
      status: 'success',
      message: 'Topic updated.',
      topic: result.rows[0],
    });
  } catch (err) {
    if (err.code === '23514') {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid category or confidence_level.',
      });
    }
    next(err);
  }
};

// ─── SPECIAL: Mark as Revised ─────────────────────────────────────────────────
/**
 * PATCH /api/prep-topics/:id/revise
 * No body needed — just increments revision_count by 1 and updates updated_at
 *
 * Why a separate endpoint?
 *   The "Mark Revised" button on the UI should do ONLY ONE THING — bump the counter.
 *   Combining it with general PATCH would need extra logic to avoid overwriting other fields.
 */
const markRevised = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;

    const result = await db.query(
      `UPDATE prep_topics
       SET
         revision_count = revision_count + 1,
         updated_at     = CURRENT_TIMESTAMP
       WHERE id = $1 AND user_id = $2
       RETURNING *`,
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Topic not found.',
      });
    }

    return res.status(200).json({
      status: 'success',
      message: `Topic revised. Total revisions: ${result.rows[0].revision_count}`,
      topic: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

// ─── DELETE ───────────────────────────────────────────────────────────────────
/**
 * DELETE /api/prep-topics/:id
 */
const deleteTopic = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;

    const result = await db.query(
      `DELETE FROM prep_topics
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Topic not found.',
      });
    }

    return res.status(200).json({
      status: 'success',
      message: `Topic #${id} deleted.`,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createTopic,
  getAllTopics,
  getTopicById,
  updateTopic,
  markRevised,
  deleteTopic,
};
