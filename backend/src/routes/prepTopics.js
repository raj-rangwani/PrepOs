/**
 * prepTopics.js — Route definitions for Prep Tracker
 *
 * Base path (mounted in app.js): /api/prep-topics
 * ALL routes require a valid JWT — router.use(verifyToken) handles this
 *
 * Routes:
 *   POST   /api/prep-topics            → create topic
 *   GET    /api/prep-topics            → get all (supports ?category= ?is_completed=)
 *   GET    /api/prep-topics/:id        → get one
 *   PATCH  /api/prep-topics/:id        → update fields
 *   PATCH  /api/prep-topics/:id/revise → increment revision_count only
 *   DELETE /api/prep-topics/:id        → delete
 */

const express     = require('express');
const verifyToken = require('../middlewares/verifyToken');
const {
  createTopic,
  getAllTopics,
  getTopicById,
  updateTopic,
  markRevised,
  deleteTopic,
} = require('../controllers/prepTopicController');

const router = express.Router();

// Apply verifyToken to ALL routes in this router (DRY — don't repeat on each line)
router.use(verifyToken);

router.post  ('/',           createTopic);    // POST   /api/prep-topics
router.get   ('/',           getAllTopics);    // GET    /api/prep-topics
router.get   ('/:id',        getTopicById);   // GET    /api/prep-topics/3
router.patch ('/:id/revise', markRevised);    // PATCH  /api/prep-topics/3/revise  ← specific first!
router.patch ('/:id',        updateTopic);    // PATCH  /api/prep-topics/3
router.delete('/:id',        deleteTopic);    // DELETE /api/prep-topics/3

module.exports = router;
