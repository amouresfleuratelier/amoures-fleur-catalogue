(function () {
  "use strict";

  const SIZE_ORDER = ["Mini", "Medium", "Semi-Large", "Large", "Extra Large"];
  const CATEGORIES = [
    { id: "regular", title: "Regular Bouquets", subtitle: "with plastic wrapper" },
    { id: "thumbelina", title: "Thumbelina Bouquets", subtitle: "with burlap wrapper" },
    { id: "basket", title: "Flower Baskets", subtitle: "" }
  ];

  const state = {
    data: null,
    category: "",
    size: "all",
    sort: "catalogue",
    prices: [],
    minIndex: 0,
    maxIndex: 0
  };

  const els = {
    chips: document.getElementById("size-chips"),
    grid: document.getElementById("grid"),
    count: document.getElementById("count"),
    clear: document.getElementById("clear"),
    sort: document.getElementById("sort"),
    min: document.getElementById("price-min"),
    max: document.getElementById("price-max"),
    minLabel: document.getElementById("price-min-label"),
    maxLabel: document.getElementById("price-max-label"),
    fill: document.getElementById("price-fill"),
    range: document.getElementById("price-range"),
    sheet: document.getElementById("sheet"),
    detail: document.getElementById("detail"),
    backdrop: document.getElementById("backdrop"),
    wrapper: document.getElementById("wrapper"),
    sizeLine: document.getElementById("size-line"),
    lede: document.getElementById("shop-lede"),
    categories: document.getElementById("categories"),
    catalogueView: document.getElementById("catalogue-view"),
    categoryBar: document.getElementById("category-bar"),
    filters: document.getElementById("filters"),
    back: document.getElementById("back-categories"),
    categoryHeading: document.getElementById("category-heading"),
    categorySub: document.getElementById("category-sub"),
    sizeGuide: document.getElementById("size-guide"),
    sizeGuideZoom: document.getElementById("size-guide-zoom"),
    sizeGuideStage: document.getElementById("size-guide-stage"),
    sizeGuideHint: document.getElementById("size-guide-hint")
  };

  const SIZE_GUIDE_ALT = "Bouquet Size Guide. Illustrated figures holding Mini (S), Medium (M), Large (L), and Extra Large (XL) bouquets.";

  let currentId = null;
  let lastFocus = null;
  let renderKey = "";

  function el(tag, props, children) {
    const node = document.createElement(tag);
    Object.entries(props || {}).forEach(function (entry) {
      const key = entry[0];
      const value = entry[1];
      if (value == null) return;
      if (key === "class") node.className = value;
      else if (key === "onClick") node.addEventListener("click", value);
      else node.setAttribute(key, value);
    });
    (children || []).forEach(function (child) {
      node.append(child);
    });
    return node;
  }

  function formatPrice(amount) {
    const n = Math.round(Number(amount));
    const formatted = String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return "₱" + formatted;
  }

  function imageFor(product) {
    const file = String(product.image || "").split("/").pop();
    const base = file.replace(/\.[^.]+$/, "");
    if (!base) return "";
    return "images/products/" + base + ".jpg";
  }

  function sentence(text) {
    const value = String(text || "").trim();
    if (!value) return "";
    return value.charAt(0).toUpperCase() + value.slice(1);
  }

  function formatNote(note) {
    if (!note) return "";
    const text = String(note).trim();
    const match = text.match(/^add\s+(\d+)\s+to\s+upgrade\s+to\s+(.+)$/i);
    if (!match) return text;
    return "Add " + formatPrice(Number(match[1])) + " to upgrade to " + match[2];
  }

  function sizeCode(size) {
    const sizes = (state.data.size_guide && state.data.size_guide.sizes) || [];
    const found = sizes.find(function (item) { return item.name === size; });
    return found && found.code ? found.code : "";
  }

  function sizeLabel(size) {
    const code = sizeCode(size);
    return code ? size + " · " + code : size;
  }

  // Thumbelina is the burlap wrap, Regular is a plastic/regular wrap, and baskets are arrangements in a basket.
  // When a name and its wrapper disagree, the wrapper decides the category.
  function shopCategory(product) {
    const text = [product.name, product.style, product.description].join(" ").toLowerCase();
    if (text.indexOf("basket") !== -1) return "basket";
    if (text.indexOf("burlap") !== -1) return "thumbelina";
    if (text.indexOf("plastic") !== -1 || text.indexOf("regular wrapper") !== -1) return "regular";
    if (text.indexOf("thumbelina") !== -1) return "thumbelina";
    return "regular";
  }

  function categoryMeta(id) {
    return CATEGORIES.find(function (item) { return item.id === id; }) || null;
  }

  function categoryFromLocation() {
    const id = new URLSearchParams(location.search).get("category");
    return categoryMeta(id) ? id : "";
  }

  function productsInCategory() {
    if (!state.data || !state.category) return [];
    return state.data.products.filter(function (product) {
      return shopCategory(product) === state.category &&
        typeof product.price_php === "number" &&
        Number.isFinite(product.price_php);
    });
  }

  function filtersActive() {
    const fullPrice = state.minIndex === 0 && state.maxIndex === state.prices.length - 1;
    return state.size !== "all" || !fullPrice;
  }

  function selectedMin() {
    return state.prices[state.minIndex];
  }

  function selectedMax() {
    return state.prices[state.maxIndex];
  }

  function visibleProducts() {
    const products = productsInCategory();
    const indexed = products.map(function (product, index) {
      return { product: product, index: index };
    }).filter(function (entry) {
      if (state.size !== "all" && entry.product.size !== state.size) return false;
      const price = entry.product.price_php;
      return price >= selectedMin() && price <= selectedMax();
    });

    if (state.sort === "asc") {
      indexed.sort(function (a, b) {
        return a.product.price_php - b.product.price_php || a.index - b.index;
      });
    } else if (state.sort === "desc") {
      indexed.sort(function (a, b) {
        return b.product.price_php - a.product.price_php || a.index - b.index;
      });
    }

    return indexed.map(function (entry) { return entry.product; });
  }

  function paintRange() {
    if (!state.prices.length || els.filters.hidden) return;
    const min = Number(els.min.value);
    const max = Number(els.max.value);
    const lo = Number(els.min.min);
    const hi = Number(els.min.max);
    const span = hi - lo || 1;
    const width = els.range.clientWidth || 1;
    const thumb = 28;
    const start = (thumb / 2) + ((min - lo) / span) * (width - thumb);
    const end = (thumb / 2) + ((max - lo) / span) * (width - thumb);
    els.fill.style.left = start + "px";
    els.fill.style.width = Math.max(end - start, 0) + "px";

    const minPrice = state.prices[min];
    const maxPrice = state.prices[max];
    els.minLabel.textContent = formatPrice(minPrice);
    els.maxLabel.textContent = formatPrice(maxPrice);
    els.min.setAttribute("aria-valuetext", formatPrice(minPrice));
    els.max.setAttribute("aria-valuetext", formatPrice(maxPrice));
    els.min.style.zIndex = (min - lo) / span > 0.92 ? "5" : "3";
    els.max.style.zIndex = "4";
  }

  function renderSizeLine() {
    const guide = state.data.size_guide;
    if (!guide) return;
    if (guide.tagline) els.lede.textContent = guide.tagline;
    const parts = (guide.sizes || []).map(function (size) {
      return size.code ? size.name + " (" + size.code + ")" : size.name;
    });
    const known = new Set((guide.sizes || []).map(function (size) { return size.name; }));
    const extra = [];
    state.data.products.forEach(function (product) {
      if (product.size && !known.has(product.size) && extra.indexOf(product.size) === -1) {
        extra.push(product.size);
      }
    });
    els.sizeLine.textContent = extra.length
      ? "Sizes: " + parts.join(", ") + ". Also listed: " + extra.join(", ") + "."
      : "Sizes: " + parts.join(", ") + ".";
  }

  function renderChips() {
    const sizes = [];
    productsInCategory().forEach(function (product) {
      if (product.size && sizes.indexOf(product.size) === -1) sizes.push(product.size);
    });
    sizes.sort(function (a, b) {
      const ai = SIZE_ORDER.indexOf(a);
      const bi = SIZE_ORDER.indexOf(b);
      return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
    });
    const options = ["all"].concat(sizes);
    els.chips.replaceChildren();
    options.forEach(function (size) {
      const pressed = state.size === size;
      const button = el("button", {
        type: "button",
        class: "chip",
        "aria-pressed": pressed ? "true" : "false",
        onClick: function () {
          state.size = size;
          render();
        }
      }, [size === "all" ? "All" : size]);
      els.chips.append(button);
    });
  }

  function renderCard(product, index) {
    const photo = el("img", {
      class: "card__photo",
      alt: "",
      width: "900",
      height: "1200",
      decoding: "async",
      loading: index < 4 ? "eager" : "lazy"
    });
    if (index === 0) photo.setAttribute("fetchpriority", "high");
    const src = imageFor(product);
    if (src) {
      photo.src = src;
      photo.addEventListener("error", function () {
        const fallback = el("span", { class: "card__fallback" }, ["Photo unavailable"]);
        photo.replaceWith(fallback);
      });
    }

    const frame = el("span", { class: "card__frame" }, [photo]);
    const body = el("span", { class: "card__body" }, [
      el("span", { class: "card__name" }, [product.name || "Bouquet"]),
      el("span", { class: "card__desc" }, [product.description || ""]),
      el("span", { class: "card__foot" }, [
        el("span", { class: "card__size" }, [sizeLabel(product.size || "")]),
        el("span", { class: "price" }, [formatPrice(product.price_php)])
      ])
    ]);

    return el("button", {
      type: "button",
      class: "card",
      "data-id": product.id,
      onClick: function () { openProduct(product.id); }
    }, [frame, body]);
  }

  function renderEmpty() {
    const mark = document.querySelector(".mark");
    const icon = mark ? mark.cloneNode(true) : el("span");
    const button = el("button", { type: "button", onClick: resetFilters }, ["Show all in this category"]);
    return el("div", { class: "empty" }, [
      icon,
      el("h2", { class: "empty__title" }, ["Nothing matches"]),
      el("p", {}, ["No fresh flowers in this size and price. Clear the filters to see everything in this category."]),
      button
    ]);
  }

  function renderCategories() {
    const fragment = document.createDocumentFragment();
    fragment.append(el("button", {
      type: "button",
      class: "size-guide-open",
      onClick: function () { openSizeGuide(false); }
    }, ["Size Guide"]));
    CATEGORIES.forEach(function (cat) {
      const products = state.data.products.filter(function (product) {
        return shopCategory(product) === cat.id;
      });
      const frame = el("span", { class: "category-card__frame" });
      if (products.length) {
        const photo = el("img", {
          class: "category-card__photo",
          alt: "",
          src: imageFor(products[0]),
          width: "900",
          height: "675"
        });
        photo.addEventListener("error", function () { photo.remove(); });
        frame.append(photo);
      }
      const bodyChildren = [el("span", { class: "category-card__title" }, [cat.title])];
      if (cat.subtitle) {
        bodyChildren.push(el("span", { class: "category-card__subtitle" }, [cat.subtitle]));
      }
      if (!products.length) {
        bodyChildren.push(el("span", { class: "category-card__soon" }, ["Coming soon"]));
      }
      const body = el("span", { class: "category-card__body" }, bodyChildren);
      if (!products.length) {
        fragment.append(el("article", { class: "category-card category-card--soon" }, [frame, body]));
        return;
      }
      fragment.append(el("button", {
        type: "button",
        class: "category-card",
        "data-category": cat.id,
        onClick: function () { enterCategory(cat.id); }
      }, [frame, body]));
    });
    els.categories.replaceChildren(fragment);
  }

  function enterCategory(id) {
    state.category = id;
    state.size = "all";
    setupPrices(productsInCategory());
    renderKey = "";
    history.pushState({ category: id }, "", location.pathname + "?category=" + id);
    render();
    window.scrollTo(0, 0);
  }

  function showCategoryPicker() {
    if (currentId || els.sheet.open || els.sheet.classList.contains("is-fallback")) {
      currentId = null;
      hideSheet();
    }
    state.category = "";
    state.size = "all";
    renderKey = "";
    history.pushState({ category: null }, "", location.pathname);
    render();
    window.scrollTo(0, 0);
  }

  function render() {
    const picking = !state.category;
    els.categories.hidden = !picking;
    els.categoryBar.hidden = picking;
    els.filters.hidden = picking;
    els.catalogueView.hidden = picking;
    if (picking) {
      renderCategories();
      return;
    }

    const meta = categoryMeta(state.category);
    els.categoryHeading.textContent = meta ? meta.title : "";
    if (meta && meta.subtitle) {
      els.categorySub.hidden = false;
      els.categorySub.textContent = meta.subtitle;
    } else {
      els.categorySub.hidden = true;
      els.categorySub.textContent = "";
    }

    if (!productsInCategory().length) {
      els.filters.hidden = true;
      els.clear.hidden = true;
      els.count.textContent = "Coming soon";
      renderKey = state.category + "|soon";
      els.grid.replaceChildren(el("div", { class: "empty" }, [
        el("h2", { class: "empty__title" }, ["Coming soon"]),
        el("p", {}, ["Bouquets in this category are not listed yet."])
      ]));
      return;
    }

    const list = visibleProducts();
    const key = state.category + "|" + state.size + "|" + state.minIndex + "|" + state.maxIndex + "|" + state.sort + "|" +
      list.map(function (product) { return product.id; }).join(",");
    els.clear.hidden = !filtersActive();
    const total = productsInCategory().length;
    if (list.length === total && !filtersActive()) {
      els.count.textContent = total + " fresh flowers";
    } else if (list.length === 0) {
      els.count.textContent = "Showing 0 of " + total;
    } else {
      els.count.textContent = "Showing " + list.length + " of " + total;
    }
    renderWrapper();
    renderChips();
    paintRange();
    requestAnimationFrame(paintRange);

    if (key === renderKey && els.grid.childElementCount) return;
    renderKey = key;
    if (!list.length) {
      els.grid.replaceChildren(renderEmpty());
      return;
    }
    const fragment = document.createDocumentFragment();
    list.forEach(function (product, index) {
      fragment.append(renderCard(product, index));
    });
    els.grid.replaceChildren(fragment);
  }

  const REGULAR_WRAPPER_COLORS = [
    { id: "red", name: "Red" },
    { id: "black", name: "Black" },
    { id: "yellow", name: "Yellow" },
    { id: "purple", name: "Purple" }
  ];

  function renderWrapper() {
    const wrapper = state.data && state.data.wrapper_options;
    if (!wrapper || !state.category) return;

    const list = el("ul", { class: "swatches" });
    (wrapper.colors || []).forEach(function (color) {
      list.append(el("li", { class: "swatch", "data-order": String(color.order || "") }, [
        el("span", { class: "swatch__chip", "aria-hidden": "true" }),
        el("span", {}, [color.appearance || ""])
      ]));
    });
    if (state.category === "regular") {
      REGULAR_WRAPPER_COLORS.forEach(function (color) {
        list.append(el("li", { class: "swatch", "data-color": color.id }, [
          el("span", { class: "swatch__chip", "aria-hidden": "true" }),
          el("span", {}, [color.name])
        ]));
      });
    }

    els.wrapper.replaceChildren(
      el("h2", {}, [wrapper.title || "Pick your wrapper color"]),
      list
    );
    els.wrapper.hidden = false;
  }

  function renderDetail(product) {
    const guide = state.data.size_guide || { sizes: [], title: "Bouquet Size Guide", tagline: "" };
    const code = sizeCode(product.size);
    const media = el("div", { class: "detail__media" });
    const img = el("img", {
      class: "detail__photo",
      alt: (product.name || "Bouquet") + ". " + (product.description || ""),
      width: "900",
      height: "1200"
    });
    const src = imageFor(product);
    if (src) img.src = src;
    img.addEventListener("error", function () {
      img.replaceWith(el("div", { class: "card__fallback" }, ["Photo unavailable"]));
    });
    media.append(img);

    const body = el("div", { class: "detail__body" }, [
      el("p", { class: "detail__size" }, [sizeLabel(product.size || "")]),
      el("h2", { id: "detail-title", class: "detail__title" }, [product.name || "Bouquet"]),
      el("p", { class: "detail__desc" }, [product.description || ""]),
      el("p", { class: "detail__price" }, [formatPrice(product.price_php)])
    ]);
    if (product.style) body.append(el("p", { class: "detail__style" }, [sentence(product.style)]));

    const note = formatNote(product.notes);
    if (note) body.append(el("p", { class: "detail__note" }, [note]));

    const guideEl = el("section", { class: "guide" });
    guideEl.append(el("h3", { class: "guide__title" }, [guide.title || "Bouquet Size Guide"]));
    if (product.size && !code) {
      guideEl.append(el("p", { class: "guide__extra" }, [
        "This bouquet is " + product.size + ". The size guide does not assign it a letter."
      ]));
    }
    guideEl.append(el("button", {
      type: "button",
      class: "guide__figure",
      "aria-label": "Zoom the bouquet size guide",
      onClick: function () { openSizeGuide(true); }
    }, [
      el("img", {
        src: "assets/size-guide.png",
        alt: SIZE_GUIDE_ALT,
        width: "1400",
        height: "1153"
      })
    ]));
    const list = el("ol", { class: "guide__list" });
    (guide.sizes || []).forEach(function (size) {
      const item = el("li", { class: "guide__item" }, [
        el("span", { class: "guide__code" }, [size.code || ""]),
        el("span", { class: "guide__name" }, [size.name || ""])
      ]);
      if (size.name === product.size) item.setAttribute("aria-current", "true");
      list.append(item);
    });
    guideEl.append(list);
    if (guide.tagline) guideEl.append(el("p", { class: "guide__tagline" }, [guide.tagline]));
    guideEl.append(el("p", { class: "guide__notes" }, [
      "No measurements (cm or inches) are printed for these sizes."
    ]));
    body.append(guideEl);

    const order = el("p", { class: "detail__order" });
    order.append("To order, message us on our Facebook Page or Instagram ");
    const instagram = document.querySelector("[data-instagram]");
    if (instagram) order.append(instagram.cloneNode(true));
    order.append(".");
    body.append(order);
    body.append(el("button", { type: "button", class: "text-button", onClick: requestClose }, ["Close"]));

    const detail = el("article", { class: "detail" }, [media, body]);
    els.detail.replaceChildren(detail);
  }

  function hashId() {
    const raw = decodeURIComponent(location.hash.replace(/^#/, ""));
    if (!raw || !state.data) return "";
    const found = state.data.products.some(function (product) { return product.id === raw; });
    return found ? raw : "";
  }

  function openSheet() {
    document.body.classList.add("is-locked");
    if (typeof els.sheet.showModal === "function") {
      try {
        if (!els.sheet.open) els.sheet.showModal();
        els.backdrop.hidden = true;
        return;
      } catch (error) {
        /* Fall through to a plain overlay for older in-app browsers. */
      }
    }
    els.sheet.setAttribute("open", "");
    els.sheet.classList.add("is-fallback");
    els.backdrop.hidden = false;
  }

  function hideSheet() {
    if (els.sheet.open && typeof els.sheet.close === "function" && !els.sheet.classList.contains("is-fallback")) {
      els.sheet.close();
    }
    els.sheet.removeAttribute("open");
    els.sheet.classList.remove("is-fallback");
    els.backdrop.hidden = true;
    document.body.classList.remove("is-locked");
  }

  function showProduct(id) {
    const product = state.data.products.find(function (item) { return item.id === id; });
    if (!product) return;
    if (currentId !== id) lastFocus = document.activeElement;
    currentId = id;
    renderDetail(product);
    if (!els.sheet.open && !els.sheet.classList.contains("is-fallback")) openSheet();
    const closeBtn = els.sheet.querySelector(".sheet__close");
    if (closeBtn) closeBtn.focus();
  }

  function hideProduct() {
    const id = currentId;
    currentId = null;
    hideSheet();
    if (!id) return;
    const card = els.grid.querySelector('[data-id="' + id + '"]');
    if (card) card.focus();
    else if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
  }

  function openProduct(id) {
    showProduct(id);
    const next = location.pathname + location.search + "#" + id;
    if (location.pathname + location.search + location.hash !== next) {
      history.pushState({ productId: id, category: state.category || null }, "", next);
    }
  }

  function requestClose() {
    if (!location.hash) {
      hideProduct();
      return;
    }
    const hash = location.hash;
    history.back();
    window.setTimeout(function () {
      if (location.hash === hash) {
        history.replaceState(null, "", location.pathname + location.search);
        hideProduct();
      }
    }, 80);
  }

  function syncFromHash() {
    const id = hashId();
    if (id) {
      if (currentId === id && (els.sheet.open || els.sheet.classList.contains("is-fallback"))) return;
      showProduct(id);
      return;
    }
    if (currentId || els.sheet.open || els.sheet.classList.contains("is-fallback")) hideProduct();
  }

  function resetFilters() {
    state.size = "all";
    state.minIndex = 0;
    state.maxIndex = Math.max(state.prices.length - 1, 0);
    els.min.value = String(state.minIndex);
    els.max.value = String(state.maxIndex);
    renderKey = "";
    render();
  }

  function setupPrices(products) {
    const unique = [];
    products.forEach(function (product) {
      if (typeof product.price_php !== "number") return;
      if (unique.indexOf(product.price_php) === -1) unique.push(product.price_php);
    });
    unique.sort(function (a, b) { return a - b; });
    state.prices = unique;
    state.minIndex = 0;
    state.maxIndex = Math.max(unique.length - 1, 0);
    els.min.min = "0";
    els.max.min = "0";
    els.min.max = String(state.maxIndex);
    els.max.max = String(state.maxIndex);
    els.min.value = "0";
    els.max.value = String(state.maxIndex);
  }

  function onMinInput() {
    if (Number(els.min.value) > Number(els.max.value)) els.min.value = els.max.value;
    state.minIndex = Number(els.min.value);
    render();
  }

  function onMaxInput() {
    if (Number(els.max.value) < Number(els.min.value)) els.max.value = els.min.value;
    state.maxIndex = Number(els.max.value);
    render();
  }

  function init(data) {
    state.data = data;
    if (data.shop) {
      if (data.shop.name) {
        document.getElementById("shop-name").textContent = data.shop.name;
        document.getElementById("footer-name").textContent = data.shop.name;
        document.title = data.shop.name + " · Flower Catalogue";
      }
      if (data.shop.location) {
        document.getElementById("shop-location").textContent = data.shop.location;
        document.getElementById("footer-location").textContent = data.shop.location;
      }
    }
    state.category = categoryFromLocation();
    if (!state.category) {
      const id = hashId();
      if (id) {
        const product = data.products.find(function (item) { return item.id === id; });
        if (product) state.category = shopCategory(product);
      }
    }
    if (state.category) {
      setupPrices(productsInCategory());
      if (!categoryFromLocation()) {
        history.replaceState(
          { category: state.category },
          "",
          location.pathname + "?category=" + state.category + location.hash
        );
      }
    }
    renderSizeLine();
    renderWrapper();
    render();
    requestAnimationFrame(paintRange);
    if (hashId()) syncFromHash();
  }

  function syncFromLocation() {
    let cat = categoryFromLocation();
    const id = hashId();
    if (!cat && id && state.data) {
      const product = state.data.products.find(function (item) { return item.id === id; });
      if (product) cat = shopCategory(product);
    }
    if (cat !== state.category) {
      state.category = cat;
      state.size = "all";
      if (cat) setupPrices(productsInCategory());
      renderKey = "";
    }
    render();
    syncFromHash();
  }

  function setSizeGuideZoom(zoomed) {
    els.sizeGuideZoom.setAttribute("aria-pressed", zoomed ? "true" : "false");
    els.sizeGuideHint.textContent = zoomed
      ? "Tap the picture to fit the screen."
      : "Tap the picture to zoom.";
    els.sizeGuideStage.scrollTop = 0;
    els.sizeGuideStage.scrollLeft = 0;
  }

  function openSizeGuide(zoomed) {
    setSizeGuideZoom(zoomed);
    if (typeof els.sizeGuide.showModal === "function") {
      try {
        if (!els.sizeGuide.open) els.sizeGuide.showModal();
        const close = els.sizeGuide.querySelector("[data-close-size-guide]");
        if (close) close.focus();
        return;
      } catch (error) {
        /* Older in-app browsers can reject showModal. */
      }
    }
    els.sizeGuide.setAttribute("open", "");
    els.sizeGuide.classList.add("is-fallback");
  }

  function closeSizeGuide() {
    if (els.sizeGuide.open && typeof els.sizeGuide.close === "function" && !els.sizeGuide.classList.contains("is-fallback")) {
      els.sizeGuide.close();
    }
    els.sizeGuide.removeAttribute("open");
    els.sizeGuide.classList.remove("is-fallback");
    setSizeGuideZoom(false);
  }

  function fail() {
    els.categories.hidden = false;
    els.catalogueView.hidden = true;
    els.filters.hidden = true;
    els.categories.replaceChildren(el("p", {}, ["The catalogue could not be loaded. Please refresh the page."]));
  }

  els.min.addEventListener("input", onMinInput);
  els.max.addEventListener("input", onMaxInput);
  els.sort.addEventListener("change", function () {
    state.sort = els.sort.value;
    renderKey = "";
    render();
  });
  els.clear.addEventListener("click", resetFilters);
  els.back.addEventListener("click", showCategoryPicker);
  window.addEventListener("resize", paintRange);
  window.addEventListener("popstate", syncFromLocation);
  window.addEventListener("hashchange", syncFromLocation);

  els.sheet.querySelector(".sheet__close").addEventListener("click", requestClose);
  els.sheet.addEventListener("click", function (event) {
    if (event.target === els.sheet) requestClose();
  });
  els.backdrop.addEventListener("click", requestClose);
  els.sheet.addEventListener("cancel", function (event) {
    event.preventDefault();
    requestClose();
  });

  els.sizeGuide.querySelector("[data-close-size-guide]").addEventListener("click", closeSizeGuide);
  els.sizeGuide.addEventListener("click", function (event) {
    if (event.target === els.sizeGuide) closeSizeGuide();
  });
  els.sizeGuide.addEventListener("cancel", function (event) {
    event.preventDefault();
    closeSizeGuide();
  });
  els.sizeGuideZoom.addEventListener("click", function () {
    setSizeGuideZoom(els.sizeGuideZoom.getAttribute("aria-pressed") !== "true");
  });

  fetch("catalogue.json")
    .then(function (response) {
      if (!response.ok) throw new Error("Catalogue request failed");
      return response.json();
    })
    .then(init)
    .catch(fail);
})();
