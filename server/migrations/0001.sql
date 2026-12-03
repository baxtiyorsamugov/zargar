PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, phone TEXT NOT NULL UNIQUE,
  first_name TEXT NOT NULL DEFAULT '', last_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '', birthday TEXT NOT NULL DEFAULT '',
  language TEXT NOT NULL DEFAULT 'uz', onboarding_completed INTEGER NOT NULL DEFAULT 0,
  addresses TEXT NOT NULL DEFAULT '[]', created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  csrf TEXT NOT NULL, expires_at INTEGER NOT NULL, created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
CREATE TABLE IF NOT EXISTS otp_challenges (
  id TEXT PRIMARY KEY, phone TEXT NOT NULL, code_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0, sent INTEGER NOT NULL DEFAULT 0,
  consumed_at INTEGER, expires_at INTEGER NOT NULL, created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS otp_phone ON otp_challenges(phone, created_at);
CREATE TABLE IF NOT EXISTS rate_limits (key TEXT PRIMARY KEY, count INTEGER NOT NULL, expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY, number TEXT NOT NULL UNIQUE, user_id TEXT NOT NULL REFERENCES users(id),
  request_key TEXT NOT NULL, request_hash TEXT NOT NULL, language TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new', status_version INTEGER NOT NULL DEFAULT 0,
  receive TEXT NOT NULL, total INTEGER NOT NULL, delivery_fee INTEGER NOT NULL,
  customer TEXT NOT NULL, items TEXT NOT NULL, comment TEXT NOT NULL,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL,
  UNIQUE(user_id, request_key)
);
CREATE INDEX IF NOT EXISTS orders_user ON orders(user_id, created_at DESC);
CREATE TABLE IF NOT EXISTS order_parts (
  id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id), payload TEXT NOT NULL,
  submitted INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'new',
  source_version INTEGER NOT NULL DEFAULT 0, attempts INTEGER NOT NULL DEFAULT 0,
  next_attempt INTEGER NOT NULL DEFAULT 0, lease_until INTEGER NOT NULL DEFAULT 0,
  last_error TEXT, updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sms_outbox (
  id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id),
  phone TEXT NOT NULL, message TEXT NOT NULL, sequence INTEGER NOT NULL DEFAULT 0, state TEXT NOT NULL DEFAULT 'pending',
  attempts INTEGER NOT NULL DEFAULT 0, next_attempt INTEGER NOT NULL DEFAULT 0,
  lease_until INTEGER NOT NULL DEFAULT 0, provider_id TEXT, last_error TEXT,
  created_at INTEGER NOT NULL, sent_at INTEGER
);
CREATE INDEX IF NOT EXISTS sms_due ON sms_outbox(state, next_attempt);
CREATE TABLE IF NOT EXISTS integration_events (id TEXT PRIMARY KEY, created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS job_locks (name TEXT PRIMARY KEY, owner TEXT NOT NULL, expires_at INTEGER NOT NULL);
