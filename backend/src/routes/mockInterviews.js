const express = require('express');
const router = express.Router();

const verifyToken = require('../middlewares/verifyToken');
const {
  createSession,
  getAllSessions,
  getSessionById,
  submitAnswer,
  completeSessionEarly,
  deleteSession,
} = require('../controllers/mockInterviewController');

// All mock interview routes require authentication
router.use(verifyToken);

// Session lifecycle
router.post('/sessions', createSession);
router.get('/sessions', getAllSessions);
router.get('/sessions/:id', getSessionById);
router.post('/sessions/:id/answer', submitAnswer);
router.post('/sessions/:id/complete', completeSessionEarly);
router.delete('/sessions/:id', deleteSession);

module.exports = router;
