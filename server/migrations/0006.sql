-- Покупатели: вход по телефону и паролю после первого подтверждения по SMS, восстановление пароля — по SMS
ALTER TABLE users ADD COLUMN password_hash TEXT;
ALTER TABLE users ADD COLUMN password_set_at INTEGER;
-- как открыта сессия: sms / password / vip — пароль без старого можно задать только сразу после SMS
ALTER TABLE sessions ADD COLUMN via TEXT;
