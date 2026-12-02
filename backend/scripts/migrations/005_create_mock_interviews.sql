-- Migration: 005_create_mock_interviews
-- Description: Creates mock_sessions and mock_questions tables for Phase 6 (AI Mock Interview Engine)
--
-- Relational Hierarchy:
--   users (1) ➔ mock_sessions (N) ➔ mock_questions (N)
--
-- Design decisions:
--   - resume_id references resume_uploads(id) ON DELETE SET NULL so deleting a resume
--     doesn't wipe historical interview scores.
--   - CHECK constraints enforce valid interview tracks, difficulties, statuses, and score ranges at DB level.
--   - UNIQUE(session_id, turn_number) guards against duplicate turn creation on double-submit.
--   - evaluation & final_summary use JSONB for structured AI feedback without rigid column explosion.

CREATE TABLE IF NOT EXISTS mock_sessions (
  id              SERIAL PRIMARY KEY,
  user_id         INTEGER NOT NULL
                    REFERENCES users(id) ON DELETE CASCADE,
  resume_id       INTEGER
                    REFERENCES resume_uploads(id) ON DELETE SET NULL,
  target_role     VARCHAR(150) NOT NULL DEFAULT 'Software Engineer (SDE-1)',
  company_style   VARCHAR(100) NOT NULL DEFAULT 'Product-Based / FAANG',
  interview_type  VARCHAR(40) NOT NULL DEFAULT 'mixed'
                    CHECK (interview_type IN (
                      'dsa',
                      'system_design',
                      'behavioral',
                      'core_cs',
                      'resume_deep_dive',
                      'mixed'
                    )),
  difficulty      VARCHAR(20) NOT NULL DEFAULT 'medium'
                    CHECK (difficulty IN ('easy', 'medium', 'hard')),
  total_questions INTEGER NOT NULL DEFAULT 5
                    CHECK (total_questions BETWEEN 1 AND 12),
  current_turn    INTEGER NOT NULL DEFAULT 1
                    CHECK (current_turn >= 1),
  status          VARCHAR(20) NOT NULL DEFAULT 'in_progress'
                    CHECK (status IN ('in_progress', 'completed', 'abandoned')),
  overall_score   INTEGER
                    CHECK (overall_score BETWEEN 0 AND 100),
  verdict         VARCHAR(40),
  final_summary   JSONB,
  started_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at    TIMESTAMP,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS mock_questions (
  id                     SERIAL PRIMARY KEY,
  session_id             INTEGER NOT NULL
                           REFERENCES mock_sessions(id) ON DELETE CASCADE,
  user_id                INTEGER NOT NULL
                           REFERENCES users(id) ON DELETE CASCADE,
  turn_number            INTEGER NOT NULL
                           CHECK (turn_number >= 1),
  category               VARCHAR(60) NOT NULL DEFAULT 'Technical',
  topic_tag              VARCHAR(80),
  question_text          TEXT NOT NULL,
  interviewer_intent     TEXT,
  expected_key_points    JSONB,
  user_answer            TEXT,
  time_spent_seconds     INTEGER DEFAULT 0,
  is_skipped             BOOLEAN DEFAULT FALSE,
  clarity_score          INTEGER
                           CHECK (clarity_score BETWEEN 1 AND 10),
  correctness_score      INTEGER
                           CHECK (correctness_score BETWEEN 1 AND 10),
  depth_score            INTEGER
                           CHECK (depth_score BETWEEN 1 AND 10),
  overall_question_score INTEGER
                           CHECK (overall_question_score BETWEEN 0 AND 100),
  evaluation             JSONB,
  answered_at            TIMESTAMP,
  created_at             TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (session_id, turn_number)
);

CREATE INDEX IF NOT EXISTS idx_mock_sessions_user_id ON mock_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_mock_sessions_status  ON mock_sessions(user_id, status);
CREATE INDEX IF NOT EXISTS idx_mock_questions_session ON mock_questions(session_id, turn_number);
CREATE INDEX IF NOT EXISTS idx_mock_questions_user_id ON mock_questions(user_id);
