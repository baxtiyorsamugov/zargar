// SOFIZAR — фоновые задачи на хостинге (вместо Cloudflare Cron Trigger).
// cron раз в 2 минуты: повтор отправки заказов в 1С, статусы, очередь SMS, чистка старых кодов/сессий.
// Работает напрямую с базой, без HTTP и без секрета в crontab.
import { tick } from '../jobs.mjs';
import { sendSms } from '../sms.mjs';
import { createEnv } from './runtime.mjs';

const env = createEnv();
try {
  const result = await tick(env, Math.floor(Date.now() / 1000), sendSms);
  if (process.argv.includes('--verbose')) console.log(JSON.stringify(result));
} catch (error) {
  // без данных заказов и номеров — только код ошибки
  console.error(new Date().toISOString(), 'SOFIZAR_TICK', error?.code || error?.message);
  process.exitCode = 1;
}
