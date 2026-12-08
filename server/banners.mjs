// SOFIZAR — баннеры и реклама (ТЗ 1): места на сайте, языки, даты показа, порядок; картинки загружаются из админки.
import { fail, textField } from './security.mjs';

export const SLOTS = ['hero', 'strip', 'category', 'popup', 'listing'];
const CATEGORIES = ['', 'rings', 'earrings', 'bracelets', 'chains', 'pendants'];
const LANGS = ['uz', 'ru', 'en'];
const json = (v, d) => { try { return JSON.parse(v); } catch { return d; } };

const view = b => ({ id: b.id, slot: b.slot, category: b.category, content: json(b.content, {}), langs: json(b.langs, LANGS), link: b.link,
  imageDesktop: b.image_desktop, imageMobile: b.image_mobile, startsAt: b.starts_at, endsAt: b.ends_at, active: !!b.active, sort: b.sort, updatedAt: b.updated_at });

// для сайта: только то, что сейчас должно показываться
export async function publicBanners(env, now) {
  const { results } = await env.DB.prepare(`SELECT * FROM banners WHERE deleted_at IS NULL AND active=1
    AND (starts_at IS NULL OR starts_at<=?) AND (ends_at IS NULL OR ends_at>?) ORDER BY slot, sort, created_at`).bind(now, now).all();
  return { banners: results.map(b => { const v = view(b); delete v.active; delete v.startsAt; delete v.updatedAt; return v; }) };
}
export async function listBanners(env) {
  const { results } = await env.DB.prepare('SELECT * FROM banners WHERE deleted_at IS NULL ORDER BY slot, sort, created_at').all();
  return { banners: results.map(view) };
}
const imagePath = v => { const s = textField(v, 300, 'BANNER_INVALID'); if (s && !/^uploads\/[a-z0-9/_-]+\.(webp|jpe?g|png)$/i.test(s)) fail('BANNER_INVALID'); return s; };
const link = v => {
  const s = textField(v, 500, 'BANNER_INVALID');
  if (s && !/^(https:\/\/|\/|[a-z0-9-]+\.html)/i.test(s)) fail('BANNER_LINK_INVALID');
  return s;
};
const time = v => v == null || v === '' ? null : Number.isSafeInteger(v) && v > 0 ? v : fail('BANNER_INVALID');
export function bannerData(body) {
  if (!SLOTS.includes(body.slot)) fail('BANNER_INVALID');
  const category = body.slot === 'category' ? (CATEGORIES.includes(body.category) ? body.category : fail('BANNER_INVALID')) : '';
  const content = {};
  for (const l of LANGS) {
    const c = body.content?.[l] || {};
    content[l] = { title: textField(c.title, 120, 'BANNER_INVALID'), text: textField(c.text, 300, 'BANNER_INVALID'), button: textField(c.button, 40, 'BANNER_INVALID') };
  }
  const langs = Array.isArray(body.langs) ? LANGS.filter(l => body.langs.includes(l)) : LANGS;
  if (!langs.length) fail('BANNER_LANGS_REQUIRED');
  const d = { slot: body.slot, category, content, langs, link: link(body.link), imageDesktop: imagePath(body.imageDesktop), imageMobile: imagePath(body.imageMobile),
    startsAt: time(body.startsAt), endsAt: time(body.endsAt), active: body.active === false ? 0 : 1, sort: Number.isSafeInteger(body.sort) ? body.sort : 0 };
  if (d.slot !== 'strip' && !d.imageDesktop) fail('BANNER_IMAGE_REQUIRED');
  if (d.slot === 'strip' && !langs.some(l => content[l].text || content[l].title)) fail('BANNER_TEXT_REQUIRED');
  if (d.startsAt && d.endsAt && d.endsAt <= d.startsAt) fail('BANNER_DATES_INVALID');
  return d;
}
export async function saveBanner(env, id, body, now) {
  const d = bannerData(body), bid = id || crypto.randomUUID();
  if (id && !(await env.DB.prepare('SELECT id FROM banners WHERE id=? AND deleted_at IS NULL').bind(id).first())) fail('BANNER_NOT_FOUND', 404);
  await env.DB.prepare(`INSERT INTO banners(id,slot,category,content,langs,link,image_desktop,image_mobile,starts_at,ends_at,active,sort,created_at,updated_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET slot=excluded.slot,category=excluded.category,content=excluded.content,langs=excluded.langs,
    link=excluded.link,image_desktop=excluded.image_desktop,image_mobile=excluded.image_mobile,starts_at=excluded.starts_at,ends_at=excluded.ends_at,
    active=excluded.active,sort=excluded.sort,updated_at=excluded.updated_at`)
    .bind(bid, d.slot, d.category, JSON.stringify(d.content), JSON.stringify(d.langs), d.link, d.imageDesktop, d.imageMobile, d.startsAt, d.endsAt, d.active, d.sort, now, now).run();
  return { banner: view(await env.DB.prepare('SELECT * FROM banners WHERE id=?').bind(bid).first()) };
}

// загрузка картинки: браузер уже уменьшил и перевёл в WEBP/JPEG; сервер проверяет тип по первым байтам и размер
const SIGNATURES = [['image/webp', b => b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50, 'webp'],
  ['image/jpeg', b => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff, 'jpg'], ['image/png', b => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47, 'png']];
export async function uploadImage(env, request, staff, now) {
  if (!env.UPLOADS) fail('UPLOADS_UNAVAILABLE', 503);
  const length = Number(request.headers.get('content-length') || 0);
  if (length > 5 * 1024 * 1024) fail('UPLOAD_TOO_LARGE', 413);
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (!bytes.length || bytes.length > 5 * 1024 * 1024) fail('UPLOAD_TOO_LARGE', 413);
  const sig = SIGNATURES.find(([, test]) => test(bytes));
  if (!sig) fail('UPLOAD_TYPE', 415);
  const id = crypto.randomUUID(), path = `uploads/banners/${new Date(now * 1000).toISOString().slice(0, 7)}/${id}.${sig[2]}`;
  const width = Number(request.headers.get('x-image-width')) || 0, height = Number(request.headers.get('x-image-height')) || 0;
  await env.UPLOADS.put(path, bytes, sig[0]);
  await env.DB.prepare('INSERT INTO uploads(id,path,type,size,width,height,staff_id,created_at) VALUES (?,?,?,?,?,?,?,?)')
    .bind(id, path, sig[0], bytes.length, Math.min(width, 20000), Math.min(height, 20000), staff.id, now).run();
  return { upload: { id, path, type: sig[0], size: bytes.length, width, height } };
}
export async function listUploads(env) {
  const { results } = await env.DB.prepare('SELECT id,path,type,size,width,height,created_at FROM uploads ORDER BY created_at DESC LIMIT 200').all();
  return { uploads: results };
}
