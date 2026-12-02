-- Migration: 001_create_users
-- Description: Creates the users table for authentication
-- Run once during setup (npm run migrate will handle ordering)

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,                       -- Auto-increment unique ID
  name          VARCHAR(100) NOT NULL,                    -- User's display name
  email         VARCHAR(150) UNIQUE NOT NULL,             -- Must be unique across all users
  password_hash VARCHAR(255) NOT NULL,                    -- bcrypt hash of the password (never store plain text!)
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,      -- When user registered
  updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP       -- Last profile update
);

-- Index on email for fast login lookups (we always search by email)
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

