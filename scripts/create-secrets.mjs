import { readFile, writeFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
const file = new URL('../.dev.vars', import.meta.url);
let text;
try { text = await readFile(file, 'utf8'); } catch { text = await readFile(new URL('../.dev.vars.example', import.meta.url), 'utf8'); }
for (const name of ['AUTH_SECRET', 'JOB_SECRET', 'INTEGRATION_SECRET']) {
  const pattern = new RegExp('^' + name + '=(.*)$', 'm');
  const value = text.match(pattern)?.[1]?.trim();
  if (!value) text = pattern.test(text) ? text.replace(pattern, name + '=' + randomBytes(32).toString('hex')) : text + '\n' + name + '=' + randomBytes(32).toString('hex');
}
await writeFile(file, text, { mode: 0o600 });
console.log('.dev.vars prepared. Existing nonempty secrets preserved; no secret values printed.');
