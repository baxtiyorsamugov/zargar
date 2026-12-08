-- Админ-панель, этап 1: сотрудники, их вход, журнал действий, история заказа, мягкое удаление.
CREATE TABLE IF NOT EXISTS staff (
  id TEXT PRIMARY KEY, phone TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','operator','content')),
  password_hash TEXT, active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS staff_sessions (
  token_hash TEXT PRIMARY KEY, staff_id TEXT NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
  csrf TEXT NOT NULL, created_at INTEGER NOT NULL, last_seen INTEGER NOT NULL, expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS staff_sessions_staff ON staff_sessions(staff_id);
CREATE TABLE IF NOT EXISTS staff_challenges (
  id TEXT PRIMARY KEY, staff_id TEXT NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
  code_hash TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, consumed_at INTEGER,
  expires_at INTEGER NOT NULL, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS audit_log (
  id TEXT PRIMARY KEY, staff_id TEXT, action TEXT NOT NULL, target TEXT NOT NULL DEFAULT '',
  detail TEXT NOT NULL DEFAULT '{}', created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS audit_time ON audit_log(created_at DESC);
CREATE TABLE IF NOT EXISTS order_history (
  id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id), kind TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT '{}', staff_id TEXT, created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS order_history_order ON order_history(order_id, created_at);
ALTER TABLE orders ADD COLUMN deleted_at INTEGER;
ALTER TABLE orders ADD COLUMN deleted_by TEXT;
ALTER TABLE orders ADD COLUMN delete_reason TEXT;
ALTER TABLE orders ADD COLUMN problem_resolved_at INTEGER;
ALTER TABLE order_parts ADD COLUMN error_detail TEXT;
CREATE INDEX IF NOT EXISTS orders_created ON orders(created_at DESC);
