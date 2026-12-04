import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { otpMessage, orderMessage, templateSignature } from '../server/sms.mjs';
import { STATUSES } from '../server/orders.mjs';

export { templateSignature };
export function desiredTemplates() {
  return [{ key: 'auth', text: otpMessage('123456') }, ...['uz', 'ru', 'en'].flatMap(lang => STATUSES.map(status => ({
    key: `${lang}:${status}`, text: orderMessage('SZ-261204-123456789012345', status, lang),
  })))];
}

async function main() {
  if (existsSync('.dev.vars')) process.loadEnvFile('.dev.vars');
  if (!process.env.ESKIZ_EMAIL || !process.env.ESKIZ_PASSWORD) throw new Error('ESKIZ_EMAIL and ESKIZ_PASSWORD are required');
  const form = new FormData(); form.set('email', process.env.ESKIZ_EMAIL); form.set('password', process.env.ESKIZ_PASSWORD);
  const login = await fetch('https://notify.eskiz.uz/api/auth/login', { method: 'POST', body: form, signal: AbortSignal.timeout(15000) });
  const auth = await login.json().catch(() => null);
  if (!login.ok || !auth?.data?.token) throw new Error(`Eskiz authentication failed (HTTP ${login.status})`);
  const headers = { Authorization: 'Bearer ' + auth.data.token };
  async function list() {
    const response = await fetch('https://notify.eskiz.uz/api/user/templates', { headers, signal: AbortSignal.timeout(15000) });
    const data = await response.json().catch(() => null);
    if (!response.ok || !Array.isArray(data?.result)) throw new Error(`Template lookup failed (HTTP ${response.status})`);
    return data.result;
  }
  const wanted = desiredTemplates(); let rows = await list();
  const find = item => rows.find(row => templateSignature(row.original_text) === templateSignature(item.text));
  if (process.argv.includes('--submit')) {
    for (const item of wanted) {
      if (find(item)) continue;
      const body = new FormData(); body.set('template', item.text);
      const response = await fetch('https://notify.eskiz.uz/api/user/template', { method: 'POST', headers, body, signal: AbortSignal.timeout(15000) });
      if (!response.ok) {
        const failure = await response.json().catch(() => null);
        const message = [failure?.data?.message, failure?.message, failure?.error].find(value => typeof value === 'string');
        const reason = message ? message.slice(0, 400) : 'No details supplied';
        throw new Error(`Template ${item.key} submission failed (HTTP ${response.status}): ${reason}. Re-run a read-only check before retrying`);
      }
      // Only safe metadata is printed. No tokens, passwords or SMS recipients are logged.
      console.log(JSON.stringify({ submitted: item.key }));
    }
    rows = await list();
  }
  const templates = wanted.map(item => { const row = find(item); return { key: item.key, id: row?.id || null, status: row?.status || 'missing' }; });
  console.log(JSON.stringify({ authenticated: true, otpApproved: templates[0].status === 'service', orderTemplatesApproved: templates.slice(1).every(row => row.status === 'service'), templates }, null, 2));
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
