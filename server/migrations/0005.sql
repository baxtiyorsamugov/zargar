-- API 1С v2 (08.12.2026): VIP-клиенты, номер документа и статус учётной базы по каждой части заказа
ALTER TABLE users ADD COLUMN vip_counterparty_id TEXT;
CREATE INDEX IF NOT EXISTS users_vip ON users(vip_counterparty_id);
ALTER TABLE order_parts ADD COLUMN billing_status TEXT;
ALTER TABLE order_parts ADD COLUMN document_number TEXT;
ALTER TABLE order_parts ADD COLUMN billing_message TEXT;
