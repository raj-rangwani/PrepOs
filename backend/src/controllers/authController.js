/**
 * authController.js — Handles registration and login logic
 *
 * register: New user banao, password hash karo, DB me save karo
 * login:    Email/password verify karo, JWT + refresh token issue karo
 */

const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');
const db     = require('../config/db');

// ─── Helper: Generate JWTs ────────────────────────────────────────────────────

/**
 * Access Token — short-lived (15 minutes), sent in JSON response body
 * Client stores it in memory (NOT localStorage) for security
 */
function generateAccessToken(userId) {
  return jwt.sign(
    { userId },                            // Payload: what we store inside the token
    process.env.JWT_SECRET,               // Secret key from .env
    { expiresIn: process.env.JWT_EXPIRES_IN || '15m' }
  );
}

/**
 * Refresh Token — long-lived (7 days), sent as httpOnly cookie
 * httpOnly = JS cannot read it → XSS attacks cannot steal it
 */
function generateRefreshToken(userId) {
  return jwt.sign(
    { userId },
    process.env.REFRESH_TOKEN_SECRET,     // Different secret for refresh tokens
    { expiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN || '7d' }
  );
}

// ─── REGISTER ─────────────────────────────────────────────────────────────────

/**
 * POST /api/auth/register
 * Body: { name, email, password }
 */
const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    // 1. Basic validation — req.body fields must exist
    if (!name || !email || !password) {
      return res.status(400).json({
        status: 'error',
        message: 'Name, email, and password are required.',
      });
    }

    // 2. Check password length (min 6 chars — simple rule for now)
    if (password.length < 6) {
      return res.status(400).json({
        status: 'error',
        message: 'Password must be at least 6 characters long.',
      });
    }

    // 3. Check if email already exists (case-insensitive)
    const existingUser = await db.query(
      'SELECT id FROM users WHERE LOWER(email) = LOWER($1)',
      [email]
    );

    if (existingUser.rows.length > 0) {
      return res.status(409).json({          // 409 Conflict
        status: 'error',
        message: 'An account with this email already exists.',
      });
    }

    // 4. Hash the password — NEVER store plain text
    // bcrypt saltRounds=12 means 2^12 = 4096 iterations (slow by design, hardens brute-force)
    const saltRounds   = 12;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // 5. Insert new user into DB (parameterized query → SQL injection safe)
    const result = await db.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, created_at`,
      [name.trim(), email.toLowerCase().trim(), passwordHash]
    );

    const newUser = result.rows[0];

    // 6. Return 201 Created — don't auto-login on register (best practice)
    return res.status(201).json({
      status: 'success',
      message: 'Account created successfully! Please log in.',
      user: {
        id:        newUser.id,
        name:      newUser.name,
        email:     newUser.email,
        createdAt: newUser.created_at,
      },
    });
  } catch (err) {
    next(err); // Pass to global error handler in app.js
  }
};

// ─── LOGIN ────────────────────────────────────────────────────────────────────

/**
 * POST /api/auth/login
 * Body: { email, password }
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // 1. Validate fields
    if (!email || !password) {
      return res.status(400).json({
        status: 'error',
        message: 'Email and password are required.',
      });
    }

    // 2. Find user by email (case-insensitive)
    const result = await db.query(
      'SELECT id, name, email, password_hash FROM users WHERE LOWER(email) = LOWER($1)',
      [email]
    );

    const user = result.rows[0];

    // 3. Check if user exists AND password matches — always compare both
    // (Don't say "email not found" — that leaks which emails are registered)
    if (!user) {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid email or password.',
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password_hash);

    if (!isPasswordValid) {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid email or password.',
      });
    }

    // 4. Generate tokens
    const accessToken  = generateAccessToken(user.id);
    const refreshToken = generateRefreshToken(user.id);

    // 5. Send refresh token as httpOnly cookie (JS cannot read this!)
    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,   // Not accessible via document.cookie in browser JS
      secure:   process.env.NODE_ENV === 'production', // HTTPS only in prod
      sameSite: 'strict',   // CSRF protection — only send cookie for same-site requests
      maxAge:   7 * 24 * 60 * 60 * 1000, // 7 days in milliseconds
    });

    // 6. Send access token in response body (client stores in memory)
    return res.status(200).json({
      status: 'success',
      message: 'Logged in successfully!',
      accessToken,
      user: {
        id:    user.id,
        name:  user.name,
        email: user.email,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ─── LOGOUT ───────────────────────────────────────────────────────────────────

/**
 * POST /api/auth/logout
 * Clears the refresh token cookie — user must discard the access token client-side
 */
const logout = async (req, res) => {
  res.clearCookie('refreshToken', {
    httpOnly: true,
    secure:   process.env.NODE_ENV === 'production',
    sameSite: 'strict',
  });

  return res.status(200).json({
    status: 'success',
    message: 'Logged out successfully.',
  });
};

module.exports = { register, login, logout };

