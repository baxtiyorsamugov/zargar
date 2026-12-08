// Пароли (PBKDF2-SHA256, своя соль у каждого) — общие для сотрудников и покупателей.
import { equal } from './security.mjs';
export const PBKDF2_ITERATIONS = 100000; // 100k — предел Cloudflare Workers
const hex = bytes => [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');
async function derive(password, saltHex, iterations) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const salt = new Uint8Array(saltHex.match(/../g).map(h => parseInt(h, 16)));
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256));
}
export async function hashPassword(password) {
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  return `pbkdf2$${PBKDF2_ITERATIONS}$${salt}$${await derive(password, salt, PBKDF2_ITERATIONS)}`;
}
export async function checkPassword(password, stored) {
  const [kind, iterations, salt, digest] = String(stored || '').split('$');
  if (kind !== 'pbkdf2' || !digest || typeof password !== 'string' || password.length > 200) return false;
  return equal(await derive(password, salt, Number(iterations)), digest);
}
