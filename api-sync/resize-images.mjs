// Уменьшает фото товаров для сайта: до 800 px по большей стороне, JPEG q80, без EXIF (как resize_images.py).
// На хостинге нет Python — там работает эта версия на sharp (установлен в ~/sofizar-tools).
//   SHARP_DIR=~/sofizar-tools IMG_DIR=~/public_html/data/img node api-sync/resize-images.mjs
// Уже малые файлы пропускаются — можно запускать повторно.
import { readdir, rename, stat, unlink } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const MAX = 800;
const dir = process.env.IMG_DIR;
if (!dir) { console.error('IMG_DIR не задан'); process.exit(2); }
const require = createRequire(join(process.env.SHARP_DIR || process.cwd(), 'package.json'));
const sharp = require('sharp');
sharp.concurrency(1); // общий хостинг: одно ядро

let done = 0, small = 0, failed = 0, before = 0, after = 0;
for (const name of (await readdir(dir)).filter(n => n.endsWith('.jpg')).sort()) {
  const file = join(dir, name), tmp = file + '.tmp';
  try {
    const meta = await sharp(file).metadata();
    if (Math.max(meta.width || 0, meta.height || 0) <= MAX && !meta.orientation) { small++; continue; }
    const size0 = (await stat(file)).size;
    await sharp(file).rotate().resize(MAX, MAX, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 80, progressive: true, mozjpeg: true }).toFile(tmp);
    await rename(tmp, file);
    before += size0; after += (await stat(file)).size; done++;
  } catch (error) {
    failed++; console.error(`ошибка ${name}: ${error.message}`);
    await unlink(tmp).catch(() => {});
  }
}
const mb = n => (n / 1048576).toFixed(1) + ' МБ';
console.log(`фото: уменьшено ${done} (${mb(before)} -> ${mb(after)}), уже малые ${small}, ошибок ${failed}`);
process.exit(failed ? 1 : 0);
