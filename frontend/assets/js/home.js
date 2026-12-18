// SOFIZAR — главная страница.
(() => {
  const { t, PRODUCTS, renderProductCards, href, $, $$, onChange } = SZ;
  const root = $('main[data-page="home"]'); if (!root) return;

  const CATS = [
    "rings", "earrings", "bracelets", "chains", "pendants",
  ];
  const BENEFIT_ICONS = ["i-gem", "i-shield", "i-truck", "i-gift", "i-card"];
  const state = { tab: "new" };
  const seasonAssets = ["spring", "new-year", "march", "birthday"];
  const seasonButtons = $$("[data-season]", root);
  const seasonBanner = $(".season", root);
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let seasonPhoto = $("#seasonPhoto", root);
  let season = 0;
  let requestedSeason = season;
  let changingSeason = false;

  const heroBanner = $(".hero-banner", root);
  const filmBox = $(".hero-films", heroBanner);
  const photos = $$(".hero-photo", filmBox);
  const heroInner = $(".hero-inner", heroBanner);
  const heroCopy = $(".hero-copy", heroInner);
  const dotsBox = $(".hero-dots", heroBanner);
  const filmArrows = $$("[data-film-step]", heroBanner);
  const playButton = $("#heroPlay", heroBanner);
  let slides = [...photos];
  let activeFilm = 0;
  let playing = !reducedMotion.matches;
  let filmInView = false;
  let hovering = false;
  let imageTimer = 0;
  let pointerStart;
  let suppressSwipeClick = false;
  let heroBanners = [];

  function renderFilmLabels() {
    playButton.setAttribute("aria-label", t(playing ? "pauseFilm" : "playFilm"));
    playButton.classList.toggle("is-paused", !playing);
    $$("[data-film-index]", dotsBox).forEach((button, index) => {
      button.setAttribute("aria-label", `${t("showFilm")} ${index + 1}`);
      button.setAttribute("aria-pressed", index === activeFilm);
    });
    filmArrows.forEach((button) => {
      button.setAttribute("aria-label", t(button.dataset.filmStep === "-1" ? "prevFilm" : "nextFilm"));
    });
    photos.forEach((photo) => {
      photo.setAttribute("aria-label", t(`c_${photo.dataset.href.slice("catalog-".length)}`));
    });
  }

  function updatePlayback(focused = heroBanner.contains(document.activeElement)) {
    clearTimeout(imageTimer);
    if (playing && filmInView && !document.hidden && !hovering && !focused) {
      imageTimer = setTimeout(() => stepFilm(1), 5000);
    }
  }

  function alignFilms() {
    const showBrand = slides[activeFilm].classList.contains("hero-photo");
    const focused = document.activeElement;
    if ((!showBrand && heroInner.contains(focused)) ||
        (filmBox.contains(focused) && !slides[activeFilm].contains(focused))) {
      filmArrows[1].focus({ preventScroll: true });
    }
    slides.forEach((slide, index) => {
      const forward = (index - activeFilm + slides.length) % slides.length;
      const relative = forward > slides.length / 2 ? forward - slides.length : forward;
      const position = Math.max(-2, Math.min(2, relative));
      const jump = Math.abs(Number(slide.dataset.pos) - position) > 1;
      slide.toggleAttribute("data-jump", jump);
      slide.dataset.pos = position;
      slide.tabIndex = position === 0 && slide.matches("a[href]") ? 0 : -1;
      slide.setAttribute("aria-hidden", String(position !== 0));
    });
    heroBanner.classList.toggle("is-banner-slide", !showBrand);
    heroInner.inert = !showBrand;
  }

  function selectFilm(index) {
    if (index === activeFilm || !slides[index]) return;
    activeFilm = index;
    alignFilms();
    renderFilmLabels();
    updatePlayback();
    if (!heroInner.inert && !reducedMotion.matches) {
      heroCopy.classList.remove("is-revealing");
      void heroCopy.offsetWidth;
      heroCopy.classList.add("is-revealing");
    }
  }

  function stepFilm(delta) {
    selectFilm((activeFilm + delta + slides.length) % slides.length);
  }

  dotsBox.addEventListener("click", (event) => {
    const button = event.target.closest("[data-film-index]");
    if (button) selectFilm(Number(button.dataset.filmIndex));
  });
  filmArrows.forEach((button) => button.addEventListener("click", () => {
    stepFilm(Number(button.dataset.filmStep));
  }));
  playButton.addEventListener("click", () => {
    playing = !playing;
    renderFilmLabels();
    updatePlayback();
  });
  heroBanner.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    stepFilm(event.key === "ArrowLeft" ? -1 : 1);
  });
  heroBanner.addEventListener("pointerenter", (event) => {
    hovering = event.pointerType === "mouse";
    updatePlayback();
  });
  heroBanner.addEventListener("pointerleave", () => {
    hovering = false;
    updatePlayback();
  });
  heroBanner.addEventListener("focusin", () => updatePlayback(true));
  heroBanner.addEventListener("focusout", (event) => updatePlayback(heroBanner.contains(event.relatedTarget)));
  heroBanner.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    suppressSwipeClick = false;
    pointerStart = undefined;
    if (event.target.closest("button, .hero-copy")) return;
    pointerStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  heroBanner.addEventListener("pointercancel", () => { pointerStart = undefined; });
  heroBanner.addEventListener("dragstart", (event) => event.preventDefault());
  heroBanner.addEventListener("pointerup", (event) => {
    if (pointerStart?.id !== event.pointerId) return;
    const dx = event.clientX - pointerStart.x;
    const dy = event.clientY - pointerStart.y;
    pointerStart = undefined;
    if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy)) return;
    suppressSwipeClick = true;
    stepFilm(dx < 0 ? 1 : -1);
  });
  heroBanner.addEventListener("click", (event) => {
    const slide = event.target.closest(".hero-frame");
    if (suppressSwipeClick && event.detail > 0) {
      suppressSwipeClick = false;
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (!slide || slide === slides[activeFilm]) return;
    event.preventDefault();
    selectFilm(slides.indexOf(slide));
  }, true);
  document.addEventListener("visibilitychange", () => updatePlayback());
  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches) playing = false;
    renderFilmLabels();
    updatePlayback();
  });
  new IntersectionObserver(([entry]) => {
    filmInView = entry.isIntersecting;
    updatePlayback();
  }).observe(heroBanner);

  function renderHeroBanners() {
    const lang = SZ.state.lang;
    const currentId = slides[activeFilm].dataset.bannerId;
    const focusedBanner = document.activeElement.closest(".hero-slide");
    const previousDot = document.activeElement.closest("[data-film-index]");
    $$(".hero-slide", filmBox).forEach((el) => el.remove());
    const added = heroBanners.filter((b) => b.langs.includes(lang)).map((b) => {
      const c = b.content[lang] || {};
      const el = document.createElement(b.link ? "a" : "div");
      el.className = "hero-frame hero-slide";
      el.dataset.bannerId = b.id;
      if (b.link) el.href = b.link;
      el.innerHTML = `<picture>${b.imageMobile ? `<source media="(max-width: 700px)" srcset="${SZ.esc(b.imageMobile)}">` : ""}<img src="${SZ.esc(b.imageDesktop)}" alt="${c.title ? "" : "SOFIZAR"}" loading="lazy" decoding="async"></picture>
        ${c.title || c.text || c.button ? `<div class="hero-slide-copy">${c.title ? `<h2>${SZ.esc(c.title)}</h2>` : ""}${c.text ? `<p>${SZ.esc(c.text)}</p>` : ""}${c.button ? `<span class="btn btn-dark">${SZ.esc(c.button)}</span>` : ""}</div>` : ""}`;
      filmBox.append(el);
      return el;
    });
    slides = [...photos, ...added];
    if (currentId) activeFilm = Math.max(0, slides.findIndex((slide) => slide.dataset.bannerId === currentId));
    dotsBox.innerHTML = slides.map((_, i) => `<button type="button" data-film-index="${i}"></button>`).join("");
    if (previousDot) {
      const index = Math.min(Number(previousDot.dataset.filmIndex), slides.length - 1);
      dotsBox.children[index].focus({ preventScroll: true });
    }
    alignFilms();
    if (focusedBanner) {
      const active = slides[activeFilm];
      (active.matches("a[href]") ? active : filmArrows[1]).focus({ preventScroll: true });
    }
    renderFilmLabels();
    updatePlayback();
  }
  alignFilms();
  SZ.banners?.then((list) => {
    heroBanners = list.filter((banner) => banner.slot === "hero");
    if (heroBanners.length) renderHeroBanners();
  });

  function renderSeason() {
    const labels = t("seasons");
    const [, title, description] = labels[season];
    $("#seasonTitle", root).textContent = title;
    $("#seasonText", root).textContent = description;
    $("#seasonCount", root).textContent = `0${season + 1} / 0${seasonAssets.length}`;
    $("#seasonChoices", root).setAttribute("aria-label", t("collections"));
    $("[data-season-step='-1']", root).setAttribute("aria-label", t("prevCollection"));
    $("[data-season-step='1']", root).setAttribute("aria-label", t("nextCollection"));
    seasonButtons.forEach((button, index) => {
      button.textContent = labels[index][0];
      button.setAttribute("aria-pressed", index === season);
    });
  }

  async function changeSeason() {
    if (changingSeason) return;
    changingSeason = true;

    try {
      while (requestedSeason !== season) {
        const next = requestedSeason;
        const photo = new Image();
        photo.alt = seasonPhoto.alt;
        photo.id = seasonPhoto.id;
        photo.src = `assets/img/sofizar/collection-${seasonAssets[next]}-motion.webp`;

        try {
          await photo.decode();
        } catch {
          if (requestedSeason === next) requestedSeason = season;
          continue;
        }
        if (requestedSeason !== next) continue;

        // Keep the previous artwork and copy visible until the new slide can take over.
        let outgoing;
        if (!reducedMotion.matches && seasonBanner.animate) {
          outgoing = seasonBanner.cloneNode(true);
          outgoing.classList.add("season-outgoing");
          outgoing.setAttribute("aria-hidden", "true");
          outgoing.inert = true;
          $$("[id]", outgoing).forEach((element) => element.removeAttribute("id"));
          seasonBanner.append(outgoing);
        }

        seasonPhoto.replaceWith(photo);
        seasonPhoto = photo;
        photo.parentElement.dataset.media = "ready";
        season = next;
        renderSeason();

        if (outgoing) {
          const fade = outgoing.animate([{ opacity: 1 }, { opacity: 0 }], {
            duration: 420, easing: "ease-in-out", fill: "forwards",
          });
          try {
            await fade.finished;
          } finally {
            outgoing.remove();
          }
        }
      }
    } finally {
      changingSeason = false;
    }
  }

  $("#collections", root).addEventListener("click", (event) => {
    const button = event.target.closest("[data-season], [data-season-step]");
    if (!button) return;
    requestedSeason = button.hasAttribute("data-season") ? Number(button.dataset.season)
      : (requestedSeason + Number(button.dataset.seasonStep) + seasonAssets.length) % seasonAssets.length;
    void changeSeason();
  });

  function renderCats() {
    $("#cats", root).innerHTML = CATS.map((c) => `
      <a class="cat" href="${href("catalog-" + c)}">
        <span class="media-slot"><img src="assets/img/sofizar/category-${c}-motion.webp" alt="" loading="lazy"></span>
        <span class="cat-label"><span><b>${t("c_" + c)}</b><small>${t("ctaCollection")}</small></span>
        <span class="cat-go"><svg class="ico"><use href="#i-arrow"/></svg></span></span>
      </a>`).join("");
  }
  function renderProducts() {
    const list = PRODUCTS.filter((p) => p.tabs.includes(state.tab)).sort((x, y) => y.pop - x.pop).slice(0, 4);
    renderProductCards($("#products", root), list);
    $$("[data-count]", root).forEach((el) => { el.textContent = PRODUCTS.filter((p) => p.tabs.includes(el.dataset.count)).length; });
    $("#tabsMore", root).href = href("catalog-" + state.tab);
  }
  function renderBenefits() {
    $("#benefitList", root).innerHTML = t("b").map(([title, sub], i) => `
      <div class="benefit"><span class="benefit-ico"><svg class="ico"><use href="#${BENEFIT_ICONS[i]}"/></svg></span>
      <span><b>${title}</b><small>${sub}</small></span></div>`).join("");
  }
  let renderedLanguage;
  function render() {
    if (renderedLanguage !== SZ.state.lang) {
      if (heroBanners.length && renderedLanguage) renderHeroBanners();
      else renderFilmLabels();
      renderSeason(); renderCats(); renderBenefits();
      renderedLanguage = SZ.state.lang;
    }
    renderProducts();
  }

  $("#tabs", root).addEventListener("click", (e) => {
    const b = e.target.closest(".tab"); if (!b || b.dataset.tab === state.tab) return;
    state.tab = b.dataset.tab;
    $$(".tab", root).forEach((x) => x.setAttribute("aria-selected", x === b));
    renderProducts();
    SZ.fadeSection($("#products", root));
  });

  onChange(render);
})();
