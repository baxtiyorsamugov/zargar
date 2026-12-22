// Сборка каталога для сайта из ответов /categories, /sets, /products, /prices, /stock.
import { itemPrice } from "./price.mjs";

// Тексты 1С → коды сайта (core.js: CATS, METALS). Реальные значения product_type (выгрузка 25.11.2026):
// «Кольцо», «Серьги», «Подвеска», «Цепь», «Цепь руное плетение», «Браслет с размерами», «Браслет цеп. с размерами».
// Сопоставляем по началу слова, чтобы новые варианты («Кольцо обручальное») не ломали сборку.
export const PRODUCT_TYPE_RULES = [
  [/^(кольц|печатк)/, "rings"],
  [/^(серьг|пусет|конго)/, "earrings"],
  [/^браслет/, "bracelets"],
  [/^(подвеск|кулон)/, "pendants"],
  [/^(цеп|колье|ожерель)/, "chains"],
];
export const catFromType = (t) => PRODUCT_TYPE_RULES.find(([re]) => re.test(norm(t)))?.[1] || null;
export const COLOR_TO_METAL = {
  "желтый": "yellow", "жёлтый": "yellow",
  "белый": "white",
  "красный": "rose", "розовый": "rose",
  // комбинированное золото (выгрузка 29.11.2026): на сайте относим к основному цвету, исходный цвет сохраняем в color
  "красно белый": "rose", "красно-белый": "rose",
  "желто белый": "yellow", "желто-белый": "yellow", "жёлто-белый": "yellow",
};

// «181001926 Кольцо (585,5)» → «Кольцо». Артикул и проба на сайте показываются отдельно.
export function cleanName(name, article) {
  let n = String(name || "").trim();
  if (article && n.startsWith(article)) n = n.slice(article.length).trim();
  n = n.replace(/\s*\([\d.,\s]+\)\s*$/, "").trim();
  return n || String(name || "").trim();
}

// Поле появилось 22.12.2026. Любое «да» считаем закрытым: лучше лишний раз скрыть, чем показать VIP-товар всем.
export const isVipOnly = (p) => ![undefined, null, false, 0, "", "0", "false"].includes(typeof p.vip_only === "string" ? p.vip_only.trim().toLowerCase() : p.vip_only);

const norm = (s) => String(s ?? "").trim().toLowerCase();

// sku = артикул + "-" + размер через точку: "SZ-R-01245-17.0". Без размера — только артикул.
export function sizeFromSku(sku, article) {
  if (!sku || !article || sku === article) return null;
  if (!sku.startsWith(article + "-")) return null;
  const v = sku.slice(article.length + 1);
  return /^\d+(\.\d+)?$/.test(v) ? v : null;
}

export function sizeRange(p) {
  if (p.size_min == null || p.size_max == null) return null;
  const min = Number(p.size_min), max = Number(p.size_max);
  return min > 0 && max >= min ? [min, max] : null;
}

