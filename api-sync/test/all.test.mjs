import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { itemPrice, itemPriceTiyin } from "../lib/price.mjs";
import { buildCatalog, sizeFromSku, cleanName, catFromType, COLOR_TO_METAL } from "../lib/transform.mjs";
import { createClient } from "../lib/billing.mjs";

const FIX = join(dirname(fileURLToPath(import.meta.url)), "..", "fixtures");
const fx = (n) => JSON.parse(readFileSync(join(FIX, n + ".json"), "utf8")).items;

test("цена: пример из документа 950 000 × 2.915 = 2 769 250.00", () => {
  assert.equal(itemPrice(950000.0, 2.915), 2769250);
  assert.equal(itemPrice("950000.00", "2.915"), 2769250);
});

test("цена: округление до тийина, половина вверх", () => {
  assert.equal(itemPriceTiyin(18500.5, 2.4), 4440120);      // 44401.2
  assert.equal(itemPriceTiyin(1.005, 1), 101);              // 1.005 → 1.01 (float дал бы 1.00)
  assert.equal(itemPriceTiyin(0.1, 0.05), 1);               // 0.005 → 0.01
  assert.equal(itemPriceTiyin(0.1, 0.04), 0);               // 0.004 → 0.00
  assert.equal(itemPriceTiyin(1215000, 4.333), 526459500);  // 5 264 595.00
});

test("sku → размер", () => {
  assert.equal(sizeFromSku("11100082-19.5", "11100082"), "19.5");
  assert.equal(sizeFromSku("SZ-R-01245-17.0", "SZ-R-01245"), "17.0");
  assert.equal(sizeFromSku("SZ-E-01245", "SZ-E-01245"), null);
});

test("каталог из моков", () => {
  const c = buildCatalog({ categories: fx("categories"), sets: fx("sets"), products: fx("products"), prices: fx("prices"), stock: fx("stock") });
  const byArt = Object.fromEntries(c.products.map((p) => [p.article, p]));

  assert.equal(byArt["SZ-R-00001"], undefined, "is_active=false скрыт");
  assert.equal(byArt["SZ-R-00002"], undefined, "price_per_gram=0 скрыт");
  assert.equal(c.counts.hiddenInactive, 1);
  assert.equal(c.counts.hiddenNoPrice, 1);

  const ring = byArt["SZ-R-01245"];
  assert.equal(ring.price, 2769250);
  assert.equal(ring.metal, "white");
  assert.equal(ring.cat, "rings");
  assert.deepEqual(ring.sizes.map((s) => [s.value, s.stock]), [["16.5", 1], ["17.0", 2], ["17.5", 0], ["18.0", 1]]);
  assert.equal(ring.stock, 4);
  assert.ok(ring.set_id);

  assert.equal(byArt["SZ-E-01245"].sizes, null, "серьги без размера");
  assert.equal(byArt["SZ-E-01245"].stock, 3);
  assert.equal(byArt["SZ-N-01245"].image, null, "нет фото");
  assert.equal(byArt["11100082"].metal, "rose", "Красный → rose");
  assert.equal(byArt["SZ-S-00911"].metal, "silver", "925 → silver");
  assert.equal(byArt["SZ-B-00310"].inStock, false, "товар без остатка остаётся в каталоге");

  const codes = c.warnings.map((w) => w.code).sort();
  assert.deepEqual(codes, ["UNKNOWN_COLOR", "UNKNOWN_PRODUCT_TYPE"], "брошь: неизвестный тип и цвет");
});

test("клиент: Basic + X-API-Token, пагинация, различение 401", async () => {
  const calls = [];
  const pages = { 1: [{ id: 1 }, { id: 2 }], 2: [{ id: 3 }] };
  const fakeFetch = async (url, { headers }) => {
    calls.push({ url, headers });
    const u = new URL(url);
    if (u.pathname.endsWith("/bad-token")) return new Response(JSON.stringify({ error: { code: "UNAUTHORIZED", message: "token" } }), { status: 401 });
    if (u.pathname.endsWith("/bad-basic")) return new Response("", { status: 401 });
    const page = Number(u.searchParams.get("page"));
    return new Response(JSON.stringify({ page, limit: 2, total: 3, snapshot_at: "x", items: pages[page] || [] }), { status: 200 });
  };
  const api = createClient({ baseUrl: "http://h/v1/", user: "u", password: "p", token: "t" }, { minGapMs: 0, retries: 0, fetchImpl: fakeFetch });
  const r = await api.categories({ limit: 2 });
  assert.equal(r.items.length, 3);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].headers.Authorization, "Basic " + Buffer.from("u:p").toString("base64"));
  assert.equal(calls[0].headers["X-API-Token"], "t");
  assert.match(calls[0].url, /^http:\/\/h\/v1\/categories\?page=1&limit=2$/);
  await assert.rejects(api.raw.getJson("/bad-token"), /X-API-Token/);
  await assert.rejects(api.raw.getJson("/bad-basic"), /логин или пароль/);
});

