-- Админ-панель, этап 3: видимость товаров, служебные значения, уведомления в Telegram, новые места для баннеров.
CREATE TABLE IF NOT EXISTS product_flags (
  product_id TEXT PRIMARY KEY, hidden INTEGER NOT NULL DEFAULT 0, pinned INTEGER NOT NULL DEFAULT 0,
  badge TEXT NOT NULL DEFAULT '' CHECK (badge IN ('','new','popular')), staff_id TEXT, updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS notify_outbox (
  id TEXT PRIMARY KEY, channel TEXT NOT NULL CHECK (channel IN ('orders','alerts')), text TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'pending', attempts INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, sent_at INTEGER
);
CREATE INDEX IF NOT EXISTS notify_due ON notify_outbox(state, created_at);
-- баннеры: добавляются места «всплывающее окно» и «между карточками каталога» (CHECK меняется только пересозданием таблицы)
CREATE TABLE banners_new (
  id TEXT PRIMARY KEY, slot TEXT NOT NULL CHECK (slot IN ('hero','strip','category','popup','listing')), category TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL DEFAULT '{}', langs TEXT NOT NULL DEFAULT '["uz","ru","en"]', link TEXT NOT NULL DEFAULT '',
  image_desktop TEXT NOT NULL DEFAULT '', image_mobile TEXT NOT NULL DEFAULT '',
  starts_at INTEGER, ends_at INTEGER, active INTEGER NOT NULL DEFAULT 1, sort INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER
);
INSERT INTO banners_new SELECT id,slot,category,content,langs,link,image_desktop,image_mobile,starts_at,ends_at,active,sort,created_at,updated_at,deleted_at FROM banners;
DROP TABLE banners;
ALTER TABLE banners_new RENAME TO banners;
