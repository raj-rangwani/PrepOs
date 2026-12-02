-- Migration: 004_create_resume_uploads
-- Description: Resume Vault — stores uploaded resumes + Gemini AI analysis
--
-- Design decisions:
--   - analysis JSONB: stores structured Gemini response (skills, score, gaps, etc.)
--     JSONB allows fast indexed lookups later (e.g. WHERE analysis->>'ats_score' > '70')
--   - file_path stores relative path under uploads/ directory
--   - One user can have multiple resumes (different versions/tailored for roles)
--   - is_primary: marks the "default" resume for a user (used in mock interview phase)

CREATE TABLE IF NOT EXISTS resume_uploads (
  id            SERIAL PRIMARY KEY,
  user_id       INTEGER NOT NULL
                  REFERENCES users(id) ON DELETE CASCADE,
  original_name VARCHAR(255) NOT NULL,       -- Original file name user uploaded
  stored_name   VARCHAR(255) NOT NULL,       -- UUID-based name on disk (no collisions)
  file_path     TEXT NOT NULL,               -- Relative path: uploads/resumes/<stored_name>
  file_size     INTEGER NOT NULL,            -- In bytes (for display & quota checks)
  mime_type     VARCHAR(100) NOT NULL,       -- application/pdf
  raw_text      TEXT,                        -- Extracted text via pdf-parse
  analysis      JSONB,                       -- Gemini AI structured analysis result
  is_primary    BOOLEAN DEFAULT FALSE,       -- Is this the user's main resume?
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Only one primary resume per user (enforced at app level, indexed for fast lookup)
CREATE INDEX IF NOT EXISTS idx_resume_uploads_user_id ON resume_uploads(user_id);

-- Partial index: fast lookup for the primary resume per user
CREATE INDEX IF NOT EXISTS idx_resume_uploads_primary
  ON resume_uploads(user_id) WHERE is_primary = TRUE;