test("реальные значения 1С: названия и типы", () => {
  assert.equal(cleanName("181001926 Кольцо (585,5)", "181001926"), "Кольцо");
  assert.equal(cleanName("Кольцо из белого золота", "SZ-1"), "Кольцо из белого золота");
  for (const [t, c] of [["Кольцо", "rings"], ["Кольцо обручальное", "rings"], ["Серьги", "earrings"], ["Подвеска", "pendants"], ["Кулон", "pendants"],
    ["Цепь руное плетение", "chains"], ["Браслет с размерами", "bracelets"], ["Браслет цеп. с размерами", "bracelets"], ["Брошь", null]])
    assert.equal(catFromType(t), c, t);
});

test("цвета 1С от 29.11: комбинированное золото", () => {
  assert.equal(COLOR_TO_METAL["красно белый"], "rose");
  assert.equal(COLOR_TO_METAL["желто белый"], "yellow");
  assert.equal(COLOR_TO_METAL["белый"], "white");
});

test("API v2: остатки по весу, цена позиции, «цена от», предзаказ, priority", () => {
  const G = "g1", I = "i1", S17 = "s17", S18 = "s18";
  const c = buildCatalog({
    categories: [], sets: [],
    prices: [{ id: G, name: "1", price_per_gram: 950000 }],
    products: [{ item_id: I, article: "SZ-1", name: "SZ-1 Кольцо (585,5)", product_type: "Кольцо", color: "Красный", fineness: 585,
      avg_weight: 3.15, price_group_id: G, is_active: true, is_new: false, is_bestseller: false, priority: 120, image_updated_at: null }],
    stock: [
      { item_id: I, size_id: S17, weight: 3.3, sku: "SZ-1-17.0", quantity: 2, price: 3135000 },
      { item_id: I, size_id: S17, weight: 3.2, sku: "SZ-1-17.0", quantity: 1, price: 3040000 },
      { item_id: I, size_id: S18, weight: 3.4, sku: "SZ-1-18.0", quantity: 0, price: 3230000 },
      { item_id: I, size_id: S18, weight: 0, sku: "SZ-1-18.0", quantity: 1, price: 0 },
    ],
  });
  const p = c.products[0];
  assert.equal(p.priority, 120);
  assert.equal(p.price, 3040000, "цена «от» — самая низкая среди изделий в наличии");
  assert.equal(p.priceMax, 3135000);
  assert.equal(p.preorderPrice, 2992500, "предзаказ: 950 000 × 3,15");
  assert.deepEqual(p.sizes.map((s) => [s.value, s.stock, s.variants.map((v) => [v.weight, v.stock, v.price])]),
    [["17.0", 3, [[3.2, 1, 3040000], [3.3, 2, 3135000]]], ["18.0", 0, [[3.4, 0, 3230000]]]]);
  assert.equal(p.stock, 3);
  assert.ok(c.warnings.some((w) => w.code === "NO_PRICE_POSITION"), "позиция с весом 0 не продаётся");
});

import { buildOrders, validateOrder, interpretResponse, sendOrders } from "../lib/orders.mjs";

const INFO = { id: "WEB-10045", customer: { name: "Иванова Анна", phone: "+998901234567" }, delivery: { method: "pickup" }, payment: { method: "cash", status: "unpaid" } };

test("заказы v2: смешанная корзина → два заказа, суммы как в документе 1С", () => {
  const orders = buildOrders([
    { item_id: "A", size_id: "s17", size: 17, weight: 3.3, quantity: 1, price: 3135000, type: "stock" },
    { item_id: "A", size_id: "s17", size: 17, weight: 3.3, quantity: 1, price: 3135000, type: "stock" }, // та же позиция → quantity 2
    { item_id: "A", size_id: "s17", size: 17, weight: 3.2, quantity: 1, price: 3040000, type: "stock" },
    { item_id: "B", size_id: "s18", size: 18, weight: null, quantity: 2, price: 2992500, type: "preorder" },
  ], INFO);
  assert.equal(orders.length, 2);
  const [st, pre] = orders;
  assert.equal(st.order_type, "stock"); assert.equal(st.order_id, "WEB-10045-S");
  assert.deepEqual(st.items, [
    { item_id: "A", size_id: "s17", quantity: 2, price: 3135000, weight: 3.3 },
    { item_id: "A", size_id: "s17", quantity: 1, price: 3040000, weight: 3.2 }]);
  assert.equal(st.total, 9310000, "пример из документа: 9 310 000,00");
  assert.equal(pre.order_type, "preorder"); assert.equal(pre.order_id, "WEB-10045-P");
  assert.equal(pre.total, 5985000, "пример из документа: 5 985 000,00");
  assert.ok(!("weight" in pre.items[0]), "в предзаказе weight не передаётся");
  assert.deepEqual(validateOrder(st), []); assert.deepEqual(validateOrder(pre), []);
});

