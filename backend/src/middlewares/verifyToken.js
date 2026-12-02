/**
 * verifyToken.js — Auth middleware for protected routes
 *
 * Usage: router.get('/protected', verifyToken, controller)
 *
 * Flow:
 *   Request comes in
 *   → Check Authorization header for "Bearer <accessToken>"
 *   → Verify token signature + expiry using JWT_SECRET
 *   → Attach decoded user info to req.user
 *   → Call next() to proceed to the actual route handler
 *   → If token is missing/invalid/expired → return 401
 */

const jwt = require('jsonwebtoken');

const verifyToken = (req, res, next) => {
  // Access token comes in the Authorization header:
  // "Authorization: Bearer eyJhbGc..."
  const authHeader = req.headers['authorization'];

  // Extract the token part after "Bearer "
  const token = authHeader && authHeader.split(' ')[1];

  // No token at all → Unauthorized
  if (!token) {
    return res.status(401).json({
      status: 'error',
      message: 'Access denied. No token provided.',
    });
  }

  try {
    // Verify the token — this checks BOTH signature and expiry
    // jwt.verify throws if token is invalid or expired
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Attach user info to request so route handlers can access it
    // e.g., req.user.userId → use in SQL WHERE user_id = $1
    req.user = decoded;

    next(); // All good — proceed to the route handler
  } catch (err) {
    // Token expired or tampered
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        status: 'error',
        message: 'Token expired. Please log in again.',
      });
    }

    return res.status(403).json({
      status: 'error',
      message: 'Invalid token.',
    });
  }
};

module.exports = verifyToken;

