/**
 * users.js — Route definitions for user profile
 *
 * Base path (mounted in app.js): /api
 * Full path: GET /api/me
 *
 * verifyToken is the GUARD — if no valid token, request never reaches getMe
 */

const express     = require('express');
const verifyToken = require('../middlewares/verifyToken');
const { getMe }   = require('../controllers/userController');

const router = express.Router();

// Protected route — verifyToken runs first, then getMe
router.get('/me', verifyToken, getMe);

module.exports = router;