export function buildCatalog({ categories = [], sets = [], products = [], prices = [], stock = [], snapshotAt = null }) {
  const warnings = [];
  const warn = (code, detail) => warnings.push({ code, ...detail });

  const catById = new Map(categories.map((c) => [c.id, c]));
  const priceById = new Map(prices.map((p) => [p.id, p]));
  const setByItem = new Map();
  for (const s of sets) for (const id of s.item_ids || []) {
    if (setByItem.has(id)) warn("ITEM_IN_TWO_SETS", { item_id: id, sets: [setByItem.get(id).id, s.id] });
    else setByItem.set(id, s);
  }
  const stockByItem = new Map();
  for (const row of stock) {
    if (!stockByItem.has(row.item_id)) stockByItem.set(row.item_id, []);
    stockByItem.get(row.item_id).push(row);
  }

  const out = [], vip = [];
  const hidden = { inactive: 0, noPrice: 0, noWeight: 0 };
  for (const p of products) {
    if (!p.is_active) { hidden.inactive++; continue; }
    const group = priceById.get(p.price_group_id);
    if (!group) { warn("NO_PRICE_GROUP", { item_id: p.item_id, article: p.article, price_group_id: p.price_group_id }); hidden.noPrice++; continue; }
    if (!(Number(group.price_per_gram) > 0)) { hidden.noPrice++; continue; } // 0 — цена не задана, продавать нельзя
    if (!(Number(p.avg_weight) > 0)) { warn("ZERO_WEIGHT", { item_id: p.item_id, article: p.article }); hidden.noWeight++; continue; } // цена = 0

    const cat = catFromType(p.product_type);
    if (!cat) warn("UNKNOWN_PRODUCT_TYPE", { item_id: p.item_id, product_type: p.product_type });
    let metal = Number(p.fineness) === 925 ? "silver" : COLOR_TO_METAL[norm(p.color)] || null;
    if (!metal) warn("UNKNOWN_COLOR", { item_id: p.item_id, color: p.color });

    // API v2: позиция остатка = товар + размер + вес, у каждой своя готовая цена.
    // В v1 веса и цены в строках нет — тогда позиция одна, цена по среднему весу.
    const rows = (stockByItem.get(p.item_id) || []).filter((r) => {
      if (r.weight !== undefined && !(Number(r.weight) > 0 && Number(r.price) > 0)) { warn("NO_PRICE_POSITION", { item_id: p.item_id, sku: r.sku }); return false; }
      return true;
    });
    const variant = (r) => ({ weight: r.weight !== undefined ? Number(r.weight) : null, stock: Number(r.quantity) || 0,
      price: r.price !== undefined ? Number(r.price) : itemPrice(group.price_per_gram, p.avg_weight) });
    const bySize = new Map();
    for (const r of rows.filter((r) => r.size_id)) {
      if (!bySize.has(r.size_id)) bySize.set(r.size_id, { size_id: r.size_id, sku: r.sku, value: sizeFromSku(r.sku, p.article), variants: [] });
      bySize.get(r.size_id).variants.push(variant(r));
    }
    const sizes = [...bySize.values()]
      .filter((s) => {
        if (s.value === null) warn("BAD_SKU", { item_id: p.item_id, sku: s.sku, article: p.article });
        return s.value !== null;
      })
      .map((s) => ({ ...s, variants: s.variants.sort((a, b) => (a.weight ?? 0) - (b.weight ?? 0)), stock: s.variants.reduce((n, v) => n + v.stock, 0) }))
      .sort((a, b) => Number(a.value) - Number(b.value));
    const noSize = rows.filter((r) => !r.size_id).map(variant).sort((a, b) => (a.weight ?? 0) - (b.weight ?? 0));
    const totalStock = sizes.reduce((n, s) => n + s.stock, 0) + noSize.reduce((n, v) => n + v.stock, 0);
    const available = [...sizes.flatMap((s) => s.variants), ...noSize].filter((v) => v.stock > 0);
    const preorderPrice = itemPrice(group.price_per_gram, p.avg_weight); // цена предзаказа: цена за грамм × средний вес

    const vipOnly = isVipOnly(p);
    (vipOnly ? vip : out).push({
      id: p.item_id,
      article: p.article,
      name: cleanName(p.name, p.article),
      name_1c: p.name,
      cat,
      category_id: p.category_id ?? null,
      category: catById.get(p.category_id)?.name ?? null,
      product_type: p.product_type,
      metal,
      color: p.color || "",
      probe: Number(p.fineness),
      w: Number(p.avg_weight),
      price_group_id: p.price_group_id,
      price_per_gram: Number(group.price_per_gram),
      // в наличии — самая низкая цена среди изделий в наличии («от …»), иначе — цена предзаказа
      price: available.length ? Math.min(...available.map((v) => v.price)) : preorderPrice,
      priceMax: available.length ? Math.max(...available.map((v) => v.price)) : preorderPrice,
      preorderPrice,
      currency: "UZS",
      sizes: sizes.length ? sizes : null,
      // размерный ряд из 1С (с 08.12.2026): на какие размеры изделие можно заказать; null — ряд не задан
      sizeRange: sizeRange(p),
      variants: noSize.length ? noSize : null, // позиции товара без размера
      stock: totalStock,
      inStock: totalStock > 0,
      priority: Number(p.priority) || 0,
      set_id: setByItem.get(p.item_id)?.id ?? null,
      isNew: !!p.is_new,
      isBestseller: !!p.is_bestseller,
      image: p.image_updated_at ? (vipOnly ? `api/vip/image/${p.item_id}` : `data/img/${p.item_id}.jpg`) : null,
      image_updated_at: p.image_updated_at ?? null,
      updated_at: p.updated_at,
    });
  }

  const vipIds = new Set(vip.map((p) => p.id));
  const ids = new Set(out.map((p) => p.id));
  const outSets = sets
    .map((s) => ({ id: s.id, name: s.name, item_ids: (s.item_ids || []).filter((id) => ids.has(id)) }))
    .filter((s) => s.item_ids.length > 1);

  return {
    generated_at: new Date().toISOString(),
    snapshot_at: snapshotAt,
    counts: { products: out.length, hiddenInactive: hidden.inactive, hiddenNoPrice: hidden.noPrice, hiddenNoWeight: hidden.noWeight, inStock: out.filter((p) => p.inStock).length },
    categories: categories.map((c) => ({ id: c.id, name: c.name })),
    sets: outSets,
    products: out,
    // только для VIP-клиентов: в открытые файлы сайта не попадают (lib/publish.mjs)
    vipProducts: vip,
    warnings: warnings.filter((w) => !vipIds.has(w.item_id)),
  };
}
