const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const db = require('./config/db');

// ─── Route imports ────────────────────────────────────────────────────────────
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const applicationRoutes = require('./routes/applications');
const prepTopicRoutes = require('./routes/prepTopics');
const resumeRoutes = require('./routes/resumes');
const mockInterviewRoutes = require('./routes/mockInterviews');

const app = express();

// ─── 1. CORS ──────────────────────────────────────────────────────────────────
app.use(cors({
  origin: [
    "http://localhost:5173",
    "https://prepos1-2fg4y89jr-raj-rangwani-s-projects.vercel.app",
    process.env.FRONTEND_URL
  ].filter(Boolean),
  credentials: true
}));


// ─── 2. Body parsers (MUST be before routes) ─────────────────────────────────
app.use(express.json());                  // Parses JSON body → req.body
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());                  // Parses Cookie header → req.cookies

// ─── 3. API Routes ────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);         // POST   /api/auth/register, /login, /logout
app.use('/api', userRoutes);          // GET    /api/me
app.use('/api/applications', applicationRoutes);  // CRUD   /api/applications
app.use('/api/prep-topics', prepTopicRoutes);    // CRUD   /api/prep-topics
app.use('/api/resumes', resumeRoutes);           // CRUD   /api/resumes + AI analysis
app.use('/api/mock-interviews', mockInterviewRoutes); // Stateful AI Mock Interviews

// ─── 4. Health check ─────────────────────────────────────────────────────────
app.get('/api/health', async (req, res, next) => {
  try {
    const dbResult = await db.query('SELECT NOW() as current_time, current_database() as database');
    res.status(200).json({
      status: 'success',
      message: 'PrepOS Backend and Database are healthy 🚀',
      serverTimestamp: new Date().toISOString(),
      database: {
        connected: true,
        dbName: dbResult.rows[0].database,
        dbTimestamp: dbResult.rows[0].current_time,
      },
    });
  } catch (err) {
    res.status(503).json({
      status: 'error',
      message: 'Database connection failed',
      serverTimestamp: new Date().toISOString(),
      database: { connected: false, error: err.message },
    });
  }
});

// ─── 5. 404 handler for undefined routes ─────────────────────────────────────
app.use((req, res, next) => {
  res.status(404).json({
    status: 'error',
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// ─── 6. Global Error Handler ──────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('[Global Error Handler]:', err.stack || err.message);
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    status: 'error',
    message: err.message || 'Internal Server Error',
  });
});

module.exports = app;
