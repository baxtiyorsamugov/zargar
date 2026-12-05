// SOFIZAR — точка доставки на карте (курьер). Как в интернет-магазинах: метка в центре карты,
// покупатель двигает карту, адрес подставляется сам; есть поиск адреса и «Моё местоположение».
// Карта: Leaflet + OpenStreetMap (без ключа). Адрес по точке и поиск: Nominatim (не чаще 1 запроса в секунду).
// Leaflet подгружается только когда покупатель выбрал «Курьер».
(function () {
  "use strict";
  const TASHKENT = [41.3111, 69.2797];
  // Доставка по всему Узбекистану — грубая граница страны; за её пределами предупреждаем, но не запрещаем
  const ZONE = { south: 37.1, north: 45.6, west: 55.9, east: 73.2 };
  const NOMINATIM = "https://nominatim.openstreetmap.org";
  const inZone = ({ lat, lng }) => lat >= ZONE.south && lat <= ZONE.north && lng >= ZONE.west && lng <= ZONE.east;

  let loading = null;
  function loadLeaflet() {
    if (window.L) return Promise.resolve(window.L);
    if (loading) return loading;
    loading = new Promise((resolve, reject) => {
      const css = document.createElement("link");
      css.rel = "stylesheet"; css.href = "assets/vendor/leaflet/leaflet.css";
      document.head.appendChild(css);
      const s = document.createElement("script");
      s.src = "assets/vendor/leaflet/leaflet.js";
      s.onload = () => resolve(window.L);
      s.onerror = () => { loading = null; reject(new Error("leaflet")); };
      document.head.appendChild(s);
    });
    return loading;
  }

  // Nominatim просит не чаще 1 запроса в секунду
  let lastCall = 0;
  async function nominatim(path, params, lang) {
    const wait = lastCall + 1100 - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    lastCall = Date.now();
    const url = new URL(NOMINATIM + path);
    Object.entries({ format: "jsonv2", "accept-language": lang, ...params }).forEach(([k, v]) => url.searchParams.set(k, v));
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error("geocoder " + res.status);
    return res.json();
  }

  // «Юнусабадский район, улица Амира Темура, 108» — коротко и понятно курьеру
  function formatAddress(a, fallback) {
    if (!a) return fallback || "";
    const street = [a.road || a.pedestrian || a.residential || a.neighbourhood, a.house_number].filter(Boolean).join(", ");
    const area = a.city_district || a.suburb || a.quarter || "";
    const city = a.city || a.town || a.village || "";
    return [city, area, street].filter(Boolean).filter((v, i, arr) => arr.indexOf(v) === i).join(", ") || fallback || "";
  }

  /**
   * mount(root, { lang, t, initial: {lat,lng}, onChange({ lat, lng, address, inZone }) })
   * root — контейнер с разметкой из cart.html (#addrMap, #addrSearch, #addrSearchList, #addrLocate, #addrZone).
   */
  async function mount(root, opts) {
    const L = await loadLeaflet();
    const box = root.querySelector("#addrMap");
    if (box._szMap) { box._szMap.invalidateSize(); return box._szMap; }
    const start = opts.initial && inRange(opts.initial) ? [opts.initial.lat, opts.initial.lng] : TASHKENT;
    const map = L.map(box, { zoomControl: true, attributionControl: true }).setView(start, opts.initial ? 17 : 12);
    box._szMap = map;
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
    }).addTo(map);

    const zoneNote = root.querySelector("#addrZone");
    let seq = 0, timer = null;
    async function update() {
      const c = map.getCenter(), point = { lat: +c.lat.toFixed(6), lng: +c.lng.toFixed(6) };
      const zone = inZone(point);
      zoneNote.hidden = zone;
      if (!zone) zoneNote.textContent = opts.t("mapOutOfZone");
      box.classList.add("is-busy");
      const my = ++seq;
      let address = "";
      try {
        const r = await nominatim("/reverse", { lat: point.lat, lon: point.lng, zoom: 18, addressdetails: 1 }, opts.lang);
        address = formatAddress(r.address, r.display_name);
      } catch { /* без адреса: покупатель впишет сам, координаты всё равно уйдут курьеру */ }
      if (my !== seq) return; // карту уже сдвинули дальше
      box.classList.remove("is-busy");
      opts.onChange({ ...point, address, inZone: zone });
    }
    // адрес ищем, когда карта остановилась (и не чаще раза в секунду — правило Nominatim)
    map.on("movestart", () => { clearTimeout(timer); box.classList.add("is-moving"); });
    map.on("moveend", () => { box.classList.remove("is-moving"); clearTimeout(timer); timer = setTimeout(update, 600); });
    if (opts.initial) update();

    // поиск адреса
    const form = root.querySelector("#addrSearch"), list = root.querySelector("#addrSearchList");
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const q = form.querySelector("input").value.trim();
      if (q.length < 3) return;
      list.hidden = false; list.innerHTML = `<li class="muted">${opts.t("mapSearching")}</li>`;
      try {
        const found = await nominatim("/search", { q, countrycodes: "uz", viewbox: "69.0,41.5,69.6,41.1", bounded: 0, limit: 6, addressdetails: 1 }, opts.lang);
        list.innerHTML = found.length
          ? found.map((f, i) => `<li><button type="button" data-i="${i}">${escapeHtml(formatAddress(f.address, f.display_name))}</button></li>`).join("")
          : `<li class="muted">${opts.t("mapNotFound")}</li>`;
        list.onclick = (ev) => {
          const b = ev.target.closest("button[data-i]"); if (!b) return;
          const f = found[+b.dataset.i];
          list.hidden = true;
          map.setView([+f.lat, +f.lon], 17);
        };
      } catch { list.innerHTML = `<li class="muted">${opts.t("mapError")}</li>`; }
    });

    // моё местоположение
    root.querySelector("#addrLocate").addEventListener("click", () => {
      if (!navigator.geolocation) return;
      const btn = root.querySelector("#addrLocate"); btn.disabled = true;
      navigator.geolocation.getCurrentPosition(
        (pos) => { btn.disabled = false; map.setView([pos.coords.latitude, pos.coords.longitude], 17); },
        () => { btn.disabled = false; zoneNote.hidden = false; zoneNote.textContent = opts.t("mapNoGeo"); },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
    });
    return map;
  }

  const inRange = (p) => Number.isFinite(p.lat) && Number.isFinite(p.lng) && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180;
  const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  window.SZMap = { mount, inZone, formatAddress, ZONE };
})();