test("заказы v2: копейки без ошибок float и проверка формата", () => {
  const [o] = buildOrders([{ item_id: "A", size_id: "", weight: 1.85, quantity: 3, price: 1956484.15, type: "stock" }], INFO);
  assert.equal(o.total, 5869452.45);
  assert.deepEqual(validateOrder(o), []);
  const bad = { ...o, order_id: "заказ 1", total: 1, items: [{ item_id: "A", quantity: 0, price: 0 }] };
  const e = validateOrder(bad).join(" | ");
  for (const s of ["order_id", "quantity", "price > 0", "weight", "total"]) assert.match(e, new RegExp(s));
});

test("заказы v2: разбор ответов 1С", () => {
  assert.deepEqual(interpretResponse(201, { duplicate: false }).ok, true);
  assert.equal(interpretResponse(200, { duplicate: true }).duplicate, true);
  const r = interpretResponse(409, { error: { code: "ITEMS_UNAVAILABLE", items: [
    { index: 1, reason: "price_changed", price: 3230000 }, { index: 0, reason: "out_of_stock", available: 1 }, { index: 2, reason: "not_published" }] } });
  assert.deepEqual(r.items.map((i) => i.action), ["reprice", "reduce", "remove"]);
  assert.equal(interpretResponse(503, null).retry, true);
});

test("заказы v2: отправка повторяет при сбое с тем же order_id", async () => {
  const seen = [];
  let n = 0;
  const client = { postOrder: async (o) => { seen.push(o.order_id); n++; if (n === 1) throw new Error("timeout"); return { status: 200, body: { order_id: o.order_id, duplicate: true, status: "accepted" } }; } };
  const orders = buildOrders([{ item_id: "A", size_id: "", weight: 2, quantity: 1, price: 100, type: "stock" }], INFO);
  const res = await sendOrders(client, orders);
  assert.deepEqual(seen, ["WEB-10045-S", "WEB-10045-S"]);
  assert.equal(res[0].result.ok, true); assert.equal(res[0].result.duplicate, true);
});

import { mkdtempSync, writeFileSync, mkdirSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { isVipOnly } from "../lib/transform.mjs";
import { writeCatalogs, movePhotos } from "../lib/publish.mjs";

test("vip_only: таблица 1С — кому показывать товар", () => {
  const base = fx("products").find((p) => p.article === "SZ-E-01245");
  const build = (is_active, vip_only) => buildCatalog({ products: [{ ...base, is_active, vip_only }], prices: fx("prices"), stock: fx("stock") });
  const where = (c) => [c.products.length, c.vipProducts.length];
  assert.deepEqual(where(build(true, false)), [1, 0], "всем");
  assert.deepEqual(where(build(true, true)), [0, 1], "только VIP");
  assert.deepEqual(where(build(false, false)), [0, 0], "никому");
  assert.deepEqual(where(build(false, true)), [0, 0], "никому");
  assert.deepEqual(where(build(true, undefined)), [1, 0], "старый ответ без поля");
  for (const yes of [true, 1, "true", "True"]) assert.equal(isVipOnly({ vip_only: yes }), true);
  for (const no of [false, 0, "false", "", null]) assert.equal(isVipOnly({ vip_only: no }), false);
});

test("vip_only: в открытых файлах сайта нет следов товара, фото переезжает туда и обратно", () => {
  const dir = mkdtempSync(join(tmpdir(), "sz-")), out = join(dir, "web"), vip = join(dir, "vip");
  try {
    const products = fx("products").map((p) => (p.article === "SZ-E-01245" ? { ...p, vip_only: true } : p)), id = products.find((p) => p.vip_only).item_id;
    const c = buildCatalog({ categories: fx("categories"), sets: fx("sets"), products, prices: fx("prices"), stock: fx("stock") });
    mkdirSync(join(out, "img"), { recursive: true });
    writeFileSync(join(out, "img", id + ".jpg"), "x"); writeFileSync(join(out, "img", "_state.json"), JSON.stringify({ [id]: "d" }));
    assert.equal(movePhotos(c.vipProducts, join(out, "img"), join(vip, "img")), 1);
    writeCatalogs(c, out, vip);
    for (const f of ["catalog.json", "catalog.js", "img/_state.json"]) { const text = readFileSync(join(out, f), "utf8"); assert.ok(!text.includes(id) && !text.includes("SZ-E-01245"), f); }
    assert.ok(!existsSync(join(out, "img", id + ".jpg")));
    const secret = JSON.parse(readFileSync(join(vip, "catalog.json"), "utf8"));
    assert.equal(secret.products[0].article, "SZ-E-01245"); assert.equal(secret.slim[0].image, "api/vip/image/" + id);
    assert.equal(movePhotos(c.vipProducts, join(vip, "img"), join(out, "img")), 1);
    assert.ok(existsSync(join(out, "img", id + ".jpg")));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
