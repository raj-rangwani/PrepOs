const { Pool } = require('pg');

// Use DATABASE_URL in production (Render/AWS), fallback to local PG* variables in development
const pool = process.env.DATABASE_URL
  ? new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  })
  : new Pool({
    user: process.env.PGUSER || 'postgres',
    host: process.env.PGHOST || 'localhost',
    database: process.env.PGDATABASE || 'prepos',
    password: process.env.PGPASSWORD || 'postgres',
    port: parseInt(process.env.PGPORT, 10) || 5432,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  });

// Event listeners for monitoring pool activity
pool.on('connect', () => {
  // Useful for tracking active database handshakes in development
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle PostgreSQL client:', err);
  process.exit(-1);
});

/**
 * Standardized database query execution wrapper
 * @param {string} text - SQL Query with $1, $2 parameter placeholders
 * @param {Array} params - Query arguments array
 * @returns {Promise<import('pg').QueryResult>}
 */
const query = async (text, params) => {
  const start = Date.now();
  try {
    const res = await pool.query(text, params);
    const duration = Date.now() - start;
    if (process.env.NODE_ENV === 'development') {
      console.log('Executed query:', { text: text.trim().split('\n')[0], duration: `${duration}ms`, rows: res.rowCount });
    }
    return res;
  } catch (error) {
    console.error('Database query error:', { query: text, error: error.message });
    throw error;
  }
};

module.exports = {
  query,
  pool,
};
