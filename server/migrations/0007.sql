-- Заказ только после оплаты: заказ ждёт онлайн-оплату (status='pay') и уходит в 1С, в Telegram и по SMS только после неё
ALTER TABLE orders ADD COLUMN paid_at INTEGER;
ALTER TABLE orders ADD COLUMN pay_until INTEGER;
ALTER TABLE orders ADD COLUMN payment_ref TEXT;
-- заказы, оформленные до онлайн-оплаты, уже переданы в 1С: считаем их отправленными (оплата при получении)
UPDATE orders SET paid_at=created_at WHERE paid_at IS NULL;
CREATE INDEX IF NOT EXISTS orders_pay_until ON orders(status, pay_until);
