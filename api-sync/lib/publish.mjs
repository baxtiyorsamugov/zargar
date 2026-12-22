// Что и куда записывается после сборки каталога: открытая часть — в data/ сайта, товары vip_only — в закрытую папку.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export function writeAtomic(path, data) {
  writeFileSync(path + ".tmp", data);
  renameSync(path + ".tmp", path);
}
// Для браузера — только поля, которые использует сайт (каталог 5+ тыс. товаров, файл должен быть лёгким)
export const slimProduct = (p) => ({
  id: p.id, article: p.article, name: p.name, product_type: p.product_type, cat: p.cat, metal: p.metal,
  probe: p.probe, w: p.w, price: p.price, stock: p.stock, inStock: p.inStock, set_id: p.set_id,
  isNew: p.isNew, isBestseller: p.isBestseller, image: p.image,
  priceMax: p.priceMax, preorderPrice: p.preorderPrice, priority: p.priority,
  // размер: { value, size_id, stock, v: [[вес, остаток, цена], …] } — компактно, каталог 5+ тыс. товаров
  sizes: p.sizes && p.sizes.map((s) => ({ value: s.value, size_id: s.size_id, stock: s.stock, v: s.variants.map((x) => [x.weight, x.stock, x.price]) })),
  v: p.variants && p.variants.map((x) => [x.weight, x.stock, x.price]),
  range: p.sizeRange || undefined, // размерный ряд [от, до] — для предзаказа
});
export const readState = (dir) => { const f = join(dir, "_state.json"); return existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : {}; };
// В 1С сняли или поставили vip_only: уже скачанное фото переезжает в другую папку, чтобы по старой ссылке не открывалось.
export function movePhotos(products, from, to) {
  const moving = products.filter((p) => existsSync(join(from, `${p.id}.jpg`)));
  if (!moving.length) return 0;
  mkdirSync(to, { recursive: true });
  const a = readState(from), b = readState(to);
  for (const { id } of moving) {
    renameSync(join(from, `${id}.jpg`), join(to, `${id}.jpg`));
    if (a[id]) { b[id] = a[id]; delete a[id]; }
  }
  writeAtomic(join(to, "_state.json"), JSON.stringify(b, null, 1));
  writeAtomic(join(from, "_state.json"), JSON.stringify(a, null, 1));
  return moving.length;
}
export function writeCatalogs({ vipProducts, ...catalog }, outDir, vipDir) {
  mkdirSync(outDir, { recursive: true });
  // сначала закрытая часть: если запись оборвётся, VIP-товар в худшем случае пропадёт до следующей выгрузки, но не откроется всем
  if (vipDir) {
    mkdirSync(vipDir, { recursive: true, mode: 0o700 });
    writeAtomic(join(vipDir, "catalog.json"), JSON.stringify({ generated_at: catalog.generated_at, products: vipProducts, slim: vipProducts.map(slimProduct) }));
  }
  writeAtomic(join(outDir, "catalog.json"), JSON.stringify(catalog, null, 1));
  // Для статического фронтенда без сборки: <script src="data/catalog.js"> перед core.js
  writeAtomic(join(outDir, "catalog.js"), `window.SZ_CATALOG = ${JSON.stringify({ snapshot_at: catalog.snapshot_at, products: catalog.products.map(slimProduct) })};\n`);
}
