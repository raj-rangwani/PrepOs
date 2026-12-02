/**
 * userController.js — Handles logged-in user's own profile
 *
 * getMe: Returns the current user's profile (uses req.user set by verifyToken)
 *
 * Why a separate controller?
 *   - authController handles login/register (unauthenticated operations)
 *   - userController handles actions ON a logged-in user (authenticated)
 *   - Clean separation → easier to test and extend later
 */

const db = require('../config/db');

/**
 * GET /api/me
 * Protected — requires valid JWT access token in Authorization header
 *
 * verifyToken middleware runs BEFORE this, so by the time we reach here:
 *   - req.user is guaranteed to exist
 *   - req.user.userId is the authenticated user's ID
 */
const getMe = async (req, res, next) => {
  try {
    // req.user.userId was attached by verifyToken middleware
    const userId = req.user.userId;

    // Fetch user from DB — NEVER select password_hash in a profile response
    const result = await db.query(
      `SELECT id, name, email, created_at, updated_at
       FROM users
       WHERE id = $1`,
      [userId]
    );

    // Edge case: token is valid but user was deleted from DB after token was issued
    if (result.rows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found.',
      });
    }

    const user = result.rows[0];

    return res.status(200).json({
      status: 'success',
      user: {
        id:        user.id,
        name:      user.name,
        email:     user.email,
        createdAt: user.created_at,
        updatedAt: user.updated_at,
      },
    });
  } catch (err) {
    next(err); // Global error handler in app.js catches this
  }
};

module.exports = { getMe };
