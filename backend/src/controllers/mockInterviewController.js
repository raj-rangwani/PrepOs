/**
 * mockInterviewController.js — Phase 6: AI Mock Interview Engine
 *
 * Stateful turn-by-turn interview loop backed by PostgreSQL transactions + Gemini AI:
 *   POST   /api/mock-interviews/sessions            → Create session + generate Question 1
 *   GET    /api/mock-interviews/sessions            → List user's sessions with progress stats
 *   GET    /api/mock-interviews/sessions/:id        → Get single session + ordered questions
 *   POST   /api/mock-interviews/sessions/:id/answer → Evaluate active answer + advance or debrief
 *   POST   /api/mock-interviews/sessions/:id/complete → End early & generate debrief
 *   DELETE /api/mock-interviews/sessions/:id        → Delete session (cascades questions)
 *
 * Security & Reliability:
 *   - All routes protected via verifyToken; every query scopes to req.user.userId
 *   - External Gemini AI calls happen OUTSIDE SQL transactions so DB pool connections
 *     are never held open across network latency
 *   - Multi-table state transitions run atomically inside BEGIN/COMMIT transactions
 */

const db = require('../config/db');
const {
  generateInterviewQuestion,
  evaluateInterviewAnswer,
  generateSessionDebrief,
} = require('../services/geminiService');

const VALID_TYPES = ['dsa', 'system_design', 'behavioral', 'core_cs', 'resume_deep_dive', 'mixed'];
const VALID_DIFFICULTIES = ['easy', 'medium', 'hard'];

