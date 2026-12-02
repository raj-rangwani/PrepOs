/**
 * applications.js — Route definitions for Application Tracker
 *
 * Base path (mounted in app.js): /api/applications
 *
 * ALL routes require a valid JWT — verifyToken runs on every request
 * via router.use() at the top (instead of repeating it on each route)
 */

const express     = require('express');
const verifyToken = require('../middlewares/verifyToken');
const {
  createApplication,
  getAllApplications,
  getApplicationById,
  updateApplication,
  deleteApplication,
} = require('../controllers/applicationController');

const router = express.Router();

// Apply verifyToken to ALL routes in this router — DRY principle
router.use(verifyToken);

// RESTful routes
router.post  ('/',    createApplication);    // POST   /api/applications
router.get   ('/',    getAllApplications);    // GET    /api/applications?status=applied
router.get   ('/:id', getApplicationById);   // GET    /api/applications/5
router.patch ('/:id', updateApplication);    // PATCH  /api/applications/5
router.delete('/:id', deleteApplication);    // DELETE /api/applications/5

module.exports = router;
