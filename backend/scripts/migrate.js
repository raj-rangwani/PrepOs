/**
 * migrate.js — Runs all SQL migration files in order
 * Usage: node scripts/migrate.js
 * Or via npm: npm run migrate
 *
 * How it works:
 * 1. Reads all .sql files from scripts/migrations/ folder
 * 2. Sorts them alphabetically (so 001_ runs before 002_)
 * 3. Executes each file against the connected PostgreSQL database
 * 4. If a migration fails, it stops immediately with an error
 */

require('dotenv').config(); // Load .env so DB credentials are available

const fs   = require('fs');
const path = require('path');
const { pool } = require('../src/config/db'); // Reuse existing DB pool

const MIGRATIONS_DIR = path.join(__dirname, 'migrations');

async function runMigrations() {
  console.log('🔄 Starting database migrations...\n');

  // Get all .sql files sorted alphabetically
  const files = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith('.sql'))
    .sort(); // "001_..." comes before "002_..." alphabetically

  if (files.length === 0) {
    console.log('⚠️  No migration files found in', MIGRATIONS_DIR);
    process.exit(0);
  }

  // Get a dedicated client from the pool for the transaction
  const client = await pool.connect();

  try {
    for (const file of files) {
      const filePath = path.join(MIGRATIONS_DIR, file);
      const sql = fs.readFileSync(filePath, 'utf8');

      console.log(`▶ Running migration: ${file}`);
      await client.query(sql);
      console.log(`✅ Done: ${file}\n`);
    }

    console.log('🎉 All migrations completed successfully!');
  } catch (err) {
    console.error('\n❌ Migration failed:', err.message);
    console.error('Fix the issue in the SQL file and re-run.');
    process.exit(1);
  } finally {
    // Always release the client back to the pool
    client.release();
    await pool.end(); // Close the pool so the script exits
  }
}

runMigrations();