// ─── Transaction helper ───────────────────────────────────────────────────────
async function withTransaction(workFn) {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    const result = await workFn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// ─── Context helpers ──────────────────────────────────────────────────────────
function buildResumeContext(resumeRow) {
  if (!resumeRow) return '';
  const a = resumeRow.analysis;
  if (a && !a.parse_error) {
    const skills = Array.isArray(a.technical_skills) ? a.technical_skills.slice(0, 15).join(', ') : '';
    const projects = Array.isArray(a.projects)
      ? a.projects.slice(0, 3).map((p) => `${p.name || 'Project'} (${(p.tech_stack || []).join(', ')}): ${p.impact || ''}`).join(' | ')
      : '';
    return [
      a.summary ? `Candidate Summary: ${a.summary}` : '',
      skills ? `Technical Skills: ${skills}` : '',
      projects ? `Projects: ${projects}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  }
  return (resumeRow.raw_text || '').slice(0, 2500);
}

async function loadOptionalResume(userId, resumeSelection) {
  if (!resumeSelection) return { resumeId: null, resumeSummary: '' };

  let result;
  if (resumeSelection === 'primary') {
    result = await db.query(
      `SELECT id, analysis, raw_text
       FROM resume_uploads
       WHERE user_id = $1
       ORDER BY is_primary DESC, created_at DESC
       LIMIT 1`,
      [userId]
    );
  } else {
    const parsedId = parseInt(resumeSelection, 10);
    if (!Number.isInteger(parsedId) || parsedId <= 0) {
      const err = new Error('Invalid resume_id.');
      err.statusCode = 400;
      throw err;
    }
    result = await db.query(
      `SELECT id, analysis, raw_text
       FROM resume_uploads
       WHERE id = $1 AND user_id = $2`,
      [parsedId, userId]
    );
    if (result.rows.length === 0) {
      const err = new Error('Selected resume not found.');
      err.statusCode = 404;
      throw err;
    }
  }

  if (result.rows.length === 0) return { resumeId: null, resumeSummary: '' };
  return {
    resumeId: result.rows[0].id,
    resumeSummary: buildResumeContext(result.rows[0]),
  };
}

async function loadWeakTopics(userId, enabled = true) {
  if (!enabled) return [];
  const res = await db.query(
    `SELECT topic_name, category
     FROM prep_topics
     WHERE user_id = $1 AND confidence_level <= 3
     ORDER BY confidence_level ASC, revision_count ASC
     LIMIT 5`,
    [userId]
  );
  return res.rows.map((r) => `${r.topic_name} (${r.category})`);
}

function parsePositiveId(rawId) {
  const n = Number(rawId);
  return Number.isInteger(n) && n > 0 ? n : null;
}

// ─── CREATE SESSION + GENERATE Q1 ─────────────────────────────────────────────
const createSession = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const {
      target_role = 'Software Engineer (SDE-1)',
      company_style = 'Product-Based / FAANG',
      interview_type = 'mixed',
      difficulty = 'medium',
      total_questions = 5,
      resume_id = null,
      use_weak_topics = true,
    } = req.body || {};

    if (!VALID_TYPES.includes(interview_type)) {
      return res.status(400).json({
        status: 'error',
        message: `Invalid interview_type. Allowed: ${VALID_TYPES.join(', ')}`,
      });
    }
    if (!VALID_DIFFICULTIES.includes(difficulty)) {
      return res.status(400).json({
        status: 'error',
        message: `Invalid difficulty. Allowed: ${VALID_DIFFICULTIES.join(', ')}`,
      });
    }

    const questionCount = Math.max(1, Math.min(12, parseInt(total_questions, 10) || 5));
    const cleanRole = String(target_role || '').trim().slice(0, 150) || 'Software Engineer (SDE-1)';
    const cleanCompany = String(company_style || '').trim().slice(0, 100) || 'Product-Based / FAANG';

    // Load candidate context (Resume + weak Prep Tracker topics)
    const [{ resumeId, resumeSummary }, weakTopics] = await Promise.all([
      loadOptionalResume(userId, resume_id),
      loadWeakTopics(userId, use_weak_topics !== false),
    ]);

    // Generate Question #1 outside transaction so DB pool isn't locked on Gemini latency
    const q1Data = await generateInterviewQuestion({
      targetRole: cleanRole,
      companyStyle: cleanCompany,
      interviewType: interview_type,
      difficulty,
      turnNumber: 1,
      totalQuestions: questionCount,
      resumeSummary,
      weakTopics,
      history: [],
    });

    // Atomically insert session + Question #1
    const { session, question } = await withTransaction(async (client) => {
      const sessionRes = await client.query(
        `INSERT INTO mock_sessions
           (user_id, resume_id, target_role, company_style, interview_type, difficulty, total_questions, current_turn, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 1, 'in_progress')
         RETURNING *`,
        [userId, resumeId, cleanRole, cleanCompany, interview_type, difficulty, questionCount]
      );
      const createdSession = sessionRes.rows[0];

      const questionRes = await client.query(
        `INSERT INTO mock_questions
           (session_id, user_id, turn_number, category, topic_tag, question_text, interviewer_intent, expected_key_points)
         VALUES ($1, $2, 1, $3, $4, $5, $6, $7)
         RETURNING *`,
        [
          createdSession.id,
          userId,
          q1Data.category,
          q1Data.topic_tag,
          q1Data.question_text,
          q1Data.interviewer_intent,
          JSON.stringify(q1Data.expected_key_points || []),
        ]
      );

      return { session: createdSession, question: questionRes.rows[0] };
    });

    return res.status(201).json({
      status: 'success',
      message: 'Mock interview session started.',
      session,
      currentQuestion: question,
      questions: [question],
    });
  } catch (err) {
    next(err);
  }
};

// ─── LIST ALL SESSIONS ────────────────────────────────────────────────────────
const getAllSessions = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { status } = req.query;

    const conditions = ['s.user_id = $1'];
    const params = [userId];

    if (status && ['in_progress', 'completed', 'abandoned'].includes(status)) {
      conditions.push(`s.status = $${params.length + 1}`);
      params.push(status);
    }

    const result = await db.query(
      `SELECT s.*,
              COUNT(q.id) FILTER (WHERE q.answered_at IS NOT NULL)::int AS answered_count
       FROM mock_sessions s
       LEFT JOIN mock_questions q ON q.session_id = s.id
       WHERE ${conditions.join(' AND ')}
       GROUP BY s.id
       ORDER BY s.created_at DESC`,
      params
    );

    return res.status(200).json({
      status: 'success',
      count: result.rows.length,
      sessions: result.rows,
    });
  } catch (err) {
    next(err);
  }
};

// ─── GET SINGLE SESSION + QUESTIONS ───────────────────────────────────────────
const getSessionById = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const sessionId = parsePositiveId(req.params.id);
    if (!sessionId) {
      return res.status(400).json({ status: 'error', message: 'Invalid session ID.' });
    }

    const sessionRes = await db.query(
      `SELECT * FROM mock_sessions WHERE id = $1 AND user_id = $2`,
      [sessionId, userId]
    );
    if (sessionRes.rows.length === 0) {
      return res.status(404).json({ status: 'error', message: 'Mock interview session not found.' });
    }

    const questionsRes = await db.query(
      `SELECT * FROM mock_questions
       WHERE session_id = $1 AND user_id = $2
       ORDER BY turn_number ASC`,
      [sessionId, userId]
    );

    return res.status(200).json({
      status: 'success',
      session: sessionRes.rows[0],
      questions: questionsRes.rows,
    });
  } catch (err) {
    next(err);
  }
};

// ─── SUBMIT ANSWER + EVALUATE + ADVANCE OR DEBRIEF ────────────────────────────
const submitAnswer = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const sessionId = parsePositiveId(req.params.id);
    if (!sessionId) {
      return res.status(400).json({ status: 'error', message: 'Invalid session ID.' });
    }

    const { question_id, answer = '', time_spent_seconds = 0, is_skipped = false } = req.body || {};
    const skipped = Boolean(is_skipped);
    const cleanAnswer = String(answer || '').trim();

    if (!skipped && cleanAnswer.length < 2) {
      return res.status(400).json({
        status: 'error',
        message: 'Please enter a response before submitting, or skip this question.',
      });
    }

    // 1. Verify ownership & session state
    const sessionRes = await db.query(
      `SELECT * FROM mock_sessions WHERE id = $1 AND user_id = $2`,
      [sessionId, userId]
    );
    if (sessionRes.rows.length === 0) {
      return res.status(404).json({ status: 'error', message: 'Mock interview session not found.' });
    }
    const session = sessionRes.rows[0];

    if (session.status !== 'in_progress') {
      return res.status(409).json({
        status: 'error',
        message: 'This interview session has already ended.',
      });
    }

    // 2. Verify active unanswered turn
    const questionsRes = await db.query(
      `SELECT * FROM mock_questions
       WHERE session_id = $1 AND user_id = $2
       ORDER BY turn_number ASC`,
      [sessionId, userId]
    );
    const allQuestions = questionsRes.rows;
    const activeQuestion = allQuestions.find((q) => q.turn_number === session.current_turn);

    if (!activeQuestion || activeQuestion.answered_at) {
      return res.status(409).json({
        status: 'error',
        message: 'Active question has already been answered.',
      });
    }
    if (question_id && Number(question_id) !== activeQuestion.id) {
      return res.status(409).json({
        status: 'error',
        message: 'Submitted question does not match the current active turn.',
      });
    }

    const safeSeconds = Math.max(0, Math.min(3600, parseInt(time_spent_seconds, 10) || 0));

    // 3. Evaluate answer via Gemini AI (outside DB transaction)
    const evalResult = await evaluateInterviewAnswer({
      targetRole: session.target_role,
      companyStyle: session.company_style,
      interviewType: session.interview_type,
      difficulty: session.difficulty,
      questionText: activeQuestion.question_text,
      category: activeQuestion.category,
      expectedKeyPoints: activeQuestion.expected_key_points || [],
      userAnswer: skipped ? '' : cleanAnswer,
      isSkipped: skipped,
    });

    const updatedActiveTurn = {
      ...activeQuestion,
      user_answer: skipped ? null : cleanAnswer,
      time_spent_seconds: safeSeconds,
      is_skipped: skipped,
      clarity_score: evalResult.clarity_score,
      correctness_score: evalResult.correctness_score,
      depth_score: evalResult.depth_score,
      overall_question_score: evalResult.overall_question_score,
      evaluation: evalResult,
      answered_at: new Date().toISOString(),
    };

    const fullHistory = allQuestions.map((q) => (q.id === activeQuestion.id ? updatedActiveTurn : q));
    const isFinalTurn = activeQuestion.turn_number >= session.total_questions;

    // 4. Either generate next adaptive question OR synthesize final debrief
    let nextQData = null;
    let debriefData = null;

    if (!isFinalTurn) {
      const resumeObj = session.resume_id
        ? await loadOptionalResume(userId, session.resume_id).catch(() => ({ resumeSummary: '' }))
        : { resumeSummary: '' };

      nextQData = await generateInterviewQuestion({
        targetRole: session.target_role,
        companyStyle: session.company_style,
        interviewType: session.interview_type,
        difficulty: session.difficulty,
        turnNumber: activeQuestion.turn_number + 1,
        totalQuestions: session.total_questions,
        resumeSummary: resumeObj.resumeSummary,
        history: fullHistory,
      });
    } else {
      debriefData = await generateSessionDebrief({
        targetRole: session.target_role,
        companyStyle: session.company_style,
        interviewType: session.interview_type,
        difficulty: session.difficulty,
        questionsAndAnswers: fullHistory,
      });
    }

    // 5. Commit all state transitions atomically
    const { evaluatedQuestion, nextQuestion, updatedSession } = await withTransaction(async (client) => {
      const evalUpdate = await client.query(
        `UPDATE mock_questions
         SET user_answer = $1,
             time_spent_seconds = $2,
             is_skipped = $3,
             clarity_score = $4,
             correctness_score = $5,
             depth_score = $6,
             overall_question_score = $7,
             evaluation = $8,
             answered_at = CURRENT_TIMESTAMP
         WHERE id = $9 AND user_id = $10
         RETURNING *`,
        [
          skipped ? null : cleanAnswer,
          safeSeconds,
          skipped,
          evalResult.clarity_score,
          evalResult.correctness_score,
          evalResult.depth_score,
          evalResult.overall_question_score,
          JSON.stringify(evalResult),
          activeQuestion.id,
          userId,
        ]
      );

      let insertedNext = null;
      let sessionUpdateRes;

      if (!isFinalTurn) {
        const nextTurnNum = activeQuestion.turn_number + 1;
        const nextInsert = await client.query(
          `INSERT INTO mock_questions
             (session_id, user_id, turn_number, category, topic_tag, question_text, interviewer_intent, expected_key_points)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           RETURNING *`,
          [
            sessionId,
            userId,
            nextTurnNum,
            nextQData.category,
            nextQData.topic_tag,
            nextQData.question_text,
            nextQData.interviewer_intent,
            JSON.stringify(nextQData.expected_key_points || []),
          ]
        );
        insertedNext = nextInsert.rows[0];

        sessionUpdateRes = await client.query(
          `UPDATE mock_sessions
           SET current_turn = $1, updated_at = CURRENT_TIMESTAMP
           WHERE id = $2 AND user_id = $3
           RETURNING *`,
          [nextTurnNum, sessionId, userId]
        );
      } else {
        sessionUpdateRes = await client.query(
          `UPDATE mock_sessions
           SET status = 'completed',
               overall_score = $1,
               verdict = $2,
               final_summary = $3,
               completed_at = CURRENT_TIMESTAMP,
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $4 AND user_id = $5
           RETURNING *`,
          [
            debriefData.overall_score,
            debriefData.verdict,
            JSON.stringify(debriefData),
            sessionId,
            userId,
          ]
        );
      }

      return {
        evaluatedQuestion: evalUpdate.rows[0],
        nextQuestion: insertedNext,
        updatedSession: sessionUpdateRes.rows[0],
      };
    });

    return res.status(200).json({
      status: 'success',
      completed: isFinalTurn,
      evaluatedQuestion,
      nextQuestion,
      session: updatedSession,
    });
  } catch (err) {
    next(err);
  }
};

// ─── COMPLETE SESSION EARLY ───────────────────────────────────────────────────
const completeSessionEarly = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const sessionId = parsePositiveId(req.params.id);
    if (!sessionId) {
      return res.status(400).json({ status: 'error', message: 'Invalid session ID.' });
    }

    const sessionRes = await db.query(
      `SELECT * FROM mock_sessions WHERE id = $1 AND user_id = $2`,
      [sessionId, userId]
    );
    if (sessionRes.rows.length === 0) {
      return res.status(404).json({ status: 'error', message: 'Session not found.' });
    }
    const session = sessionRes.rows[0];
    if (session.status !== 'in_progress') {
      return res.status(400).json({ status: 'error', message: 'Session is already closed.' });
    }

    const questionsRes = await db.query(
      `SELECT * FROM mock_questions
       WHERE session_id = $1 AND user_id = $2
       ORDER BY turn_number ASC`,
      [sessionId, userId]
    );
    const answeredQuestions = questionsRes.rows.filter((q) => q.answered_at !== null);

    if (answeredQuestions.length === 0) {
      const abandoned = await db.query(
        `UPDATE mock_sessions
         SET status = 'abandoned', completed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
         WHERE id = $1 AND user_id = $2
         RETURNING *`,
        [sessionId, userId]
      );
      return res.status(200).json({
        status: 'success',
        message: 'Session ended with no answered questions.',
        session: abandoned.rows[0],
        questions: [],
      });
    }

    const debriefData = await generateSessionDebrief({
      targetRole: session.target_role,
      companyStyle: session.company_style,
      interviewType: session.interview_type,
      difficulty: session.difficulty,
      questionsAndAnswers: answeredQuestions,
    });

    const updatedSession = await withTransaction(async (client) => {
      // Remove trailing unanswered prompt so debrief transcript only contains completed turns
      await client.query(
        `DELETE FROM mock_questions WHERE session_id = $1 AND user_id = $2 AND answered_at IS NULL`,
        [sessionId, userId]
      );

      const resUp = await client.query(
        `UPDATE mock_sessions
         SET status = 'completed',
             overall_score = $1,
             verdict = $2,
             final_summary = $3,
             completed_at = CURRENT_TIMESTAMP,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $4 AND user_id = $5
         RETURNING *`,
        [
          debriefData.overall_score,
          debriefData.verdict,
          JSON.stringify(debriefData),
          sessionId,
          userId,
        ]
      );
      return resUp.rows[0];
    });

    return res.status(200).json({
      status: 'success',
      message: 'Session completed and graded.',
      session: updatedSession,
      questions: answeredQuestions,
    });
  } catch (err) {
    next(err);
  }
};

// ─── DELETE SESSION ───────────────────────────────────────────────────────────
const deleteSession = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const sessionId = parsePositiveId(req.params.id);
    if (!sessionId) {
      return res.status(400).json({ status: 'error', message: 'Invalid session ID.' });
    }

    const result = await db.query(
      `DELETE FROM mock_sessions WHERE id = $1 AND user_id = $2 RETURNING id`,
      [sessionId, userId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ status: 'error', message: 'Session not found.' });
    }

    return res.status(200).json({ status: 'success', message: 'Mock interview session deleted.' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createSession,
  getAllSessions,
  getSessionById,
  submitAnswer,
  completeSessionEarly,
  deleteSession,
};
