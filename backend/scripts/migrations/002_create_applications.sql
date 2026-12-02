-- Migration: 002_create_applications
-- Description: Creates the job applications tracker table
--
-- Design decisions:
--   - status uses CHECK constraint → DB enforces only valid values, not just app code
--   - user_id FK → ON DELETE CASCADE means if a user is deleted, their apps are too
--   - applied_date is nullable → user might add a job they're about to apply for

CREATE TABLE IF NOT EXISTS applications (
  id            SERIAL PRIMARY KEY,
  user_id       INTEGER NOT NULL
                  REFERENCES users(id) ON DELETE CASCADE,  -- FK: owner of this record
  company_name  VARCHAR(150) NOT NULL,
  role          VARCHAR(150) NOT NULL,
  status        VARCHAR(30) NOT NULL DEFAULT 'bookmarked'
                  CHECK (status IN (
                    'bookmarked',    -- Saved, not yet applied
                    'applied',       -- Application submitted
                    'oa',            -- Online Assessment received
                    'interview',     -- Interview scheduled/ongoing
                    'offer',         -- Got the offer!
                    'rejected',      -- Rejected
                    'withdrawn'      -- Withdrew application
                  )),
  job_url       TEXT,                                       -- Link to the job posting
  applied_date  DATE,                                       -- NULL if not applied yet
  notes         TEXT,                                       -- Free-form notes
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Index: Most queries will filter by user_id + status (Kanban columns)
CREATE INDEX IF NOT EXISTS idx_applications_user_id ON applications(user_id);
CREATE INDEX IF NOT EXISTS idx_applications_status  ON applications(status);
