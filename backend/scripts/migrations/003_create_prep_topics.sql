-- Migration: 003_create_prep_topics
-- Description: Creates the preparation tracker table
--
-- Design decisions:
--   - category groups topics (DSA, System Design, Behavioural, etc.)
--   - confidence_level 1-5 scale → used in Analytics radar chart later (Phase 7)
--   - is_completed boolean → quick filter for "what's left"
--   - revision_count tracks how many times user has revised a topic

CREATE TABLE IF NOT EXISTS prep_topics (
  id               SERIAL PRIMARY KEY,
  user_id          INTEGER NOT NULL
                     REFERENCES users(id) ON DELETE CASCADE,
  topic_name       VARCHAR(200) NOT NULL,
  category         VARCHAR(100) NOT NULL DEFAULT 'DSA'
                     CHECK (category IN (
                       'DSA',             -- Data Structures & Algorithms
                       'System Design',   -- HLD/LLD
                       'Behavioural',     -- HR/STAR questions
                       'Core CS',         -- OS, DBMS, Networks, OOP
                       'Language',        -- JS, Python, Java specifics
                       'Other'
                     )),
  confidence_level INTEGER DEFAULT 1
                     CHECK (confidence_level BETWEEN 1 AND 5),  -- 1=weak, 5=strong
  is_completed     BOOLEAN DEFAULT FALSE,
  revision_count   INTEGER DEFAULT 0,     -- Incremented each time user marks revised
  notes            TEXT,
  created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Index: Filter by user + category or completion status are the most common queries
CREATE INDEX IF NOT EXISTS idx_prep_topics_user_id  ON prep_topics(user_id);
CREATE INDEX IF NOT EXISTS idx_prep_topics_category ON prep_topics(category);
