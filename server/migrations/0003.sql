-- Админ-панель, этап 2: посещаемость (без IP), баннеры, загруженные картинки.
CREATE TABLE IF NOT EXISTS visits (
  day TEXT NOT NULL, vid TEXT NOT NULL, views INTEGER NOT NULL DEFAULT 1,
  device TEXT NOT NULL DEFAULT '', source TEXT NOT NULL DEFAULT '', region TEXT NOT NULL DEFAULT '',
  first_at INTEGER NOT NULL, PRIMARY KEY (day, vid)
);
CREATE TABLE IF NOT EXISTS banners (
  id TEXT PRIMARY KEY, slot TEXT NOT NULL CHECK (slot IN ('hero','strip','category')), category TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL DEFAULT '{}', langs TEXT NOT NULL DEFAULT '["uz","ru","en"]', link TEXT NOT NULL DEFAULT '',
  image_desktop TEXT NOT NULL DEFAULT '', image_mobile TEXT NOT NULL DEFAULT '',
  starts_at INTEGER, ends_at INTEGER, active INTEGER NOT NULL DEFAULT 1, sort INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER
);
CREATE TABLE IF NOT EXISTS uploads (
  id TEXT PRIMARY KEY, path TEXT NOT NULL, type TEXT NOT NULL, size INTEGER NOT NULL,
  width INTEGER NOT NULL DEFAULT 0, height INTEGER NOT NULL DEFAULT 0, staff_id TEXT, created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS users_created ON users(created_at);
