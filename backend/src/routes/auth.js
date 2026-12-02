/**
 * auth.js — Route definitions for authentication
 *
 * Base path (mounted in app.js): /api/auth
 * So full paths are:
 *   POST /api/auth/register
 *   POST /api/auth/login
 *   POST /api/auth/logout
 */

const express = require('express');
const { register, login, logout } = require('../controllers/authController');

const router = express.Router();

// Public routes — no token needed
router.post('/register', register);
router.post('/login', login);
router.post('/logout', logout);

module.exports = router;

