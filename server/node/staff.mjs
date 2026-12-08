// SOFIZAR — сотрудники админки из командной строки сервера (нужно для первого администратора).
//   node staff.mjs add --phone +998901234567 --name "Имя" --role admin
//   node staff.mjs list
//   node staff.mjs reset --phone +998901234567     (сбросить пароль: при входе задаст новый через SMS)
// Пароль здесь не задаётся и нигде не выводится: сотрудник сам ставит его при первом входе по коду из SMS.
import { createEnv } from './runtime.mjs';
import { normalizePhone } from '../security.mjs';
import { ROLES, audit } from '../admin.mjs';

const [command, ...rest] = process.argv.slice(2);
const arg = name => { const i = rest.indexOf('--' + name); return i >= 0 ? rest[i + 1] : undefined; };
const env = createEnv(), now = Math.floor(Date.now() / 1000);

if (command === 'add') {
  const phone = normalizePhone(arg('phone')), name = String(arg('name') || '').trim(), role = arg('role') || 'admin';
  if (!name || !ROLES.includes(role)) { console.error('Нужно: --name "Имя" и --role ' + ROLES.join('|')); process.exit(1); }
  const id = crypto.randomUUID();
  const row = await env.DB.prepare('INSERT INTO staff(id,phone,name,role,created_at,updated_at) VALUES (?,?,?,?,?,?) ON CONFLICT(phone) DO NOTHING RETURNING id')
    .bind(id, phone, name, role, now, now).first();
  if (!row) { console.error('Сотрудник с этим номером уже есть'); process.exit(1); }
  await audit(env, null, 'staff_created_cli', 'staff:' + id, { name, role }, now);
  console.log(`Добавлен: ${name}, ${role}, ${phone}. Первый вход: sofizar.uz/admin — номер без пароля, код из SMS, свой пароль. Дальше — номер и пароль.`);
} else if (command === 'list') {
  const { results } = await env.DB.prepare('SELECT name,phone,role,active,password_hash IS NOT NULL AS has_password FROM staff ORDER BY created_at').all();
  for (const s of results) console.log(`${s.active ? '+' : '-'} ${s.role.padEnd(8)} ${s.phone}  ${s.name}${s.has_password ? '' : '  (пароль ещё не задан)'}`);
} else if (command === 'reset') {
  const phone = normalizePhone(arg('phone'));
  const row = await env.DB.prepare('UPDATE staff SET password_hash=NULL,updated_at=? WHERE phone=? RETURNING id').bind(now, phone).first();
  if (!row) { console.error('Нет такого сотрудника'); process.exit(1); }
  await env.DB.prepare('DELETE FROM staff_sessions WHERE staff_id=?').bind(row.id).run();
  await audit(env, null, 'staff_reset_cli', 'staff:' + row.id, {}, now);
  console.log('Пароль сброшен, сессии закрыты.');
} else {
  console.log('Команды: add --phone --name --role | list | reset --phone');
}
