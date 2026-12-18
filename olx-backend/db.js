import pg from 'pg';

const { Pool } = pg;

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.warn(
    'Warning: DATABASE_URL is not set. Set it in .env or Render environment variables to connect to Neon PostgreSQL.'
  );
}

const isLocalDb =
  connectionString &&
  (connectionString.includes('localhost') || connectionString.includes('127.0.0.1'));

export const pool = new Pool({
  connectionString,
  ssl: connectionString && !isLocalDb ? { rejectUnauthorized: false } : false,
  max: 10,
  idleTimeoutMillis: 20000,
  connectionTimeoutMillis: 15000,
});

pool.on('error', (err) => {
  console.error('Unexpected Postgres pool error (idle client):', err.message);
});

export async function query(text, params = []) {
  return pool.query(text, params);
}

export async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function initDatabase() {
  if (!connectionString) {
    throw new Error('DATABASE_URL environment variable is required.');
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT DEFAULT '',
      password_hash TEXT NOT NULL,
      created_at BIGINT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS listings (
      id SERIAL PRIMARY KEY,
      seller_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      condition TEXT NOT NULL,
      price DOUBLE PRECISION NOT NULL,
      location TEXT NOT NULL,
      description TEXT NOT NULL,
      featured BOOLEAN DEFAULT FALSE,
      created_at BIGINT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS listing_media (
      id SERIAL PRIMARY KEY,
      listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
      kind TEXT NOT NULL CHECK (kind IN ('image', 'video')),
      url TEXT NOT NULL,
      storage_key TEXT DEFAULT '',
      name TEXT NOT NULL,
      mime_type TEXT DEFAULT '',
      size_bytes INTEGER DEFAULT 0,
      duration REAL,
      sort_order INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS favorites (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
      created_at BIGINT NOT NULL,
      PRIMARY KEY (user_id, listing_id)
    );

    CREATE TABLE IF NOT EXISTS messages (
      id SERIAL PRIMARY KEY,
      listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
      sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      text TEXT NOT NULL,
      created_at BIGINT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_listings_category ON listings(category);
    CREATE INDEX IF NOT EXISTS idx_listings_created ON listings(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_media_listing ON listing_media(listing_id, sort_order);
    CREATE INDEX IF NOT EXISTS idx_messages_listing ON messages(listing_id, created_at);
  `);
}
