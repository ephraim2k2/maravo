/* ==========================================================================
   MARAVO — Dedicated All Products Page Logic (shop.html)
   Shares cart, measurements, admin product updates, and Paystack/Firebase
   backend with index.html.
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_KEYS = {
    bag: 'maravo_bag_v3',
    measurements: 'maravo_measurements_v1',
    unit: 'maravo_unit_v1',
    products: 'maravo_products_v1',
    orders: 'maravo_orders_v1',
  };

  const DEFAULT_COLORS = [
    { name: 'Maravo Crimson', hex: '#A5192B' },
    { name: 'Royal Blue', hex: '#14338B' },
    { name: 'Emerald Green', hex: '#0F5A38' },
  ];

  const DEFAULT_PRODUCTS = [
    {
      id: 'mrv-01',
      code: 'MRV-01',
      name: 'The Crimson Weave Complete Set',
      category: 'sets',
      price: 60000,
      fabric: 'Textured Waffle-Weave Cotton · 340 GSM',
      image: 'images/issue04-01.webp',
      alt: 'Full-length standing portrait of the Maravo crimson waffle-weave tunic, wide-leg trousers, and matching structured cap',
      description: 'Our signature three-piece silhouette: relaxed half-sleeve tunic with concealed placket, wide-leg side-slit trousers, and matching structured cap—tailored to your exact measurements.',
      colors: DEFAULT_COLORS,
    },
    {
      id: 'mrv-02',
      code: 'MRV-02',
      name: 'Structured Crimson Cap & Tunic',
      category: 'headwear',
      price: 60000,
      fabric: 'Textured Waffle-Weave Cotton · 340 GSM',
      image: 'images/issue04-02.webp',
      alt: 'Close-up portrait showing the Maravo crimson textured tunic chest pocket and matching structured cap',
      description: 'Deep crimson lattice weave with crisp concealed button placket, single patch chest pocket, and a hand-blocked matching cap sized to your exact crown.',
      colors: DEFAULT_COLORS,
    },
    {
      id: 'mrv-03',
      code: 'MRV-03',
      name: 'Concealed-Placket Kaftan Tunic',
      category: 'tops',
      price: 60000,
      fabric: 'Heavy Textured Cotton Blend · 340 GSM',
      image: 'images/issue04-03.webp',
      alt: 'Front standing view of the crimson textured Maravo kaftan tunic with wide elbow-length sleeves',
      description: 'Clean collarless neckline, extended shoulder line, deep side pockets, and crisp side vents built for effortless movement.',
      colors: DEFAULT_COLORS,
    },
    {
      id: 'mrv-04',
      code: 'MRV-04',
      name: 'Wide-Leg Lounge Tailored Set',
      category: 'sets',
      price: 60000,
      fabric: 'Textured Waffle-Weave Cotton · 340 GSM',
      image: 'images/issue04-04.webp',
      alt: 'Seated portrait showcasing the relaxed drape of the Maravo crimson two-piece tunic and wide-leg trousers',
      description: 'Two-piece tunic and wide-leg trouser cut with generous seat and thigh ease—engineered to hold a sculpted crease standing or seated.',
      colors: DEFAULT_COLORS,
    },
    {
      id: 'mrv-05',
      code: 'MRV-05',
      name: 'Side-Vent Wide Trousers',
      category: 'trousers',
      price: 60000,
      fabric: 'Textured Waffle-Weave Cotton · 340 GSM',
      image: 'images/issue04-05.webp',
      alt: 'Side profile full-length shot of the Maravo wide-leg crimson waffle-weave trousers',
      description: 'Straight-fall wide-leg trousers with pressed centre crease, side seam pockets, and deep double-turned hems cut to your inseam.',
      colors: DEFAULT_COLORS,
    },
    {
      id: 'mrv-06',
      code: 'MRV-06',
      name: 'Draped Half-Sleeve Tunic (Profile)',
      category: 'tops',
      price: 60000,
      fabric: 'Textured Waffle-Weave Cotton · 340 GSM',
      image: 'images/issue04-06.webp',
      alt: 'Seated side profile showing the wide sleeve fall and side-slit tailoring of the crimson Maravo tunic',
      description: 'Profile cut highlighting our signature wide-mouth elbow sleeve, balanced front-to-back hem drop, and reinforced side-slit bar tacks.',
      colors: DEFAULT_COLORS,
    },
  ];

  const STANDARD_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJSON(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {
      /* ignore quota errors */
    }
  }

  function fmtMoney(n) {
    return `₦${Number(n || 0).toLocaleString('en-NG')}`;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizeProduct(p) {
    return {
      ...p,
      alt: p.alt || p.name,
      colors: Array.isArray(p.colors) && p.colors.length ? p.colors : DEFAULT_COLORS,
    };
  }

  function generateRef() {
    const code = Math.floor(100 + Math.random() * 899);
    return `MRV-2612-${code}`;
  }

  function formatMeasureSummary(m) {
    if (!m || !m.values) return 'No measurements filed yet.';
    const u = m.unit || state.unit;
    const parts = [];
    if (m.values.chest) parts.push(`Chest ${m.values.chest}${u}`);
    if (m.values.waist) parts.push(`Waist ${m.values.waist}${u}`);
    if (m.values.hip) parts.push(`Hip ${m.values.hip}${u}`);
    if (m.values.shoulder) parts.push(`Shoulder ${m.values.shoulder}${u}`);
    if (m.values.inseam) parts.push(`Inseam ${m.values.inseam}${u}`);
    if (m.fit) parts.push(`Fit: ${m.fit}`);
    return parts.length ? parts.join(' · ') : 'Custom profile saved.';
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-visible'), 2800);
  }

  const params = new URLSearchParams(window.location.search);
  const initialCat = ['all', 'sets', 'tops', 'trousers', 'headwear'].includes(params.get('category'))
    ? params.get('category')
    : 'all';

  let PRODUCTS = DEFAULT_PRODUCTS.slice();
  const savedLocal = loadJSON(STORAGE_KEYS.products, null);
  if (Array.isArray(savedLocal) && savedLocal.length) {
    PRODUCTS = savedLocal.filter((p) => p.active !== false).map(normalizeProduct);
  }

  const state = {
    unit: loadJSON(STORAGE_KEYS.unit, 'cm'),
    category: initialCat,
    search: '',
    sort: 'featured',
    bag: loadJSON(STORAGE_KEYS.bag, []),
    measurements: loadJSON(STORAGE_KEYS.measurements, null),
    activeProduct: null,
    selectedColor: null,
    sizingMode: 'custom',
    selectedStandardSize: 'M',
  };

  const productGrid = document.getElementById('product-grid');
  const shopCountEl = document.getElementById('shop-count');
  const productDialog = document.getElementById('product-dialog');
  const bagDialog = document.getElementById('bag-dialog');
  const checkoutDialog = document.getElementById('checkout-dialog');

  function setUnit(nextUnit) {
    state.unit = nextUnit;
    saveJSON(STORAGE_KEYS.unit, nextUnit);
    document.querySelectorAll('[data-unit-btn]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.unitBtn === nextUnit));
    });
  }

  function syncTabs() {
    document.querySelectorAll('.filter-tab').forEach((tab) => {
      tab.setAttribute('aria-selected', String(tab.dataset.category === state.category));
    });
  }

  function getFiltered() {
    const q = state.search.trim().toLowerCase();
    let list = PRODUCTS.filter((p) => {
      if (state.category !== 'all' && p.category !== state.category) return false;
      if (!q) return true;
      return `${p.name} ${p.fabric} ${p.category} ${p.code || ''}`.toLowerCase().includes(q);
    });
    if (state.sort === 'price-asc') list.sort((a, b) => a.price - b.price);
    if (state.sort === 'price-desc') list.sort((a, b) => b.price - a.price);
    return list;
  }

  function renderProducts() {
    const items = getFiltered();
    shopCountEl.textContent = `${items.length} ${items.length === 1 ? 'outfit' : 'outfits'}`;

    if (!items.length) {
      productGrid.innerHTML = `
        <div style="grid-column: 1 / -1; padding: 3.5rem 1rem; text-align: center; border-top: 1px solid var(--rule); border-bottom: 1px solid var(--rule);">
          <p style="font-family: var(--font-display); font-size: 1.5rem; margin: 0 0 0.5rem;">No outfits match your search.</p>
          <p style="color: var(--ink-muted); margin: 0 0 1.25rem;">Try clearing your search or switching back to All categories.</p>
          <button type="button" class="btn btn--outline" id="reset-shop-btn">Show All Products</button>
        </div>`;
      document.getElementById('reset-shop-btn')?.addEventListener('click', () => {
        state.category = 'all';
        state.search = '';
        document.getElementById('shop-search').value = '';
        syncTabs();
        renderProducts();
      });
      return;
    }

    productGrid.innerHTML = items
      .map(
        (p) => `
        <article class="product-card">
          <div class="product-card__media" data-open-product="${escapeHtml(p.id)}">
            <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.alt || p.name)}" class="product-card__img" width="760" height="1013" loading="lazy" decoding="async" />
            <button type="button" class="product-card__quick" data-open-product="${escapeHtml(p.id)}">
              Select &amp; Order
            </button>
          </div>
          <div class="product-card__info">
            <div class="product-card__row">
              <h2 class="product-card__title">
                <button type="button" data-open-product="${escapeHtml(p.id)}">${escapeHtml(p.name)}</button>
              </h2>
              <span class="product-card__price">${fmtMoney(p.price)}</span>
            </div>
            <p class="product-card__fabric">${escapeHtml(p.fabric)}</p>
            <div class="product-card__footer">
              <div class="color-dots" aria-label="Available colours">
                ${p.colors.map((c) => `<span class="color-dot" title="${escapeHtml(c.name)}" style="background:${escapeHtml(c.hex)}"></span>`).join('')}
              </div>
              <button type="button" class="product-card__cta" data-open-product="${escapeHtml(p.id)}">Order →</button>
            </div>
          </div>
        </article>`
      )
      .join('');
  }

  function renderBag() {
    const qty = state.bag.reduce((s, b) => s + b.qty, 0);
    const subtotal = state.bag.reduce((s, b) => s + b.price * b.qty, 0);
    document.getElementById('bag-count').textContent = String(qty);
    document.getElementById('bag-sub').textContent = `${qty} ${qty === 1 ? 'garment' : 'garments'} queued`;
    document.getElementById('bag-subtotal').textContent = fmtMoney(subtotal);

    const wrap = document.getElementById('bag-items');
    if (!state.bag.length) {
      wrap.innerHTML = `
        <div class="bag-empty">
          <p style="font-family: var(--font-display); font-size: 1.45rem; color: var(--ink); margin: 0 0 0.5rem">No garments selected yet.</p>
          <p style="font-size: 13.5px; margin: 0 0 1.25rem">Choose any outfit from the collection to begin your order.</p>
          <button type="button" class="btn btn--outline" data-close-dialog="bag-dialog">Keep Browsing</button>
        </div>`;
      return;
    }

    wrap.innerHTML = state.bag
      .map(
        (item, idx) => `
        <div class="bag-item">
          <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" class="bag-item__img" />
          <div>
            <h3 class="bag-item__name">${escapeHtml(item.name)}</h3>
            <div class="bag-item__meta">${escapeHtml(item.color)} · ${fmtMoney(item.price)}</div>
            <span class="bag-item__badge">${escapeHtml(item.sizing)}</span>
            ${item.note ? `<div class="bag-item__meta" style="margin-top:0.3rem">Note: ${escapeHtml(item.note)}</div>` : ''}
            <div class="bag-item__controls">
              <div class="qty-stepper" aria-label="Quantity">
                <button type="button" data-qty-delta="-1" data-idx="${idx}" aria-label="Decrease quantity">−</button>
                <span>${Number(item.qty)}</span>
                <button type="button" data-qty-delta="1" data-idx="${idx}" aria-label="Increase quantity">+</button>
              </div>
              <button type="button" class="bag-item__remove" data-remove-idx="${idx}">Remove</button>
            </div>
          </div>
        </div>`
      )
      .join('');
  }

  function openProductModal(id) {
    const product = PRODUCTS.find((p) => p.id === id);
    if (!product) return;
    state.activeProduct = product;
    state.selectedColor = product.colors[0];
    state.sizingMode = 'custom';
    state.selectedStandardSize = 'M';

    document.getElementById('pd-img').src = product.image;
    document.getElementById('pd-img').alt = product.alt || product.name;
    document.getElementById('pd-code').textContent = `${product.code || 'MRV'} · Made to Order`;
    document.getElementById('pd-title').textContent = product.name;
    document.getElementById('pd-price').textContent = fmtMoney(product.price);
    document.getElementById('pd-desc').textContent = product.description || '';
    document.getElementById('pd-note').value = '';

    renderColorOptions();
    renderSizeOptions();
    syncSizingMode();
    productDialog.showModal();
  }

  function renderColorOptions() {
    document.getElementById('pd-color-label').textContent = state.selectedColor.name;
    const container = document.getElementById('pd-colors');
    container.innerHTML = state.activeProduct.colors
      .map(
        (c) => `
        <button type="button" class="swatch-option" data-color="${escapeHtml(c.name)}" aria-pressed="${c.name === state.selectedColor.name}">
          <span class="dot" style="background:${escapeHtml(c.hex)}" aria-hidden="true"></span>
          <span>${escapeHtml(c.name)}</span>
        </button>`
      )
      .join('');
    container.querySelectorAll('.swatch-option').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedColor = state.activeProduct.colors.find((c) => c.name === btn.dataset.color);
        renderColorOptions();
      });
    });
  }

  function renderSizeOptions() {
    const container = document.getElementById('pd-sizes');
    container.innerHTML = STANDARD_SIZES.map(
      (sz) => `<button type="button" class="swatch-option" data-size="${sz}" aria-pressed="${sz === state.selectedStandardSize}">${sz}</button>`
    ).join('');
    container.querySelectorAll('[data-size]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedStandardSize = btn.dataset.size;
        renderSizeOptions();
      });
    });
  }

  function syncSizingMode() {
    const isCustom = state.sizingMode === 'custom';
    document.getElementById('mode-custom-btn').setAttribute('aria-pressed', String(isCustom));
    document.getElementById('mode-standard-btn').setAttribute('aria-pressed', String(!isCustom));
    document.getElementById('pd-custom-panel').hidden = !isCustom;
    document.getElementById('pd-standard-panel').hidden = isCustom;

    const statusEl = document.getElementById('pd-measure-status');
    const previewEl = document.getElementById('pd-measure-preview');
    if (state.measurements && state.measurements.values) {
      statusEl.textContent = `✓ Measurements attached (${state.measurements.ref || 'Saved'})`;
      previewEl.textContent = formatMeasureSummary(state.measurements);
    } else {
      statusEl.textContent = 'No measurement sheet saved yet';
      previewEl.textContent = 'Add this outfit to your order now and submit measurements anytime on the home page.';
    }
  }

  function bindEvents() {
    const mobileBtn = document.getElementById('mobile-menu-btn');
    const nav = document.getElementById('primary-nav');
    mobileBtn.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      mobileBtn.setAttribute('aria-expanded', String(open));
      mobileBtn.textContent = open ? 'Close' : 'Menu';
    });

    document.querySelectorAll('[data-unit-btn]').forEach((btn) => {
      btn.addEventListener('click', () => setUnit(btn.dataset.unitBtn));
    });

    document.querySelectorAll('.filter-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        state.category = tab.dataset.category;
        syncTabs();
        renderProducts();
      });
    });

    document.getElementById('shop-search').addEventListener('input', (e) => {
      state.search = e.target.value;
      renderProducts();
    });

    document.getElementById('sort-select').addEventListener('change', (e) => {
      state.sort = e.target.value;
      renderProducts();
    });

    productGrid.addEventListener('click', (e) => {
      const trigger = e.target.closest('[data-open-product]');
      if (trigger) openProductModal(trigger.dataset.openProduct);
    });

    document.getElementById('mode-custom-btn').addEventListener('click', () => {
      state.sizingMode = 'custom';
      syncSizingMode();
    });
    document.getElementById('mode-standard-btn').addEventListener('click', () => {
      state.sizingMode = 'standard';
      syncSizingMode();
    });

    document.getElementById('pd-add-btn').addEventListener('click', () => {
      const p = state.activeProduct;
      if (!p) return;
      const sizing =
        state.sizingMode === 'custom'
          ? state.measurements
            ? `Custom (${state.measurements.ref})`
            : 'Custom — Submit Sheet'
          : `Base Size ${state.selectedStandardSize}`;
      const note = document.getElementById('pd-note').value.trim();
      const key = `${p.id}|${state.selectedColor.name}|${sizing}|${note}`;
      const existing = state.bag.find((b) => b.key === key);
      if (existing) existing.qty += 1;
      else {
        state.bag.push({
          key,
          id: p.id,
          name: p.name,
          price: p.price,
          image: p.image,
          color: state.selectedColor.name,
          sizing,
          note,
          qty: 1,
        });
      }
      saveJSON(STORAGE_KEYS.bag, state.bag);
      renderBag();
      productDialog.close();
      bagDialog.showModal();
      showToast(`Added ${p.name} to your order`);
    });

    document.getElementById('open-bag-btn').addEventListener('click', () => {
      renderBag();
      bagDialog.showModal();
    });

    document.getElementById('bag-items').addEventListener('click', (e) => {
      const closeBtn = e.target.closest('[data-close-dialog]');
      if (closeBtn) {
        document.getElementById(closeBtn.dataset.closeDialog).close();
        return;
      }
      const deltaBtn = e.target.closest('[data-qty-delta]');
      if (deltaBtn) {
        const idx = Number(deltaBtn.dataset.idx);
        state.bag[idx].qty += Number(deltaBtn.dataset.qtyDelta);
        if (state.bag[idx].qty <= 0) state.bag.splice(idx, 1);
        saveJSON(STORAGE_KEYS.bag, state.bag);
        renderBag();
        return;
      }
      const removeBtn = e.target.closest('[data-remove-idx]');
      if (removeBtn) {
        state.bag.splice(Number(removeBtn.dataset.removeIdx), 1);
        saveJSON(STORAGE_KEYS.bag, state.bag);
        renderBag();
      }
    });

    document.getElementById('checkout-btn').addEventListener('click', () => {
      if (!state.bag.length) {
        showToast('Add a garment to your order first.');
        return;
      }
      bagDialog.close();
      document.getElementById('checkout-form-view').hidden = false;
      document.getElementById('checkout-confirm-view').hidden = true;
      const subtotal = state.bag.reduce((s, b) => s + b.price * b.qty, 0);
      document.getElementById('co-total').textContent = fmtMoney(subtotal);
      document.getElementById('co-measure-box').innerHTML = state.measurements?.values
        ? `<strong>✓ Measurement Sheet Attached (${escapeHtml(state.measurements.ref)})</strong><div>${escapeHtml(formatMeasureSummary(state.measurements))}</div>`
        : `<strong>Measurement Follow-Up</strong><div>No measurements saved yet — submit them on the <a href="index.html#measure-docket" style="text-decoration:underline; color:var(--crimson)">measurement sheet</a> or reply via WhatsApp after ordering.</div>`;
      checkoutDialog.showModal();
    });

    document.getElementById('checkout-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = e.target.querySelector('button[type="submit"]');
      const name = document.getElementById('co-name').value.trim();
      const email = document.getElementById('co-email').value.trim();
      const phone = document.getElementById('co-phone').value.trim();
      const city = document.getElementById('co-city').value.trim();
      const address = document.getElementById('co-address').value.trim();
      let ref = generateRef();
      let total = state.bag.reduce((s, b) => s + b.price * b.qty, 0);
      let paymentNote = '';

      if (window.MaravoBackend?.canUsePaystack?.()) {
        const orig = btn.textContent;
        btn.disabled = true;
        btn.textContent = 'Opening Paystack...';
        try {
          const result = await window.MaravoBackend.startPaystackCheckout({
            clientName: name,
            email,
            phone,
            address,
            city,
            items: state.bag.map((b) => ({ id: b.id, qty: b.qty, color: b.color, sizing: b.sizing, note: b.note || '' })),
            measurements: state.measurements
              ? { unit: state.measurements.unit || state.unit, fit: state.measurements.fit || 'Relaxed', values: state.measurements.values || {}, notes: state.measurements.notes || '' }
              : null,
          });
          if (result?.redirecting) return;
          ref = result.reference || ref;
          total = Number(result.total ?? total);
          paymentNote = result.paid ? 'Paid via Paystack ✓' : 'Payment pending verification';
        } catch (err) {
          showToast(err.message || 'Payment could not start.');
          btn.disabled = false;
          btn.textContent = orig;
          return;
        } finally {
          btn.disabled = false;
          btn.textContent = orig;
        }
      }

      const orders = loadJSON(STORAGE_KEYS.orders, []);
      orders.unshift({
        ref,
        createdAt: new Date().toISOString(),
        clientName: name,
        email,
        phone,
        address,
        city,
        status: paymentNote.includes('Paid') ? 'Confirmed' : 'Pending',
        total,
        items: state.bag.map((b) => ({ name: b.name, color: b.color, sizing: b.sizing, qty: b.qty, price: b.price })),
        measurements: state.measurements || null,
      });
      saveJSON(STORAGE_KEYS.orders, orders);

      const itemsSummary = state.bag
        .map((b) => `${Number(b.qty)}× ${escapeHtml(b.name)} (${escapeHtml(b.color)}, ${escapeHtml(b.sizing)})`)
        .join('<br>');

      document.getElementById('confirmation-docket').innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:baseline; gap:1rem">
          <strong style="font-family:var(--font-display); font-size:1.35rem">Maravo Order</strong>
          <span class="mono" style="font-size:11px; color:var(--crimson)">${escapeHtml(ref)}</span>
        </div>
        ${paymentNote ? `<div class="mono" style="font-size:11px; color:var(--petrol); margin-top:0.35rem">${escapeHtml(paymentNote)}</div>` : ''}
        <div class="confirmation-docket__grid">
          <div><div class="eyebrow">Client</div>${escapeHtml(name)}</div>
          <div><div class="eyebrow">Email</div>${escapeHtml(email)}</div>
          <div><div class="eyebrow">Dispatch To</div>${escapeHtml(address)}, ${escapeHtml(city)}</div>
          <div><div class="eyebrow">Total</div>${fmtMoney(total)}</div>
        </div>
        <div style="margin-bottom:0.85rem">
          <div class="eyebrow" style="margin-bottom:0.25rem">Garments</div>
          <div style="font-size:13.5px; line-height:1.5">${itemsSummary}</div>
        </div>`;

      document.getElementById('checkout-form-view').hidden = true;
      document.getElementById('checkout-confirm-view').hidden = false;
      state.bag = [];
      saveJSON(STORAGE_KEYS.bag, state.bag);
      renderBag();
    });

    document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
      btn.addEventListener('click', () => document.getElementById(btn.dataset.closeDialog)?.close());
    });
    [productDialog, bagDialog, checkoutDialog].forEach((dlg) => {
      dlg.addEventListener('click', (e) => {
        if (e.target === dlg) dlg.close();
      });
    });

    const btt = document.getElementById('back-to-top');
    window.addEventListener('scroll', () => btt.classList.toggle('is-visible', window.scrollY > 420), { passive: true });
    btt.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

    window.addEventListener('storage', (e) => {
      if (e.key === STORAGE_KEYS.products && !window.MaravoBackend?.ready) {
        const updated = loadJSON(STORAGE_KEYS.products, null);
        if (Array.isArray(updated) && updated.length) {
          PRODUCTS = updated.filter((p) => p.active !== false).map(normalizeProduct);
          renderProducts();
        }
      }
      if (e.key === STORAGE_KEYS.bag) {
        state.bag = loadJSON(STORAGE_KEYS.bag, []);
        renderBag();
      }
    });
  }

  async function connectBackend() {
    if (!window.MaravoBackend) return;
    const isLive = await window.MaravoBackend.init();
    if (!isLive) return;
    try {
      const remote = await window.MaravoBackend.fetchActiveProducts();
      if (remote && remote.length) {
        PRODUCTS = remote.map(normalizeProduct);
        renderProducts();
      }
    } catch (err) {
      console.warn('Could not load Firestore products on shop page:', err);
    }
  }

  setUnit(state.unit);
  syncTabs();
  if (state.measurements?.values) {
    document.getElementById('header-measure-link')?.classList.add('has-profile');
  }
  renderProducts();
  renderBag();
  bindEvents();
  if (window.MaravoBackend) connectBackend();
  else window.addEventListener('maravo:backend-loaded', connectBackend, { once: true });
})();
