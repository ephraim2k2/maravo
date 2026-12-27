/* ==========================================================================
   MARAVO — Interactive Storefront & Measurement Docket Logic
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_KEYS = {
    bag: 'maravo_bag_v3',
    measurements: 'maravo_measurements_v1',
    unit: 'maravo_unit_v1',
  };

  /* ------------------------------------------------------------------------
     Catalog Data — Ready to Draft · Issue 04 (User-provided photography)
     ------------------------------------------------------------------------ */
  const PRODUCTS = [
    {
      id: 'mrv-01',
      code: 'MRV-01',
      name: 'The Crimson Weave Complete Set',
      category: 'sets',
      fabricGroup: 'crimson',
      price: 60000,
      fabric: 'Textured Waffle-Weave Cotton · 340 GSM',
      image: 'images/issue04-01.webp',
      alt: 'Full-length standing portrait of the Maravo crimson waffle-weave tunic, wide-leg trousers, and matching structured cap',
      description:
        'Our signature three-piece Issue 04 silhouette: relaxed half-sleeve tunic with concealed placket, wide-leg side-slit trousers, and matching structured cap—drafted to your exact measurements.',
      colors: [
        { name: 'Maravo Crimson', hex: '#A5192B' },
        { name: 'Oxblood', hex: '#5C0F0F' },
        { name: 'Petrol Slate', hex: '#26404D' },
      ],
    },
    {
      id: 'mrv-02',
      code: 'MRV-02',
      name: 'Structured Crimson Cap & Tunic',
      category: 'headwear',
      fabricGroup: 'crimson',
      price: 60000,
      fabric: 'Textured Waffle-Weave Cotton · 340 GSM',
      image: 'images/issue04-02.webp',
      alt: 'Close-up portrait showing the Maravo crimson textured tunic chest pocket, concealed placket, and matching structured cap',
      description:
        'Close view of the deep crimson lattice weave with crisp concealed button placket, single patch chest pocket, and a hand-blocked matching cap sized to your exact crown.',
      colors: [
        { name: 'Maravo Crimson', hex: '#A5192B' },
        { name: 'Unbleached Flax', hex: '#EDE4D4' },
        { name: 'Espresso Charcoal', hex: '#1B1613' },
      ],
    },
    {
      id: 'mrv-03',
      code: 'MRV-03',
      name: 'Concealed-Placket Kaftan Tunic',
      category: 'tops',
      fabricGroup: 'crimson',
      price: 60000,
      fabric: 'Heavy Textured Cotton Blend · 340 GSM',
      image: 'images/issue04-03.webp',
      alt: 'Front standing view of the crimson textured Maravo kaftan tunic with wide elbow-length sleeves and clean chest pocket',
      description:
        'Clean collarless neckline, extended shoulder line, deep side pockets, and crisp side vents built for effortless movement and sharp proportion.',
      colors: [
        { name: 'Maravo Crimson', hex: '#A5192B' },
        { name: 'Burnished Ochre', hex: '#C28A2E' },
        { name: 'Petrol Slate', hex: '#26404D' },
      ],
    },
    {
      id: 'mrv-04',
      code: 'MRV-04',
      name: 'Wide-Leg Lounge Tailored Set',
      category: 'sets',
      fabricGroup: 'crimson',
      price: 60000,
      fabric: 'Textured Waffle-Weave Cotton · 340 GSM',
      image: 'images/issue04-04.webp',
      alt: 'Seated portrait showcasing the relaxed drape of the Maravo crimson two-piece tunic and wide-leg trousers',
      description:
        'Two-piece tunic and wide-leg trouser cut with generous seat and thigh ease—engineered to hold a sculpted crease standing up or seated.',
      colors: [
        { name: 'Maravo Crimson', hex: '#A5192B' },
        { name: 'Oxblood', hex: '#5C0F0F' },
        { name: 'Unbleached Flax', hex: '#EDE4D4' },
      ],
    },
    {
      id: 'mrv-05',
      code: 'MRV-05',
      name: 'Side-Vent Wide Trousers',
      category: 'trousers',
      fabricGroup: 'crimson',
      price: 60000,
      fabric: 'Textured Waffle-Weave Cotton · 340 GSM',
      image: 'images/issue04-05.webp',
      alt: 'Side profile full-length shot of the Maravo wide-leg crimson waffle-weave trousers and matching tunic',
      description:
        'Straight-fall wide-leg trousers with pressed centre crease, side seam pockets, and deep double-turned hems cut strictly to your inseam and outseam.',
      colors: [
        { name: 'Maravo Crimson', hex: '#A5192B' },
        { name: 'Petrol Slate', hex: '#26404D' },
        { name: 'Espresso Charcoal', hex: '#1B1613' },
      ],
    },
    {
      id: 'mrv-06',
      code: 'MRV-06',
      name: 'Draped Half-Sleeve Tunic (Profile)',
      category: 'tops',
      fabricGroup: 'ochre',
      price: 60000,
      fabric: 'Textured Waffle-Weave Cotton · 340 GSM',
      image: 'images/issue04-06.webp',
      alt: 'Seated side profile showing the wide sleeve fall and side-slit tailoring of the crimson Maravo tunic',
      description:
        'Profile cut highlighting our signature wide-mouth elbow sleeve, balanced front-to-back hem drop, and reinforced side-slit bar tacks.',
      colors: [
        { name: 'Maravo Crimson', hex: '#A5192B' },
        { name: 'Burnished Ochre', hex: '#C28A2E' },
        { name: 'Warm Sand', hex: '#D8C7AE' },
      ],
    },
  ];

  const STANDARD_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

  const GUIDE_COPY = {
    neck: {
      label: 'Neck Circumference',
      text: 'Wrap the tape gently around the base of your neck where a shirt collar rests, keeping one finger underneath for breathing room.',
    },
    chest: {
      label: 'Chest / Bust',
      text: 'Measure horizontally across the fullest part of your chest with a soft tape held comfortably snug over a thin shirt.',
    },
    shoulder: {
      label: 'Shoulder Width',
      text: 'Measure across your upper back from the outer edge of one shoulder bone straight across to the other.',
    },
    sleeve: {
      label: 'Sleeve Length',
      text: 'With your arm slightly bent, measure from the shoulder seam tip down along the elbow to your wrist bone.',
    },
    waist: {
      label: 'Natural Waist',
      text: 'Find the narrowest crease of your torso (usually just above the navel) and measure around while standing relaxed.',
    },
    hip: {
      label: 'Seat / Hip',
      text: 'Stand with feet together and measure horizontally around the widest part of your hips and seat.',
    },
    inseam: {
      label: 'Inseam Length',
      text: 'Measure down the inside of your leg from the top of the inner thigh to the exact point you want your trouser hem to sit.',
    },
    outseam: {
      label: 'Outseam Length',
      text: 'Measure straight down the outer side of your leg from the natural waistband down to your ankle or shoe break.',
    },
    height: {
      label: 'Total Height',
      text: 'Stand flat-footed against a wall without shoes and measure straight up to the crown of your head.',
    },
  };

  const MEASURE_FIELDS = [
    'neck',
    'chest',
    'shoulder',
    'sleeve',
    'waist',
    'hip',
    'inseam',
    'outseam',
    'height',
  ];

  /* ------------------------------------------------------------------------
     State
     ------------------------------------------------------------------------ */
  let state = {
    unit: loadJSON(STORAGE_KEYS.unit, 'cm'),
    category: 'all',
    fabric: null,
    sort: 'featured',
    bag: loadJSON(STORAGE_KEYS.bag, []),
    measurements: loadJSON(STORAGE_KEYS.measurements, null),
    activeProduct: null,
    selectedColor: null,
    sizingMode: 'custom',
    selectedStandardSize: 'M',
    selectedFit: 'Relaxed',
  };

  /* ------------------------------------------------------------------------
     Utilities
     ------------------------------------------------------------------------ */
  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* ignore storage errors */
    }
  }

  function formatMoney(n) {
    return `₦${Number(n).toLocaleString('en-NG')}`;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function cmToIn(val) {
    return Math.round((val / 2.54) * 10) / 10;
  }

  function inToCm(val) {
    return Math.round(val * 2.54 * 10) / 10;
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-visible'), 3000);
  }

  function generateDocketRef() {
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

  /* ------------------------------------------------------------------------
     DOM References
     ------------------------------------------------------------------------ */
  const productGrid = document.getElementById('product-grid');
  const bagCountEl = document.getElementById('bag-count');
  const bagSubEl = document.getElementById('bag-sub');
  const bagItemsEl = document.getElementById('bag-items');
  const bagSubtotalEl = document.getElementById('bag-subtotal');
  const headerMeasureLink = document.getElementById('header-measure-link');

  const productDialog = document.getElementById('product-dialog');
  const bagDialog = document.getElementById('bag-dialog');
  const checkoutDialog = document.getElementById('checkout-dialog');

  const measureForm = document.getElementById('measurement-form');
  const docketStatus = document.getElementById('docket-status');
  const docketRefEl = document.getElementById('docket-ref');

  /* ------------------------------------------------------------------------
     Unit Switching (CM / IN)
     ------------------------------------------------------------------------ */
  function setUnit(nextUnit, convertValues = true) {
    const prevUnit = state.unit;
    state.unit = nextUnit;
    saveJSON(STORAGE_KEYS.unit, nextUnit);

    document.querySelectorAll('[data-unit-btn]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.unitBtn === nextUnit));
    });

    document.querySelectorAll('.unit-badge').forEach((el) => {
      el.textContent = nextUnit;
    });

    const guideUnit = document.getElementById('guide-unit-note');
    if (guideUnit) guideUnit.textContent = nextUnit.toUpperCase();

    if (convertValues && prevUnit !== nextUnit) {
      MEASURE_FIELDS.forEach((field) => {
        const input = document.getElementById(`m-${field}`);
        if (input && input.value !== '') {
          const num = parseFloat(input.value);
          if (!Number.isNaN(num)) {
            input.value = nextUnit === 'in' ? cmToIn(num) : inToCm(num);
          }
        }
      });

      if (state.measurements && state.measurements.values) {
        const converted = {};
        for (const [k, v] of Object.entries(state.measurements.values)) {
          const num = parseFloat(v);
          converted[k] = Number.isNaN(num) ? v : nextUnit === 'in' ? cmToIn(num) : inToCm(num);
        }
        state.measurements = { ...state.measurements, unit: nextUnit, values: converted };
        saveJSON(STORAGE_KEYS.measurements, state.measurements);
      }
    }

    // Update placeholder examples
    const placeholders =
      nextUnit === 'cm'
        ? { neck: '39', chest: '98', shoulder: '45', sleeve: '63', waist: '82', hip: '100', inseam: '81', outseam: '104', height: '178' }
        : { neck: '15.5', chest: '38.5', shoulder: '17.7', sleeve: '24.8', waist: '32.3', hip: '39.4', inseam: '31.9', outseam: '41', height: '70' };

    Object.entries(placeholders).forEach(([k, val]) => {
      const input = document.getElementById(`m-${k}`);
      if (input) input.placeholder = val;
    });
  }

  /* ------------------------------------------------------------------------
     Product Rendering & Filtering
     ------------------------------------------------------------------------ */
  function getProductTimestamp(p) {
    const t = p?.updatedAt || p?.createdAt;
    if (!t) return 0;
    if (typeof t.toMillis === 'function') return t.toMillis();
    if (typeof t.seconds === 'number') return t.seconds * 1000;
    const ms = new Date(t).getTime();
    return Number.isNaN(ms) ? 0 : ms;
  }

  function getFilteredProducts() {
    let list = PRODUCTS.slice();

    if (state.category !== 'all') {
      list = list.filter((p) => p.category === state.category);
    }

    if (state.fabric) {
      list = list.filter((p) => {
        if (state.fabric === 'ochre') {
          return p.fabricGroup === 'ochre' || p.colors.some((c) => c.name.toLowerCase().includes('ochre'));
        }
        return p.fabricGroup === state.fabric;
      });
    }

    if (state.sort === 'price-asc') {
      list.sort((a, b) => a.price - b.price);
    } else if (state.sort === 'price-desc') {
      list.sort((a, b) => b.price - a.price);
    } else {
      // Newest products first
      list.sort((a, b) => getProductTimestamp(b) - getProductTimestamp(a));
    }

    return list;
  }

  function renderProducts() {
    // Home page Latest Collection shows only the 6 most recent products
    const items = getFilteredProducts().slice(0, 6);

    if (!items.length) {
      productGrid.innerHTML = `
        <div style="grid-column: 1 / -1; padding: 3rem 0; border-bottom: 1px solid var(--rule); text-align: center;">
          <p class="eyebrow" style="margin-bottom: 0.75rem">No garments match this cloth &amp; category pairing</p>
          <button type="button" class="btn btn--outline" id="reset-filters-inline">Show All Capsule Pieces</button>
        </div>`;
      const resetBtn = document.getElementById('reset-filters-inline');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          state.category = 'all';
          state.fabric = null;
          syncFilterUI();
          renderProducts();
        });
      }
      return;
    }

    productGrid.innerHTML = items
      .map(
        (p) => `
        <article class="product-card">
          <div class="product-card__media" data-open-product="${escapeHtml(p.id)}">
            <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.alt)}" class="product-card__img" width="760" height="1013" loading="lazy" decoding="async" />
            <button type="button" class="product-card__quick" data-open-product="${escapeHtml(p.id)}">
              Select &amp; Order
            </button>
          </div>

          <div class="product-card__info">
            <div class="product-card__row">
              <h3 class="product-card__title">
                <button type="button" data-open-product="${escapeHtml(p.id)}">${escapeHtml(p.name)}</button>
              </h3>
              <span class="product-card__price">${formatMoney(p.price)}</span>
            </div>
            <p class="product-card__fabric">${escapeHtml(p.fabric)}</p>
            <div class="product-card__footer">
              <div class="color-dots" aria-label="Available colours">
                ${p.colors
                  .map(
                    (c) =>
                      `<span class="color-dot" title="${escapeHtml(c.name)}" style="background:${escapeHtml(c.hex)}"></span>`
                  )
                  .join('')}
              </div>
              <button type="button" class="product-card__cta" data-open-product="${escapeHtml(p.id)}">
                Order →
              </button>
            </div>
          </div>
        </article>`
      )
      .join('');
  }

  function syncFilterUI() {
    document.querySelectorAll('.filter-tab').forEach((tab) => {
      tab.setAttribute('aria-selected', String(tab.dataset.category === state.category));
    });
    document.querySelectorAll('.swatch-card').forEach((card) => {
      card.setAttribute('aria-pressed', String(card.dataset.fabric === state.fabric));
    });
  }

  /* ------------------------------------------------------------------------
     Product Modal
     ------------------------------------------------------------------------ */
  function openProductModal(productId) {
    const product = PRODUCTS.find((p) => p.id === productId);
    if (!product) return;

    state.activeProduct = product;
    state.selectedColor = product.colors[0];
    state.sizingMode = 'custom';
    state.selectedStandardSize = 'M';

    document.getElementById('pd-img').src = product.image;
    document.getElementById('pd-img').alt = product.alt;
    document.getElementById('pd-code').textContent = `${product.code} · Made to Order`;
    document.getElementById('pd-title').textContent = product.name;
    document.getElementById('pd-price').textContent = formatMoney(product.price);
    document.getElementById('pd-desc').textContent = product.description;
    document.getElementById('pd-note').value = '';

    renderProductColors();
    renderStandardSizes();
    syncProductSizingMode();

    productDialog.showModal();
  }

  function renderProductColors() {
    const container = document.getElementById('pd-colors');
    const label = document.getElementById('pd-color-label');
    if (!state.activeProduct) return;

    label.textContent = state.selectedColor.name;
    container.innerHTML = state.activeProduct.colors
      .map(
        (c) => `
        <button type="button" class="swatch-option" data-color="${c.name}" aria-pressed="${c.name === state.selectedColor.name}">
          <span class="dot" style="background:${c.hex}" aria-hidden="true"></span>
          <span>${c.name}</span>
        </button>`
      )
      .join('');

    container.querySelectorAll('.swatch-option').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedColor = state.activeProduct.colors.find((c) => c.name === btn.dataset.color);
        renderProductColors();
      });
    });
  }

  function renderStandardSizes() {
    const container = document.getElementById('pd-sizes');
    container.innerHTML = STANDARD_SIZES.map(
      (sz) => `
      <button type="button" class="swatch-option" data-size="${sz}" aria-pressed="${sz === state.selectedStandardSize}">
        ${sz}
      </button>`
    ).join('');

    container.querySelectorAll('[data-size]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedStandardSize = btn.dataset.size;
        renderStandardSizes();
      });
    });
  }

  function syncProductSizingMode() {
    const customBtn = document.getElementById('mode-custom-btn');
    const stdBtn = document.getElementById('mode-standard-btn');
    const customPanel = document.getElementById('pd-custom-panel');
    const stdPanel = document.getElementById('pd-standard-panel');
    const statusEl = document.getElementById('pd-measure-status');
    const previewEl = document.getElementById('pd-measure-preview');

    const isCustom = state.sizingMode === 'custom';
    customBtn.setAttribute('aria-pressed', String(isCustom));
    stdBtn.setAttribute('aria-pressed', String(!isCustom));
    customPanel.hidden = !isCustom;
    stdPanel.hidden = isCustom;

    if (state.measurements && state.measurements.values) {
      statusEl.textContent = `✓ Docket attached (${state.measurements.ref || 'Saved'})`;
      previewEl.textContent = formatMeasureSummary(state.measurements);
    } else {
      statusEl.textContent = 'No measurement sheet filed yet';
      previewEl.textContent =
        'You can add this garment to your order now and submit your measurements right after, or jump to the full sheet below.';
    }
  }

  /* ------------------------------------------------------------------------
     Shopping Bag
     ------------------------------------------------------------------------ */
  function addToBag(item) {
    const key = `${item.id}|${item.color}|${item.sizing}|${item.note}`;
    const existing = state.bag.find((b) => b.key === key);
    if (existing) {
      existing.qty += 1;
    } else {
      state.bag.push({ ...item, key, qty: 1 });
    }
    saveJSON(STORAGE_KEYS.bag, state.bag);
    renderBag();
    showToast(`Added ${item.name} to your order`);
  }

  function getBagSubtotal() {
    return state.bag.reduce((sum, item) => sum + item.price * item.qty, 0);
  }

  function renderBag() {
    const totalQty = state.bag.reduce((sum, item) => sum + item.qty, 0);
    bagCountEl.textContent = String(totalQty);
    bagSubEl.textContent = `${totalQty} ${totalQty === 1 ? 'garment' : 'garments'} queued`;
    bagSubtotalEl.textContent = formatMoney(getBagSubtotal());

    if (!state.bag.length) {
      bagItemsEl.innerHTML = `
        <div class="bag-empty">
          <p style="font-family: var(--font-display); font-size: 1.45rem; color: var(--ink); margin: 0 0 0.5rem">No garments selected yet.</p>
          <p style="font-size: 13.5px; margin: 0 0 1.25rem">Select any outfit from Issue 04 to begin cutting.</p>
          <button type="button" class="btn btn--outline" data-close-dialog="bag-dialog">Browse Garments</button>
        </div>`;
      return;
    }

    bagItemsEl.innerHTML = state.bag
      .map(
        (item, idx) => `
        <div class="bag-item">
          <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" class="bag-item__img" />
          <div>
            <h3 class="bag-item__name">${escapeHtml(item.name)}</h3>
            <div class="bag-item__meta">${escapeHtml(item.color)} · ${formatMoney(item.price)}</div>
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

  /* ------------------------------------------------------------------------
     Measurement Docket Form
     ------------------------------------------------------------------------ */
  function readMeasurementForm() {
    const values = {};
    MEASURE_FIELDS.forEach((field) => {
      const input = document.getElementById(`m-${field}`);
      if (input && input.value.trim() !== '') {
        values[field] = input.value.trim();
      }
    });
    const fullName = document.getElementById('m-name').value.trim();
    const email = document.getElementById('m-email').value.trim();
    const notes = document.getElementById('m-notes').value.trim();

    return {
      ref: (state.measurements && state.measurements.ref) || generateDocketRef(),
      unit: state.unit,
      fit: state.selectedFit,
      values,
      fullName,
      email,
      notes,
      savedAt: new Date().toISOString(),
    };
  }

  function hydrateMeasurementForm() {
    if (!state.measurements) {
      headerMeasureLink.classList.remove('has-profile');
      return;
    }

    const m = state.measurements;
    headerMeasureLink.classList.add('has-profile');
    docketRefEl.textContent = `REF: ${m.ref} · SAVED`;

    MEASURE_FIELDS.forEach((field) => {
      const input = document.getElementById(`m-${field}`);
      if (input && m.values && m.values[field] !== undefined) {
        input.value = m.values[field];
      }
    });

    if (m.fullName) document.getElementById('m-name').value = m.fullName;
    if (m.email) document.getElementById('m-email').value = m.email;
    if (m.notes) document.getElementById('m-notes').value = m.notes;

    if (m.fit) {
      state.selectedFit = m.fit;
      document.querySelectorAll('.fit-pill').forEach((pill) => {
        pill.setAttribute('aria-pressed', String(pill.dataset.fit === m.fit));
      });
    }
  }

  function validateCoreMeasurements(profile) {
    const missing = [];
    if (!profile.values.chest) missing.push('Chest / Bust');
    if (!profile.values.waist) missing.push('Natural Waist');
    if (!profile.values.hip) missing.push('Seat / Hip');
    return missing;
  }

  function highlightGuide(guideKey) {
    const copy = GUIDE_COPY[guideKey];
    if (!copy) return;

    document.querySelectorAll('.measure-line').forEach((line) => {
      line.classList.toggle('is-active', line.id === `line-${guideKey}`);
    });
    document.getElementById('measure-tip-label').textContent = copy.label;
    document.getElementById('measure-tip-text').textContent = copy.text;
  }

  /* ------------------------------------------------------------------------
     Checkout / Order Confirmation Dialog
     ------------------------------------------------------------------------ */
  function openCheckout(isMeasurementOnly = false) {
    const formView = document.getElementById('checkout-form-view');
    const confirmView = document.getElementById('checkout-confirm-view');
    formView.hidden = false;
    confirmView.hidden = true;

    const measureBox = document.getElementById('co-measure-box');
    if (state.measurements && state.measurements.values && Object.keys(state.measurements.values).length) {
      measureBox.innerHTML = `
        <strong>✓ Measurement Sheet Attached (${escapeHtml(state.measurements.ref)})</strong>
        <div>${escapeHtml(formatMeasureSummary(state.measurements))}</div>`;
    } else {
      measureBox.innerHTML = `
        <strong>Measurement Follow-Up</strong>
        <div>No measurements saved yet — our cutter can email your fit sheet after confirming, or <a href="#measure-docket" id="co-jump-measure" style="text-decoration:underline; color:var(--crimson)">submit measurements now</a>.</div>`;
      const jump = document.getElementById('co-jump-measure');
      if (jump) {
        jump.addEventListener('click', () => checkoutDialog.close());
      }
    }

    if (state.measurements) {
      if (state.measurements.fullName) document.getElementById('co-name').value = state.measurements.fullName;
      if (state.measurements.email) document.getElementById('co-email').value = state.measurements.email;
    }

    const subtotal = isMeasurementOnly && !state.bag.length ? 0 : getBagSubtotal();
    const totalEl = document.getElementById('co-total');
    totalEl.textContent = subtotal > 0 ? formatMoney(subtotal) : 'Quote on consultation';

    checkoutDialog.dataset.mode = isMeasurementOnly && !state.bag.length ? 'bespoke' : 'order';
    checkoutDialog.showModal();
  }

  /* ------------------------------------------------------------------------
     Event Bindings
     ------------------------------------------------------------------------ */
  function bindEvents() {
    // Mobile menu
    const mobileBtn = document.getElementById('mobile-menu-btn');
    const primaryNav = document.getElementById('primary-nav');
    mobileBtn.addEventListener('click', () => {
      const open = primaryNav.classList.toggle('is-open');
      mobileBtn.setAttribute('aria-expanded', String(open));
      mobileBtn.textContent = open ? 'Close' : 'Menu';
    });
    primaryNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        primaryNav.classList.remove('is-open');
        mobileBtn.setAttribute('aria-expanded', 'false');
        mobileBtn.textContent = 'Menu';
      });
    });

    // Unit toggles (header & form)
    document.querySelectorAll('[data-unit-btn]').forEach((btn) => {
      btn.addEventListener('click', () => setUnit(btn.dataset.unitBtn, true));
    });

    // Hero featured colorway switcher with auto-loop
    const HERO_SLIDES = [
      {
        productId: 'mrv-01',
        title: 'Crimson Red Set',
        price: 60000,
        image: 'images/hero-red.webp',
        alt: 'Maravo Crimson Red bespoke three-piece set collage showing front, side, and back views',
      },
      {
        productId: 'mrv-01',
        title: 'Royal Blue Set',
        price: 60000,
        image: 'images/hero-blue.webp',
        alt: 'Maravo Royal Blue bespoke three-piece set collage showing side, front, and back views',
      },
      {
        productId: 'mrv-01',
        title: 'Emerald Green Set',
        price: 60000,
        image: 'images/hero-green.webp',
        alt: 'Maravo Emerald Green bespoke three-piece set collage showing seated and standing views',
      },
    ];

    let activeHeroId = 'mrv-01';
    let activeHeroIdx = 0;
    let heroAutoTimer = null;
    const HERO_INTERVAL_MS = 4000;
    const heroShowcase = document.querySelector('.hero__showcase');
    const heroImgEl = document.getElementById('hero-main-img');
    const heroTagCodeEl = document.getElementById('hero-tag-code');
    const heroTagTitleEl = document.getElementById('hero-tag-title');
    const heroThumbs = Array.from(document.querySelectorAll('.hero__thumb'));

    function showHeroSlide(index) {
      if (!HERO_SLIDES.length) return;
      const safeIdx = (index + HERO_SLIDES.length) % HERO_SLIDES.length;
      const slide = HERO_SLIDES[safeIdx];

      activeHeroIdx = safeIdx;
      activeHeroId = slide.productId;
      heroThumbs.forEach((t, i) => t.classList.toggle('is-active', i === safeIdx));
      heroImgEl.src = slide.image;
      heroImgEl.alt = slide.alt;
      heroTagCodeEl.textContent = `Maravo Signature · ${formatMoney(slide.price)}`;
      heroTagTitleEl.textContent = slide.title;

      if (
        typeof window.gsap !== 'undefined' &&
        !window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        window.gsap.fromTo(
          heroImgEl,
          { opacity: 0.72, scale: 1.03 },
          { opacity: 1, scale: 1, duration: 0.55, ease: 'power2.out', clearProps: 'transform' }
        );
      }
    }

    function stopHeroAutoLoop() {
      if (heroAutoTimer) {
        clearInterval(heroAutoTimer);
        heroAutoTimer = null;
      }
    }

    function startHeroAutoLoop() {
      if (
        HERO_SLIDES.length < 2 ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        return;
      }
      stopHeroAutoLoop();
      heroAutoTimer = setInterval(() => {
        showHeroSlide(activeHeroIdx + 1);
      }, HERO_INTERVAL_MS);
    }

    heroThumbs.forEach((thumb, idx) => {
      thumb.addEventListener('click', () => {
        showHeroSlide(idx);
        startHeroAutoLoop();

    // Warm the other hero slides after initial load so transitions never flash
    window.addEventListener(
      'load',
      () => {
        HERO_SLIDES.slice(1).forEach((slide) => {
          const preload = new Image();
          preload.src = slide.image;
        });
      },
      { once: true }
    );
      });
    });

    if (heroShowcase) {
      heroShowcase.addEventListener('mouseenter', stopHeroAutoLoop);
      heroShowcase.addEventListener('mouseleave', startHeroAutoLoop);
      heroShowcase.addEventListener('focusin', stopHeroAutoLoop);
      heroShowcase.addEventListener('focusout', startHeroAutoLoop);
    }

    startHeroAutoLoop();

    // Warm the other hero slides after initial load so transitions never flash
    window.addEventListener(
      'load',
      () => {
        HERO_SLIDES.slice(1).forEach((slide) => {
          const preload = new Image();
          preload.src = slide.image;
        });
      },
      { once: true }
    );

    // Hero look button opens the currently displayed product
    document.getElementById('hero-look-btn').addEventListener('click', () => {
      openProductModal(activeHeroId);
    });

    // Category tabs
    document.querySelectorAll('.filter-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        state.category = tab.dataset.category;
        syncFilterUI();
        renderProducts();
        animateProductCards();
      });
    });

    // Sort select
    document.getElementById('sort-select').addEventListener('change', (e) => {
      state.sort = e.target.value;
      renderProducts();
      animateProductCards();
    });

    // Delegated open-product clicks
    productGrid.addEventListener('click', (e) => {
      const trigger = e.target.closest('[data-open-product]');
      if (trigger) openProductModal(trigger.dataset.openProduct);
    });

    // Product modal controls
    document.getElementById('mode-custom-btn').addEventListener('click', () => {
      state.sizingMode = 'custom';
      syncProductSizingMode();
    });
    document.getElementById('mode-standard-btn').addEventListener('click', () => {
      state.sizingMode = 'standard';
      syncProductSizingMode();
    });
    document.getElementById('pd-jump-measure-btn').addEventListener('click', () => {
      productDialog.close();
      document.getElementById('measure-docket').scrollIntoView({ behavior: 'smooth' });
      setTimeout(() => document.getElementById('m-chest').focus(), 450);
    });

    document.getElementById('pd-add-btn').addEventListener('click', () => {
      if (!state.activeProduct) return;
      const sizingLabel =
        state.sizingMode === 'custom'
          ? state.measurements
            ? `Custom (${state.measurements.ref})`
            : 'Custom — Submit Sheet'
          : `Base Size ${state.selectedStandardSize}`;

      addToBag({
        id: state.activeProduct.id,
        name: state.activeProduct.name,
        price: state.activeProduct.price,
        image: state.activeProduct.image,
        color: state.selectedColor.name,
        sizing: sizingLabel,
        note: document.getElementById('pd-note').value.trim(),
      });
      productDialog.close();
      bagDialog.showModal();
    });

    // Bag controls
    document.getElementById('open-bag-btn').addEventListener('click', () => {
      renderBag();
      bagDialog.showModal();
    });

    bagItemsEl.addEventListener('click', (e) => {
      const closeBtn = e.target.closest('[data-close-dialog]');
      if (closeBtn) {
        document.getElementById(closeBtn.dataset.closeDialog).close();
        return;
      }

      const deltaBtn = e.target.closest('[data-qty-delta]');
      if (deltaBtn) {
        const idx = Number(deltaBtn.dataset.idx);
        const delta = Number(deltaBtn.dataset.qtyDelta);
        if (state.bag[idx]) {
          state.bag[idx].qty += delta;
          if (state.bag[idx].qty <= 0) state.bag.splice(idx, 1);
          saveJSON(STORAGE_KEYS.bag, state.bag);
          renderBag();
        }
        return;
      }

      const removeBtn = e.target.closest('[data-remove-idx]');
      if (removeBtn) {
        const idx = Number(removeBtn.dataset.removeIdx);
        state.bag.splice(idx, 1);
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
      openCheckout(false);
    });

    // Close dialog buttons + backdrop click
    document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const dlg = document.getElementById(btn.dataset.closeDialog);
        if (dlg) dlg.close();
      });
    });

    [productDialog, bagDialog, checkoutDialog].forEach((dlg) => {
      dlg.addEventListener('click', (e) => {
        if (e.target === dlg) dlg.close();
      });
    });

    // Measurement diagram guide hover/focus
    document.querySelectorAll('[data-guide]').forEach((input) => {
      input.addEventListener('focus', () => highlightGuide(input.dataset.guide));
      input.addEventListener('pointerenter', () => highlightGuide(input.dataset.guide));
    });

    // Fit preference pills
    document.querySelectorAll('.fit-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        state.selectedFit = pill.dataset.fit;
        document.querySelectorAll('.fit-pill').forEach((p) => {
          p.setAttribute('aria-pressed', String(p === pill));
        });
      });
    });

    // Save measurements form
    measureForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const profile = readMeasurementForm();
      const missing = validateCoreMeasurements(profile);
      if (missing.length) {
        docketStatus.style.color = 'var(--crimson)';
        docketStatus.textContent = `Please enter: ${missing.join(', ')} so our cutter can draft your block.`;
        const firstMissing = missing[0].toLowerCase().includes('chest')
          ? 'm-chest'
          : missing[0].toLowerCase().includes('waist')
          ? 'm-waist'
          : 'm-hip';
        document.getElementById(firstMissing).focus();
        return;
      }

      state.measurements = profile;
      saveJSON(STORAGE_KEYS.measurements, profile);

      // Attach saved ref to any queued custom bag items missing a ref
      let updatedBag = false;
      state.bag.forEach((item) => {
        if (item.sizing.startsWith('Custom')) {
          item.sizing = `Custom (${profile.ref})`;
          updatedBag = true;
        }
      });
      if (updatedBag) {
        saveJSON(STORAGE_KEYS.bag, state.bag);
        renderBag();
      }

      hydrateMeasurementForm();
      docketStatus.style.color = 'var(--petrol)';
      docketStatus.textContent = `Saved (${profile.ref}). Attached to every custom garment in your order.`;
      showToast(`Measurement sheet ${profile.ref} saved.`);

      // Sync to Firestore if Firebase is configured
      if (window.MaravoBackend?.ready) {
        window.MaravoBackend.saveMeasurement(profile).catch((err) => {
          console.warn('Firestore measurement sync failed:', err);
        });
      }
    });

    // Direct measurement order button
    document.getElementById('direct-order-btn').addEventListener('click', () => {
      const profile = readMeasurementForm();
      const missing = validateCoreMeasurements(profile);
      if (missing.length) {
        docketStatus.style.color = 'var(--crimson)';
        docketStatus.textContent = `Please enter ${missing.join(', ')} before submitting your docket.`;
        return;
      }
      state.measurements = profile;
      saveJSON(STORAGE_KEYS.measurements, profile);
      hydrateMeasurementForm();
      openCheckout(true);
    });

    // Checkout form submission -> Paystack (when live) or local order docket confirmation
    document.getElementById('checkout-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = e.target.querySelector('button[type="submit"]');
      const name = document.getElementById('co-name').value.trim();
      const email = document.getElementById('co-email').value.trim();
      const city = document.getElementById('co-city').value.trim();
      const address = document.getElementById('co-address').value.trim();
      const phone = document.getElementById('co-phone').value.trim();
      let orderNum = generateDocketRef();
      const isBespoke = checkoutDialog.dataset.mode === 'bespoke';
      let numericTotal = isBespoke ? 0 : getBagSubtotal();
      let paymentNote = '';
      const itemsSummary = isBespoke
        ? 'Custom Commission — Measurement Docket Only'
        : state.bag
            .map(
              (b) =>
                `${Number(b.qty)}× ${escapeHtml(b.name)} (${escapeHtml(b.color)}, ${escapeHtml(b.sizing)})`
            )
            .join('<br>');

      // Live Paystack + Cloud Functions checkout when configured
      if (!isBespoke && window.MaravoBackend?.canUsePaystack?.()) {
        const origLabel = submitBtn.textContent;
        submitBtn.disabled = true;
        submitBtn.textContent = 'Opening Paystack...';
        try {
          const result = await window.MaravoBackend.startPaystackCheckout({
            clientName: name,
            email,
            phone,
            address,
            city,
            items: state.bag.map((b) => ({
              id: b.id,
              qty: b.qty,
              color: b.color,
              sizing: b.sizing,
              note: b.note || '',
            })),
            measurements: state.measurements
              ? {
                  unit: state.measurements.unit || state.unit,
                  fit: state.measurements.fit || 'Relaxed',
                  values: state.measurements.values || {},
                  notes: state.measurements.notes || '',
                }
              : null,
          });
          if (result?.redirecting) return;
          orderNum = result.reference || orderNum;
          numericTotal = Number(result.total ?? numericTotal);
          paymentNote = result.paid
            ? 'Paid via Paystack ✓'
            : 'Payment pending verification';
        } catch (err) {
          showToast(err.message || 'Unable to process Paystack payment.');
          submitBtn.disabled = false;
          submitBtn.textContent = origLabel;
          return;
        } finally {
          submitBtn.disabled = false;
          submitBtn.textContent = origLabel;
        }
      }

      const total = isBespoke ? 'Bespoke Consultation' : formatMoney(numericTotal);

      // Keep local copy synced for immediate demo/admin preview
      const adminOrders = loadJSON('maravo_orders_v1', []);
      adminOrders.unshift({
        ref: orderNum,
        createdAt: new Date().toISOString(),
        clientName: name,
        email,
        phone,
        address,
        city,
        status: paymentNote.includes('Paid') ? 'Confirmed' : 'Pending',
        total: numericTotal,
        items: isBespoke
          ? [{ name: 'Custom Commission', color: 'TBD', sizing: 'Custom Measurements', qty: 1, price: 0 }]
          : state.bag.map((b) => ({ name: b.name, color: b.color, sizing: b.sizing, qty: b.qty, price: b.price })),
        measurements: state.measurements
          ? {
              unit: state.measurements.unit || state.unit,
              fit: state.measurements.fit || 'Relaxed',
              values: state.measurements.values || {},
              notes: state.measurements.notes || '',
            }
          : null,
      });
      saveJSON('maravo_orders_v1', adminOrders);

      document.getElementById('confirmation-docket').innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:baseline; gap:1rem">
          <strong style="font-family:var(--font-display); font-size:1.35rem">Maravo Order Docket</strong>
          <span class="mono" style="font-size:11px; color:var(--crimson)">${escapeHtml(orderNum)}</span>
        </div>
        ${paymentNote ? `<div class="mono" style="font-size:11px; color:var(--petrol); margin-top:0.35rem">${escapeHtml(paymentNote)}</div>` : ''}
        <div class="confirmation-docket__grid">
          <div><div class="eyebrow">Client</div>${escapeHtml(name)}</div>
          <div><div class="eyebrow">Email</div>${escapeHtml(email)}</div>
          <div><div class="eyebrow">Dispatch To</div>${escapeHtml(address)}, ${escapeHtml(city)}</div>
          <div><div class="eyebrow">Total</div>${escapeHtml(total)}</div>
        </div>
        <div style="margin-bottom:0.85rem">
          <div class="eyebrow" style="margin-bottom:0.25rem">Pieces Queued</div>
          <div style="font-size:13.5px; line-height:1.5">${itemsSummary}</div>
        </div>
        <div>
          <div class="eyebrow" style="margin-bottom:0.25rem">Measurements on File</div>
          <div class="mono" style="font-size:11px; color:var(--petrol)">${escapeHtml(formatMeasureSummary(state.measurements))}</div>
        </div>
      `;

      document.getElementById('checkout-form-view').hidden = true;
      document.getElementById('checkout-confirm-view').hidden = false;

      if (!isBespoke) {
        state.bag = [];
        saveJSON(STORAGE_KEYS.bag, state.bag);
        renderBag();
      }
      showToast(`Order docket ${orderNum} filed.`);
    });

    // Newsletter form
    document.getElementById('newsletter-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('newsletter-email');
      if (!input.value.trim()) return;
      document.getElementById('newsletter-msg').textContent =
        'Subscribed. We will reach out when new pieces arrive.';
      input.value = '';
    });

    // Contact form
    const contactForm = document.getElementById('contact-form');
    const contactStatus = document.getElementById('contact-status');
    if (contactForm) {
      contactForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('c-name').value.trim();
        const phone = document.getElementById('c-phone').value.trim();
        const email = document.getElementById('c-email').value.trim();
        const message = document.getElementById('c-message').value.trim();

        // Save inquiry locally for immediate admin.html demo preview
        const adminMessages = loadJSON('maravo_messages_v1', []);
        adminMessages.unshift({
          id: `msg-${Date.now().toString(36)}`,
          name,
          phone,
          email,
          message,
          createdAt: new Date().toISOString(),
          read: false,
        });
        saveJSON('maravo_messages_v1', adminMessages);

        // Sync to Firestore when Firebase is configured
        if (window.MaravoBackend?.ready) {
          window.MaravoBackend.saveMessage({ name, email, phone, message }).catch((err) => {
            console.warn('Firestore message sync failed:', err);
          });
        }

        contactStatus.textContent = `Thanks${name ? `, ${name}` : ''}. Your message has been received and we will respond shortly.`;
        showToast('Message sent to Maravo.');
        contactForm.reset();
      });
    }

    // Back to top button
    const backToTopBtn = document.getElementById('back-to-top');
    if (backToTopBtn) {
      window.addEventListener(
        'scroll',
        () => {
          backToTopBtn.classList.toggle('is-visible', window.scrollY > 420);
        },
        { passive: true }
      );
      backToTopBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    // Testimonials slider (responsive 3 / 2 / 1 visible cards + swipe + auto-loop)
    const testiViewport = document.getElementById('testi-viewport');
    const testiTrack = document.getElementById('testi-track');
    const testiPrev = document.getElementById('testi-prev');
    const testiNext = document.getElementById('testi-next');
    const testiDotsEl = document.getElementById('testi-dots');

    if (testiTrack && testiViewport && testiDotsEl) {
      const cards = Array.from(testiTrack.querySelectorAll('.testimonial-card'));
      let currentIdx = 0;
      let autoTimer = null;
      let touchStartX = 0;

      function getVisibleCount() {
        if (window.innerWidth <= 760) return 1;
        if (window.innerWidth <= 1024) return 2;
        return 3;
      }

      function getMaxIndex() {
        return Math.max(0, cards.length - getVisibleCount());
      }

      function renderDots() {
        const maxIdx = getMaxIndex();
        testiDotsEl.innerHTML = '';
        for (let i = 0; i <= maxIdx; i += 1) {
          const dot = document.createElement('button');
          dot.type = 'button';
          dot.className = 'slider-dot';
          dot.setAttribute('role', 'tab');
          dot.setAttribute('aria-label', `Go to slide ${i + 1}`);
          dot.setAttribute('aria-selected', String(i === currentIdx));
          dot.addEventListener('click', () => {
            goToSlide(i);
            restartAuto();
          });
          testiDotsEl.appendChild(dot);
        }
      }

      function goToSlide(index) {
        const maxIdx = getMaxIndex();
        if (index > maxIdx) currentIdx = 0;
        else if (index < 0) currentIdx = maxIdx;
        else currentIdx = index;

        const gap = parseFloat(window.getComputedStyle(testiTrack).gap) || 0;
        const cardWidth = cards[0].getBoundingClientRect().width;
        const offset = currentIdx * (cardWidth + gap);
        testiTrack.style.transform = `translate3d(-${offset}px, 0, 0)`;

        testiDotsEl.querySelectorAll('.slider-dot').forEach((dot, i) => {
          dot.setAttribute('aria-selected', String(i === currentIdx));
        });
      }

      function stopAuto() {
        if (autoTimer) {
          clearInterval(autoTimer);
          autoTimer = null;
        }
      }

      function restartAuto() {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        stopAuto();
        autoTimer = setInterval(() => goToSlide(currentIdx + 1), 5000);
      }

      if (testiPrev) {
        testiPrev.addEventListener('click', () => {
          goToSlide(currentIdx - 1);
          restartAuto();
        });
      }

      if (testiNext) {
        testiNext.addEventListener('click', () => {
          goToSlide(currentIdx + 1);
          restartAuto();
        });
      }

      testiViewport.addEventListener(
        'touchstart',
        (e) => {
          touchStartX = e.changedTouches[0].clientX;
          stopAuto();
        },
        { passive: true }
      );

      testiViewport.addEventListener(
        'touchend',
        (e) => {
          const deltaX = e.changedTouches[0].clientX - touchStartX;
          if (Math.abs(deltaX) > 40) {
            goToSlide(deltaX < 0 ? currentIdx + 1 : currentIdx - 1);
          }
          restartAuto();
        },
        { passive: true }
      );

      testiViewport.addEventListener('mouseenter', stopAuto);
      testiViewport.addEventListener('mouseleave', restartAuto);
      window.addEventListener('resize', () => {
        renderDots();
        goToSlide(Math.min(currentIdx, getMaxIndex()));
      });

      renderDots();
      goToSlide(0);
      restartAuto();
    }
  }

  /* ------------------------------------------------------------------------
     GSAP Animations — restrained editorial motion across every section
     ------------------------------------------------------------------------ */
  function animateProductCards() {
    if (
      typeof window.gsap === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const cards = productGrid.querySelectorAll('.product-card');
    if (!cards.length) return;
    window.gsap.fromTo(
      cards,
      { y: 26, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.65,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform',
      }
    );
  }

  function initAnimations() {
    if (
      typeof window.gsap === 'undefined' ||
      typeof window.ScrollTrigger === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);

    // 1. Utility bar & sticky header entrance
    gsap.from('.utility-strip, .site-header', {
      y: -14,
      opacity: 0,
      duration: 0.65,
      stagger: 0.08,
      ease: 'power2.out',
      clearProps: 'transform',
    });

    // 2. Hero staggered entrance + subtle photo reveal
    const heroTl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    heroTl
      .from('.hero__copy .eyebrow', { y: 16, opacity: 0, duration: 0.55 }, 0.12)
      .from('.hero__title', { y: 28, opacity: 0, duration: 0.8 }, 0.2)
      .from('.hero__lead', { y: 20, opacity: 0, duration: 0.65 }, 0.34)
      .from('.hero__actions > *', { y: 16, opacity: 0, duration: 0.55, stagger: 0.1 }, 0.44)
      .from('.hero__ledger > div', { y: 14, opacity: 0, duration: 0.5, stagger: 0.08 }, 0.55)
      .fromTo(
        '.hero__img',
        { scale: 1.07, opacity: 0.85 },
        { scale: 1, opacity: 1, duration: 1.1, ease: 'power2.out', clearProps: 'transform' },
        0.1
      )
      .from('.hero__tag', { y: 14, opacity: 0, duration: 0.6 }, 0.65);

    // Subtle hero collage reveal complete (no vertical parallax crop)

    // 3. Collection section header & product grid
    gsap.fromTo(
      '.collection .section-head > *',
      { y: 22, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.7,
        stagger: 0.1,
        ease: 'power3.out',
        immediateRender: false,
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.collection',
          start: 'top 90%',
          end: 'bottom 10%',
          toggleActions: 'restart none restart none',
        },
      }
    );

    gsap.fromTo(
      '.product-grid .product-card',
      { y: 30, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.7,
        stagger: 0.08,
        ease: 'power3.out',
        immediateRender: false,
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.product-grid',
          start: 'top 90%',
          end: 'bottom 10%',
          toggleActions: 'restart none restart none',
        },
      }
    );

    // 4. Tailoring & Measurement section
    gsap.fromTo(
      '.tailoring__top > div:first-child, .process-steps > div',
      { y: 24, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.7,
        stagger: 0.08,
        ease: 'power3.out',
        immediateRender: false,
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.tailoring',
          start: 'top 90%',
          end: 'bottom 10%',
          toggleActions: 'restart none restart none',
        },
      }
    );

    gsap.fromTo(
      '.docket',
      { y: 32, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.8,
        ease: 'power3.out',
        immediateRender: false,
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.docket',
          start: 'top 92%',
          end: 'bottom 10%',
          toggleActions: 'restart none restart none',
        },
      }
    );

    gsap.fromTo(
      '.body-diagram svg',
      { scale: 0.94, opacity: 0 },
      {
        scale: 1,
        opacity: 1,
        duration: 0.75,
        ease: 'power2.out',
        immediateRender: false,
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.docket__guide',
          start: 'top 92%',
          end: 'bottom 10%',
          toggleActions: 'restart none restart none',
        },
      }
    );

    // 5. About Maravo section
    gsap.fromTo(
      '.atelier__media',
      { x: -24, opacity: 0 },
      {
        x: 0,
        opacity: 1,
        duration: 0.8,
        ease: 'power3.out',
        immediateRender: false,
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.atelier',
          start: 'top 90%',
          end: 'bottom 10%',
          toggleActions: 'restart none restart none',
        },
      }
    );

    gsap.fromTo(
      '.atelier__grid > div > *',
      { y: 20, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.7,
        stagger: 0.08,
        ease: 'power3.out',
        immediateRender: false,
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.atelier',
          start: 'top 90%',
          end: 'bottom 10%',
          toggleActions: 'restart none restart none',
        },
      }
    );

    // 5b. Founder & CEO section reveal
    gsap.fromTo(
      '.founder__grid > *',
      { y: 24, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.75,
        stagger: 0.12,
        ease: 'power3.out',
        immediateRender: false,
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.founder',
          start: 'top 90%',
          end: 'bottom 10%',
          toggleActions: 'restart none restart none',
        },
      }
    );

    // 5b2. Testimonials section reveal
    gsap.fromTo(
      '.testimonials .section-head > *, .testimonials__viewport, .slider-dots',
      { y: 22, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.7,
        stagger: 0.09,
        ease: 'power3.out',
        immediateRender: false,
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.testimonials',
          start: 'top 90%',
          end: 'bottom 10%',
          toggleActions: 'restart none restart none',
        },
      }
    );

    // 5c. FAQ section reveal
    gsap.fromTo(
      '.faq__intro, .faq__item',
      { y: 20, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.65,
        stagger: 0.06,
        ease: 'power3.out',
        immediateRender: false,
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.faq',
          start: 'top 90%',
          end: 'bottom 10%',
          toggleActions: 'restart none restart none',
        },
      }
    );

    // 6. Contact section reveal
    gsap.fromTo(
      '.contact__grid > *',
      { y: 24, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.75,
        stagger: 0.12,
        ease: 'power3.out',
        immediateRender: false,
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.contact',
          start: 'top 90%',
          end: 'bottom 10%',
          toggleActions: 'restart none restart none',
        },
      }
    );

    // 7. Footer reveal
    gsap.fromTo(
      '.footer__grid > div, .footer__bottom, .footer__wordmark',
      { y: 18, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.65,
        stagger: 0.07,
        ease: 'power2.out',
        immediateRender: false,
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.site-footer',
          start: 'top 95%',
          end: 'bottom 5%',
          toggleActions: 'restart none restart none',
        },
      }
    );
  }

  /* ------------------------------------------------------------------------
     Sync products from localStorage (admin.html) in local demo mode
     ------------------------------------------------------------------------ */
  function normalizeProduct(p) {
    return {
      ...p,
      alt: p.alt || p.name,
      fabricGroup: p.fabricGroup || 'crimson',
      colors:
        Array.isArray(p.colors) && p.colors.length
          ? p.colors
          : [
              { name: 'Maravo Crimson', hex: '#A5192B' },
              { name: 'Royal Blue', hex: '#14338B' },
              { name: 'Emerald Green', hex: '#0F5A38' },
            ],
    };
  }

  function applyLocalAdminProducts() {
    const saved = loadJSON('maravo_products_v1', null);
    if (!Array.isArray(saved) || !saved.length) return;
    PRODUCTS.length = 0;
    saved
      .filter((p) => p.active !== false)
      .forEach((p) => PRODUCTS.push(normalizeProduct(p)));
  }

  /* ------------------------------------------------------------------------
     Backend Bootstrap (Firebase + Paystack redirect verification)
     ------------------------------------------------------------------------ */
  async function connectBackend() {
    if (!window.MaravoBackend) return;
    const isLive = await window.MaravoBackend.init();
    if (!isLive) return;

    // Load live catalog from Firestore if seeded
    try {
      const remoteProducts = await window.MaravoBackend.fetchActiveProducts();
      if (remoteProducts && remoteProducts.length) {
        PRODUCTS.length = 0;
        remoteProducts.forEach((p) => PRODUCTS.push(normalizeProduct(p)));
        renderProducts();
      }
    } catch (err) {
      console.warn('Could not load Firestore products:', err);
    }

    // Handle Paystack redirect verification (?reference=MRV-...)
    const params = new URLSearchParams(window.location.search);
    const ref = params.get('reference') || params.get('trxref');
    if (ref && window.MaravoBackend.canUsePaystack()) {
      try {
        const verified = await window.MaravoBackend.verifyPaystackPayment(ref);
        if (verified.paid) {
          state.bag = [];
          saveJSON(STORAGE_KEYS.bag, state.bag);
          renderBag();
          showToast(`Payment confirmed for order ${ref}!`);
        }
      } catch (err) {
        console.warn('Paystack redirect verify failed:', err);
      }
    }
  }

  /* ------------------------------------------------------------------------
     Init
     ------------------------------------------------------------------------ */
  applyLocalAdminProducts();
  setUnit(state.unit, false);
  syncFilterUI();
  renderProducts();
  renderBag();
  hydrateMeasurementForm();
  bindEvents();
  initAnimations();

  // Live-update storefront products when changed in admin.html in another tab
  window.addEventListener('storage', (e) => {
    if (e.key === 'maravo_products_v1' && !window.MaravoBackend?.ready) {
      applyLocalAdminProducts();
      renderProducts();
    }
  });

  if (window.MaravoBackend) {
    connectBackend();
  } else {
    window.addEventListener('maravo:backend-loaded', connectBackend, { once: true });
  }
})();
