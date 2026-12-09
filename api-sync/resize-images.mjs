// Уменьшает фото товаров для сайта: до 800 px по большей стороне, JPEG q80, без EXIF (как resize_images.py).
// На хостинге нет Python — там работает эта версия на sharp (установлен в ~/sofizar-tools).
//   SHARP_DIR=~/sofizar-tools IMG_DIR=~/public_html/data/img node api-sync/resize-images.mjs
// Уже малые файлы пропускаются — можно запускать повторно.
import { readFile, readdir, rename, stat, unlink } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const MAX = 800;
const dir = process.env.IMG_DIR;
if (!dir) { console.error('IMG_DIR не задан'); process.exit(2); }
const require = createRequire(join(process.env.SHARP_DIR || process.cwd(), 'package.json'));
const sharp = require('sharp');
sharp.concurrency(1); // общий хостинг: одно ядро

// 1С иногда отдаёт BMP с расширением .jpg (по 6+ МБ). libvips в sharp BMP не читает — разбираем сами:
// несжатый BMP 24/32 бит → сырые пиксели RGB → sharp.
function bmpToRaw(buf) {
  if (buf.length < 54 || buf[0] !== 0x42 || buf[1] !== 0x4d) return null;
  const offset = buf.readUInt32LE(10), width = buf.readInt32LE(18), rawHeight = buf.readInt32LE(22);
  const bpp = buf.readUInt16LE(28), compression = buf.readUInt32LE(30);
  if (width <= 0 || width > 20000 || !rawHeight || Math.abs(rawHeight) > 20000 || ![24, 32].includes(bpp) || ![0, 3].includes(compression)) throw new Error(`BMP ${bpp} бит, сжатие ${compression} не поддерживается`);
  const height = Math.abs(rawHeight), step = bpp / 8, stride = Math.ceil(width * step / 4) * 4;
  if (offset + stride * height > buf.length) throw new Error('BMP обрезан');
  const out = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y++) {
    const src = offset + (rawHeight > 0 ? height - 1 - y : y) * stride; // обычно строки снизу вверх
    for (let x = 0; x < width; x++) {
      const i = src + x * step, o = (y * width + x) * 3;
      out[o] = buf[i + 2]; out[o + 1] = buf[i + 1]; out[o + 2] = buf[i]; // BGR → RGB
    }
  }
  return { data: out, raw: { width, height, channels: 3 } };
}

let done = 0, small = 0, failed = 0, before = 0, after = 0;
for (const name of (await readdir(dir)).filter(n => n.endsWith('.jpg')).sort()) {
  const file = join(dir, name), tmp = file + '.tmp';
  try {
    const head = Buffer.alloc(2); const fh = await import('node:fs').then(fs => fs.promises.open(file, 'r'));
    await fh.read(head, 0, 2, 0); await fh.close();
    const bmp = head[0] === 0x42 && head[1] === 0x4d ? bmpToRaw(await readFile(file)) : null;
    if (!bmp) {
      const meta = await sharp(file).metadata();
      if (Math.max(meta.width || 0, meta.height || 0) <= MAX && !meta.orientation) { small++; continue; }
    }
    const size0 = (await stat(file)).size;
    await (bmp ? sharp(bmp.data, { raw: bmp.raw }) : sharp(file).rotate()).resize(MAX, MAX, { fit: 'inside', withoutEnlargement: true })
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
