/* ==========================================================================
   MARAVO ADMIN — Interactive Dashboard Logic
   Shares localStorage keys with index.html so orders, measurements,
   contact messages, and catalog updates work seamlessly in one browser.
   ========================================================================== */

(function () {
  'use strict';

  const KEYS = {
    orders: 'maravo_orders_v1',
    products: 'maravo_products_v1',
    measurements: 'maravo_measurements_list_v1',
    singleMeasurement: 'maravo_measurements_v1',
    messages: 'maravo_messages_v1',
    settings: 'maravo_settings_v1',
  };

  const STATUS_OPTIONS = ['Pending', 'Confirmed', 'In Tailoring', 'Ready', 'Delivered', 'Cancelled'];

  const DEFAULT_PRODUCTS = [
    {
      id: 'mrv-01',
      code: 'MRV-01',
      name: 'The Crimson Weave Complete Set',
      category: 'sets',
      price: 60000,
      fabric: 'Textured Waffle-Weave Cotton · 340 GSM',
      image: 'images/issue04-01.webp',
      description: 'Three-piece relaxed half-sleeve tunic, wide-leg trousers, and matching structured cap tailored to your exact measurements.',
      active: true,
    },
    {
      id: 'mrv-02',
      code: 'MRV-02',
      name: 'Structured Crimson Cap & Tunic',
      category: 'headwear',
      price: 60000,
      fabric: 'Textured Waffle-Weave Cotton · 340 GSM',
      image: 'images/issue04-02.webp',
      description: 'Deep crimson lattice weave tunic with concealed button placket and hand-blocked matching cap sized to your crown.',
      active: true,
    },
    {
      id: 'mrv-03',
      code: 'MRV-03',
      name: 'Concealed-Placket Kaftan Tunic',
      category: 'tops',
      price: 60000,
      fabric: 'Heavy Textured Cotton Blend · 340 GSM',
      image: 'images/issue04-03.webp',
      description: 'Clean collarless neckline, extended shoulder line, deep side pockets, and crisp side vents.',
      active: true,
    },
    {
      id: 'mrv-04',
      code: 'MRV-04',
      name: 'Wide-Leg Lounge Tailored Set',
      category: 'sets',
      price: 60000,
      fabric: 'Textured Waffle-Weave Cotton · 340 GSM',
      image: 'images/issue04-04.webp',
      description: 'Two-piece tunic and wide-leg trouser cut with generous seat and thigh ease.',
      active: true,
    },
    {
      id: 'mrv-05',
      code: 'MRV-05',
      name: 'Side-Vent Wide Trousers',
      category: 'trousers',
      price: 60000,
      fabric: 'Textured Waffle-Weave Cotton · 340 GSM',
      image: 'images/issue04-05.webp',
      description: 'Straight-fall wide-leg trousers with pressed centre crease and deep double-turned hems.',
      active: true,
    },
    {
      id: 'mrv-06',
      code: 'MRV-06',
      name: 'Draped Half-Sleeve Tunic (Profile)',
      category: 'tops',
      price: 60000,
      fabric: 'Textured Waffle-Weave Cotton · 340 GSM',
      image: 'images/issue04-06.webp',
      description: 'Wide-mouth elbow sleeve, balanced front-to-back hem drop, and reinforced side-slit bar tacks.',
      active: true,
    },
  ];

  const DEFAULT_ORDERS = [];

  const DEFAULT_MESSAGES = [];

  const DEFAULT_SETTINGS = {
    brand: 'MARAVO',
    phone: '+2348000000000',
    email: 'orders@maravo.com',
    freeShipThreshold: 250000,
    localFee: 4000,
    interstateFee: 8500,
  };

  /* ------------------------------------------------------------------------
     Storage Helpers
     ------------------------------------------------------------------------ */
  function load(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function save(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
      return true;
    } catch (err) {
      console.warn('localStorage save failed:', err);
      toast('Storage limit reached — try a smaller image or connect Firebase.');
      return false;
    }
  }

  function compressImageToDataUrl(file, maxWidth = 840, quality = 0.78) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Could not read selected image.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Invalid image file.'));
        img.onload = () => {
          const scale = img.width > maxWidth ? maxWidth / img.width : 1;
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          // Prefer WebP when supported for tiny localStorage footprint
          let dataUrl = canvas.toDataURL('image/webp', quality);
          if (!dataUrl.startsWith('data:image/webp')) {
            dataUrl = canvas.toDataURL('image/jpeg', quality);
          }
          resolve(dataUrl);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function updateProductPreview(src) {
    const wrap = document.getElementById('pf-image-preview-wrap');
    const img = document.getElementById('pf-image-preview');
    if (!wrap || !img) return;
    if (src) {
      img.src = src;
      wrap.style.display = 'block';
    } else {
      img.removeAttribute('src');
      wrap.style.display = 'none';
    }
  }

  function seedIfEmpty() {
    if (!localStorage.getItem(KEYS.orders)) save(KEYS.orders, []);
    if (!localStorage.getItem(KEYS.messages)) save(KEYS.messages, []);
    if (!localStorage.getItem(KEYS.settings)) save(KEYS.settings, DEFAULT_SETTINGS);
  }

  seedIfEmpty();

  /* ------------------------------------------------------------------------
     State
     ------------------------------------------------------------------------ */
  let state = {
    view: 'overview',
    orderStatusFilter: 'all',
    orderSearch: '',
    measureSearch: '',
    unit: 'cm',
    orders: [],
    products: [],
    messages: [],
    admins: [],
    settings: load(KEYS.settings, DEFAULT_SETTINGS),
    activeOrderRef: null,
  };

  const VIEW_META = {
    overview: ['Overview', 'Orders, revenue & tailoring status at a glance'],
    orders: ['Orders', 'Track payments, tailoring progress & dispatch'],
    products: ['Products', 'Add, edit, or hide outfits shown on the storefront'],
    measurements: ['Measurements', 'Client body measurements ready for the cutting table'],
    messages: ['Messages', 'Customer inquiries from the contact form'],
    settings: ['Settings', 'Store contact details, delivery rates & data export'],
  };

  /* ------------------------------------------------------------------------
     Utilities
     ------------------------------------------------------------------------ */
  function fmtMoney(n) {
    return `₦${Number(n || 0).toLocaleString('en-NG')}`;
  }

  function fmtDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function statusClass(status) {
    return `status-badge status-badge--${String(status || 'pending').toLowerCase().replace(/\s+/g, '-')}`;
  }

  function cmToIn(val) {
    return (Number(val) / 2.54).toFixed(1);
  }

  function inToCm(val) {
    return (Number(val) * 2.54).toFixed(1);
  }

  function displayMeasure(val, fromUnit, toUnit) {
    if (val === undefined || val === null || val === '') return '—';
    const num = Number(val);
    if (Number.isNaN(num)) return `${val}`;
    if (fromUnit === toUnit) return `${num} ${toUnit}`;
    return toUnit === 'in' ? `${cmToIn(num)} in` : `${inToCm(num)} cm`;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function waLink(phone, text) {
    const clean = String(phone || '').replace(/[^\d]/g, '');
    return `https://wa.me/${clean}?text=${encodeURIComponent(text)}`;
  }

  let toastTimer = null;
  function toast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-visible'), 2800);
  }

  function getAllMeasurements() {
    const savedList = load(KEYS.measurements, []);
    const single = load(KEYS.singleMeasurement, null);
    const entries = [];

    if (single && single.values && Object.keys(single.values).length) {
      entries.push({
        ref: single.ref || 'MRV-LOCAL',
        name: single.fullName || 'Storefront Client',
        email: single.email || '',
        phone: '',
        unit: single.unit || 'cm',
        fit: single.fit || 'Relaxed',
        values: single.values,
        notes: single.notes || '',
        date: single.savedAt || new Date().toISOString(),
        source: 'Storefront Form',
      });
    }

    savedList.forEach((m) => {
      if (!entries.some((e) => e.ref === m.ref)) {
        entries.push(m);
      }
    });

    state.orders.forEach((o) => {
      if (o.measurements && o.measurements.values && Object.keys(o.measurements.values).length) {
        entries.push({
          ref: o.ref,
          name: o.clientName,
          email: o.email || '',
          phone: o.phone || '',
          unit: o.measurements.unit || 'cm',
          fit: o.measurements.fit || 'Relaxed',
          values: o.measurements.values,
          notes: o.measurements.notes || '',
          date: o.createdAt,
          source: 'Order',
        });
      }
    });

    return entries;
  }

  /* ------------------------------------------------------------------------
     Rendering
     ------------------------------------------------------------------------ */
  function syncNavBadges() {
    const pendingCount = state.orders.filter((o) => o.status === 'Pending').length;
    const unreadCount = state.messages.filter((m) => !m.read).length;

    const ordersBadge = document.getElementById('nav-orders-count');
    ordersBadge.textContent = pendingCount;
    ordersBadge.style.display = pendingCount ? 'inline-block' : 'none';

    document.getElementById('nav-products-count').textContent = state.products.length;

    const msgBadge = document.getElementById('nav-messages-count');
    msgBadge.textContent = unreadCount;
    msgBadge.style.display = unreadCount ? 'inline-block' : 'none';
  }

  function renderOverview() {
    const activeOrders = state.orders.filter((o) => o.status !== 'Cancelled');
    const revenue = activeOrders.reduce((s, o) => s + Number(o.total || 0), 0);
    const pending = state.orders.filter((o) => o.status === 'Pending').length;
    const tailoring = state.orders.filter((o) => o.status === 'In Tailoring' || o.status === 'Confirmed').length;
    const completed = state.orders.filter((o) => o.status === 'Ready' || o.status === 'Delivered').length;

    document.getElementById('kpi-revenue').textContent = fmtMoney(revenue);
    document.getElementById('kpi-revenue-meta').textContent = `${activeOrders.length} active & delivered orders`;
    document.getElementById('kpi-pending').textContent = String(pending);
    document.getElementById('kpi-tailoring').textContent = String(tailoring);
    document.getElementById('kpi-completed').textContent = String(completed);

    const recent = [...state.orders]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 5);

    document.getElementById('recent-orders-body').innerHTML = recent.length
      ? recent
          .map(
            (o) => `
          <tr data-open-order="${escapeHtml(o.ref)}" style="cursor:pointer">
            <td class="mono" data-label="Ref">${escapeHtml(o.ref)}</td>
            <td data-label="Client"><span class="client-name">${escapeHtml(o.clientName)}</span><span class="client-sub">${escapeHtml(o.city)}</span></td>
            <td data-label="Item">${escapeHtml(o.items?.[0]?.name || 'Custom Order')}${o.items?.length > 1 ? ` +${o.items.length - 1}` : ''}</td>
            <td class="mono" data-label="Total">${fmtMoney(o.total)}</td>
            <td data-label="Status"><span class="${statusClass(o.status)}">${escapeHtml(o.status)}</span></td>
          </tr>`
          )
          .join('')
      : `<tr><td colspan="5" class="empty-state">No orders yet.</td></tr>`;

    const total = Math.max(1, state.orders.length);
    const colors = {
      Pending: 'var(--crimson)',
      Confirmed: 'var(--ochre)',
      'In Tailoring': 'var(--petrol)',
      Ready: 'var(--green)',
      Delivered: 'var(--ink)',
    };
    document.getElementById('status-pipeline').innerHTML = Object.entries(colors)
      .map(([label, color]) => {
        const count = state.orders.filter((o) => o.status === label).length;
        const pct = Math.round((count / total) * 100);
        return `
        <div>
          <div class="pipeline-row__top">
            <span>${label}</span>
            <span class="pipeline-row__count">${count} (${pct}%)</span>
          </div>
          <div class="pipeline-bar">
            <div class="pipeline-bar__fill" style="width:${pct}%; background:${color}"></div>
          </div>
        </div>`;
      })
      .join('');
  }

  function renderOrders() {
    const q = state.orderSearch.trim().toLowerCase();
    const list = state.orders
      .filter((o) => state.orderStatusFilter === 'all' || o.status === state.orderStatusFilter)
      .filter((o) => {
        if (!q) return true;
        return `${o.ref} ${o.clientName} ${o.city} ${o.email || ''} ${o.phone || ''}`.toLowerCase().includes(q);
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    document.getElementById('orders-table-body').innerHTML = list.length
      ? list
          .map(
            (o) => `
          <tr>
            <td class="mono" data-label="Order Ref"><span>${escapeHtml(o.ref)}<span class="client-sub" style="display:block">${fmtDate(o.createdAt)}</span></span></td>
            <td data-label="Client"><span><span class="client-name">${escapeHtml(o.clientName)}</span><span class="client-sub">${escapeHtml(o.phone || o.email || '')}</span></span></td>
            <td data-label="City">${escapeHtml(o.city || '—')}</td>
            <td data-label="Garments">${escapeHtml(o.items?.map((i) => `${i.qty}× ${i.name}`).join(', ') || 'Custom Commission')}</td>
            <td class="mono" data-label="Total">${fmtMoney(o.total)}</td>
            <td data-label="Status">
              <select class="status-select" data-status-ref="${escapeHtml(o.ref)}" aria-label="Status for ${escapeHtml(o.ref)}">
                ${STATUS_OPTIONS.map((st) => `<option value="${st}" ${st === o.status ? 'selected' : ''}>${st}</option>`).join('')}
              </select>
            </td>
            <td class="text-right" data-label="Action">
              <button type="button" class="link-btn" data-open-order="${escapeHtml(o.ref)}">View Details →</button>
            </td>
          </tr>`
          )
          .join('')
      : `<tr><td colspan="7" class="empty-state">No orders match this filter.</td></tr>`;
  }

  function renderProducts() {
    const activeCount = state.products.filter((p) => p.active !== false).length;
    document.getElementById('products-summary').textContent = `${state.products.length} products · ${activeCount} visible in storefront`;

    document.getElementById('products-admin-grid').innerHTML = state.products
      .map(
        (p) => `
      <article class="prod-card ${p.active === false ? 'is-hidden' : ''}">
        <div class="prod-card__media">
          <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" loading="lazy" />
          <span class="prod-card__code">${escapeHtml(p.code)}</span>
        </div>
        <div class="prod-card__body">
          <div class="prod-card__row">
            <h3 class="prod-card__title">${escapeHtml(p.name)}</h3>
            <span class="prod-card__price">${fmtMoney(p.price)}</span>
          </div>
          <div class="prod-card__meta">${escapeHtml(p.category.toUpperCase())} · ${escapeHtml(p.fabric)}</div>
        </div>
        <div class="prod-card__actions">
          <button type="button" class="text-action" data-toggle-product="${escapeHtml(p.id)}">
            ${p.active === false ? 'Show' : 'Hide'}
          </button>
          <div class="prod-card__btns">
            <button type="button" class="text-action" data-edit-product="${escapeHtml(p.id)}">Edit</button>
            <button type="button" class="text-action text-action--danger" data-delete-product="${escapeHtml(p.id)}">Delete</button>
          </div>
        </div>
      </article>`
      )
      .join('');
  }

  function renderMeasurements() {
    const q = state.measureSearch.trim().toLowerCase();
    const list = getAllMeasurements().filter((m) => {
      if (!q) return true;
      return `${m.ref} ${m.name} ${m.email} ${m.source}`.toLowerCase().includes(q);
    });

    const fields = [
      ['neck', 'Neck'],
      ['chest', 'Chest'],
      ['shoulder', 'Shoulder'],
      ['sleeve', 'Sleeve'],
      ['waist', 'Waist'],
      ['hip', 'Hip'],
      ['inseam', 'Inseam'],
      ['outseam', 'Outseam'],
      ['height', 'Height'],
    ];

    document.getElementById('measurements-grid').innerHTML = list.length
      ? list
          .map((m) => {
            const summaryText = `MARAVO Measurements (${m.ref}) - ${m.name}\nFit: ${m.fit}\n` +
              fields
                .filter(([k]) => m.values[k])
                .map(([k, lbl]) => `${lbl}: ${displayMeasure(m.values[k], m.unit, state.unit)}`)
                .join(', ') +
              (m.notes ? `\nNotes: ${m.notes}` : '');

            return `
            <article class="measure-card">
              <div class="measure-card__head">
                <div>
                  <h3 class="measure-card__name">${escapeHtml(m.name)}</h3>
                  <div class="mono muted">${escapeHtml(m.ref)} · Fit: ${escapeHtml(m.fit)}</div>
                </div>
                <span class="status-badge status-badge--in-tailoring">${escapeHtml(m.source)}</span>
              </div>
              <div class="measure-grid">
                ${fields
                  .filter(([k]) => m.values[k])
                  .map(
                    ([k, lbl]) => `
                  <div class="measure-stat">
                    <div class="measure-stat__lbl">${lbl}</div>
                    <div class="measure-stat__val">${displayMeasure(m.values[k], m.unit, state.unit)}</div>
                  </div>`
                  )
                  .join('')}
              </div>
              ${m.notes ? `<p class="measure-card__notes">${escapeHtml(m.notes)}</p>` : ''}
              <div class="measure-card__foot">
                <span>${fmtDate(m.date)}</span>
                <button type="button" class="link-btn" data-copy="${escapeHtml(summaryText)}">Copy for Tailor</button>
              </div>
            </article>`;
          })
          .join('')
      : `<div class="panel empty-state" style="grid-column: 1 / -1">No client measurements recorded yet.</div>`;
  }

  function renderMessages() {
    const unread = state.messages.filter((m) => !m.read).length;
    document.getElementById('messages-summary').textContent = `${unread} unread · ${state.messages.length} total`;

    document.getElementById('messages-list').innerHTML = state.messages.length
      ? state.messages
          .map(
            (m) => `
          <article class="msg-card ${m.read ? '' : 'is-unread'}">
            <div class="msg-card__head">
              <div>
                <span class="msg-card__name">${escapeHtml(m.name)}</span>
                <span class="client-sub"> · ${escapeHtml(m.email)}${m.phone ? ` · ${escapeHtml(m.phone)}` : ''}</span>
              </div>
              <span class="mono muted">${fmtDate(m.createdAt)}</span>
            </div>
            <p class="msg-card__body">${escapeHtml(m.message)}</p>
            <div class="msg-card__actions">
              ${m.phone ? `<a href="${waLink(m.phone, `Hello ${m.name}, thanks for contacting Maravo!`)}" target="_blank" rel="noopener noreferrer" class="btn btn--petrol btn--sm">Reply on WhatsApp</a>` : ''}
              <a href="mailto:${escapeHtml(m.email)}?subject=${encodeURIComponent('Re: Your Maravo Inquiry')}" class="btn btn--outline btn--sm">Email</a>
              <button type="button" class="btn btn--outline btn--sm" data-toggle-msg="${escapeHtml(m.id)}">
                ${m.read ? 'Mark Unread' : 'Mark Read'}
              </button>
              <button type="button" class="btn btn--danger-outline btn--sm" data-delete-msg="${escapeHtml(m.id)}">Delete</button>
            </div>
          </article>`
          )
          .join('')
      : `<div class="panel empty-state">Inbox is empty. Contact form submissions will appear here.</div>`;
  }

  function renderSettings() {
    document.getElementById('set-brand').value = state.settings.brand || 'MARAVO';
    document.getElementById('set-phone').value = state.settings.phone || '';
    document.getElementById('set-email').value = state.settings.email || '';
    document.getElementById('set-free-ship').value = state.settings.freeShipThreshold ?? 250000;
    document.getElementById('set-lagos-fee').value = state.settings.localFee ?? 4000;
    document.getElementById('set-interstate-fee').value = state.settings.interstateFee ?? 8500;
  }

  function renderAll() {
    syncNavBadges();
    renderOverview();
    renderOrders();
    renderProducts();
    renderMeasurements();
    renderMessages();
    renderSettings();
  }

  /* ------------------------------------------------------------------------
     Modals & Actions
     ------------------------------------------------------------------------ */
  function openOrderDialog(ref) {
    const o = state.orders.find((x) => x.ref === ref);
    if (!o) return;
    state.activeOrderRef = ref;

    document.getElementById('od-ref').textContent = `${o.ref} · ${fmtDate(o.createdAt)}`;
    document.getElementById('od-title').textContent = o.clientName;

    const m = o.measurements;
    const mHtml = m && m.values
      ? `<div class="measure-grid" style="margin-top:0.6rem">
          ${Object.entries(m.values)
            .map(([k, v]) => `<div class="measure-stat"><div class="measure-stat__lbl">${escapeHtml(k)}</div><div class="measure-stat__val">${escapeHtml(v)} ${escapeHtml(m.unit || 'cm')}</div></div>`)
            .join('')}
        </div>
        ${m.notes ? `<p class="measure-card__notes">${escapeHtml(m.notes)}</p>` : ''}`
      : `<div class="muted">No measurements attached yet.</div>`;

    document.getElementById('od-body').innerHTML = `
      <div class="slip-grid">
        <div><div class="slip-label">Phone / WhatsApp</div><div>${escapeHtml(o.phone || '—')}</div></div>
        <div><div class="slip-label">Email</div><div>${escapeHtml(o.email || '—')}</div></div>
        <div><div class="slip-label">Delivery Address</div><div>${escapeHtml(o.address || '—')}, ${escapeHtml(o.city || '')}</div></div>
        <div><div class="slip-label">Status</div><div style="margin-top:3px"><span class="${statusClass(o.status)}">${escapeHtml(o.status)}</span></div></div>
      </div>
      <div class="slip-label" style="margin-bottom:0.45rem">Garments Ordered</div>
      <div class="slip-items">
        ${(o.items || [])
          .map(
            (i) => `
          <div class="slip-item">
            <div>
              <strong>${escapeHtml(i.qty)}× ${escapeHtml(i.name)}</strong>
              <div class="client-sub">${escapeHtml(i.color || '')} · ${escapeHtml(i.sizing || '')}</div>
            </div>
            <div class="mono">${fmtMoney((i.price || 0) * (i.qty || 1))}</div>
          </div>`
          )
          .join('')}
        <div class="slip-item" style="background:var(--sand); font-weight:600">
          <span>Order Total</span>
          <span class="mono">${fmtMoney(o.total)}</span>
        </div>
      </div>
      <div class="slip-label">Measurements ${m?.fit ? `· ${escapeHtml(m.fit)} Fit` : ''}</div>
      ${mHtml}
    `;

    const waBtn = document.getElementById('od-whatsapp-btn');
    waBtn.href = waLink(
      o.phone,
      `Hello ${o.clientName}, regarding your Maravo order ${o.ref} (${fmtMoney(o.total)}). Current status: ${o.status}.`
    );

    document.getElementById('order-dialog').showModal();
  }

  function openProductDialog(productId = null) {
    const form = document.getElementById('product-form');
    form.reset();
    const p = productId ? state.products.find((x) => x.id === productId) : null;

    document.getElementById('pd-heading').textContent = p ? 'Edit Product' : 'Add Product';
    document.getElementById('pf-id').value = p ? p.id : '';
    document.getElementById('pf-name').value = p ? p.name : '';
    document.getElementById('pf-code').value = p ? p.code : `MRV-0${state.products.length + 1}`;
    document.getElementById('pf-price').value = p ? p.price : 60000;
    document.getElementById('pf-category').value = p ? p.category : 'sets';
    document.getElementById('pf-fabric').value = p ? p.fabric : 'Textured Waffle-Weave Cotton · 340 GSM';
    document.getElementById('pf-image').value = p ? p.image : 'images/hero-red.webp';
    const fileInput = document.getElementById('pf-image-file');
    if (fileInput) fileInput.value = '';
    updateProductPreview(p ? p.image : 'images/hero-red.webp');
    document.getElementById('pf-desc').value = p ? p.description || '' : '';
    document.getElementById('pf-active').checked = p ? p.active !== false : true;

    document.getElementById('product-dialog').showModal();
  }

  function switchView(viewName) {
    state.view = viewName;
    document.querySelectorAll('.view').forEach((v) => v.classList.toggle('is-active', v.id === `view-${viewName}`));
    document.querySelectorAll('.nav-item').forEach((btn) => btn.classList.toggle('is-active', btn.dataset.view === viewName));
    const [title, sub] = VIEW_META[viewName] || ['Overview', ''];
    document.getElementById('page-title').textContent = title;
    document.getElementById('page-sub').textContent = sub;
    closeSidebar();
  }

  function closeSidebar() {
    document.getElementById('sidebar').classList.remove('is-open');
    document.getElementById('sidebar-backdrop').classList.remove('is-open');
  }

  function exportOrdersCSV() {
    const header = ['Order Ref', 'Date', 'Client', 'Phone', 'Email', 'City', 'Address', 'Status', 'Total (NGN)', 'Items'];
    const rows = state.orders.map((o) => [
      o.ref,
      fmtDate(o.createdAt),
      o.clientName,
      o.phone || '',
      o.email || '',
      o.city || '',
      o.address || '',
      o.status,
      o.total,
      (o.items || []).map((i) => `${i.qty}x ${i.name} (${i.color})`).join('; '),
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `maravo-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Orders exported to CSV.');
  }

  /* ------------------------------------------------------------------------
     Events
     ------------------------------------------------------------------------ */
  function bindEvents() {
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    document.querySelectorAll('[data-jump]').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.jump));
    });

    document.getElementById('sidebar-open').addEventListener('click', () => {
      document.getElementById('sidebar').classList.add('is-open');
      document.getElementById('sidebar-backdrop').classList.add('is-open');
    });
    document.getElementById('sidebar-close').addEventListener('click', closeSidebar);
    document.getElementById('sidebar-backdrop').addEventListener('click', closeSidebar);

    document.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => document.getElementById(btn.dataset.close).close());
    });

    document.querySelectorAll('dialog').forEach((dlg) => {
      dlg.addEventListener('click', (e) => {
        if (e.target === dlg) dlg.close();
      });
    });

    // Quick buttons
    document.getElementById('quick-add-product-btn').addEventListener('click', () => openProductDialog());
    document.getElementById('add-product-btn').addEventListener('click', () => openProductDialog());
    document.getElementById('export-csv-btn').addEventListener('click', exportOrdersCSV);
    document.getElementById('export-csv-btn-2').addEventListener('click', exportOrdersCSV);

    // Order filters & search
    document.querySelectorAll('#order-status-filters .pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        state.orderStatusFilter = pill.dataset.status;
        document.querySelectorAll('#order-status-filters .pill').forEach((p) => p.classList.toggle('is-active', p === pill));
        renderOrders();
      });
    });

    document.getElementById('orders-search').addEventListener('input', (e) => {
      state.orderSearch = e.target.value;
      renderOrders();
    });

    // Delegated order status updates & details modal
    document.body.addEventListener('change', (e) => {
      const sel = e.target.closest('[data-status-ref]');
      if (!sel) return;
      const order = state.orders.find((o) => o.ref === sel.dataset.statusRef);
      if (!order) return;
      order.status = sel.value;
      save(KEYS.orders, state.orders);
      if (state.liveAdmin) {
        window.MaravoAdminBackend.updateOrderStatus(order.ref, order.status).catch((err) => {
          console.warn('Firestore status update failed:', err);
        });
      }
      renderAll();
      toast(`${order.ref} marked as ${order.status}`);
    });

    document.body.addEventListener('click', (e) => {
      const openOrd = e.target.closest('[data-open-order]');
      if (openOrd && !e.target.closest('select')) {
        openOrderDialog(openOrd.dataset.openOrder);
        return;
      }

      const editProd = e.target.closest('[data-edit-product]');
      if (editProd) {
        openProductDialog(editProd.dataset.editProduct);
        return;
      }

      const toggleProd = e.target.closest('[data-toggle-product]');
      if (toggleProd) {
        const p = state.products.find((x) => x.id === toggleProd.dataset.toggleProduct);
        if (p) {
          p.active = p.active === false;
          save(KEYS.products, state.products);
          if (state.liveAdmin) {
            window.MaravoAdminBackend.saveProduct({ ...p }).catch((err) => {
              console.warn('Firestore product toggle failed:', err);
              toast('Could not update product in Firestore.');
            });
          }
          renderProducts();
          toast(p.active ? `${p.name} is now visible` : `${p.name} hidden from storefront`);
        }
        return;
      }

      const delProd = e.target.closest('[data-delete-product]');
      if (delProd) {
        const id = delProd.dataset.deleteProduct;
        state.products = state.products.filter((x) => x.id !== id);
        save(KEYS.products, state.products);
        if (state.liveAdmin) {
          window.MaravoAdminBackend.deleteDocById('products', id).catch((err) => {
            console.warn('Firestore product delete failed:', err);
            toast('Could not delete product from Firestore.');
          });
        }
        renderAll();
        toast('Product removed.');
        return;
      }

      const copyBtn = e.target.closest('[data-copy]');
      if (copyBtn) {
        navigator.clipboard?.writeText(copyBtn.dataset.copy).then(() => {
          toast('Measurements copied for tailor.');
        });
        return;
      }

      const toggleMsg = e.target.closest('[data-toggle-msg]');
      if (toggleMsg) {
        const m = state.messages.find((x) => x.id === toggleMsg.dataset.toggleMsg);
        if (m) {
          m.read = !m.read;
          save(KEYS.messages, state.messages);
          if (state.liveAdmin) {
            window.MaravoAdminBackend.toggleMessageRead(m.id, m.read).catch((err) => {
              console.warn('Firestore message update failed:', err);
            });
          }
          syncNavBadges();
          renderMessages();
        }
        return;
      }

      const delMsg = e.target.closest('[data-delete-msg]');
      if (delMsg) {
        const msgId = delMsg.dataset.deleteMsg;
        state.messages = state.messages.filter((x) => x.id !== msgId);
        save(KEYS.messages, state.messages);
        if (state.liveAdmin) {
          window.MaravoAdminBackend.deleteDocById('messages', msgId).catch((err) => {
            console.warn('Firestore message delete failed:', err);
          });
        }
        syncNavBadges();
        renderMessages();
        toast('Message deleted.');
      }
    });

    // Delete order in modal
    document.getElementById('od-delete-btn').addEventListener('click', () => {
      if (!state.activeOrderRef) return;
      const ref = state.activeOrderRef;
      state.orders = state.orders.filter((o) => o.ref !== ref);
      save(KEYS.orders, state.orders);
      if (state.liveAdmin) {
        window.MaravoAdminBackend.deleteDocById('orders', ref).catch((err) => {
          console.warn('Firestore order delete failed:', err);
        });
      }
      document.getElementById('order-dialog').close();
      renderAll();
      toast('Order deleted.');
    });

    // Live preview when choosing an image file or editing URL
    const pfImageFile = document.getElementById('pf-image-file');
    if (pfImageFile) {
      pfImageFile.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          const previewUrl = await compressImageToDataUrl(file, 480, 0.72);
          updateProductPreview(previewUrl);
        } catch (err) {
          toast(err.message || 'Could not preview image.');
        }
      });
    }

    const pfImageText = document.getElementById('pf-image');
    if (pfImageText) {
      pfImageText.addEventListener('input', (e) => {
        if (!pfImageFile?.files?.length) {
          updateProductPreview(e.target.value.trim());
        }
      });
    }

    // Product form submit (Firebase Storage when live, compressed Data URL in local mode)
    document.getElementById('product-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const saveBtn = document.getElementById('pf-save-btn');
      const id = document.getElementById('pf-id').value;
      const code = document.getElementById('pf-code').value.trim();
      let imagePath = document.getElementById('pf-image').value.trim();
      const fileInput = document.getElementById('pf-image-file');
      const file = fileInput?.files?.[0];

      if (file) {
        const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
        if (!allowed.includes(file.type)) {
          toast('Only JPG, PNG, WebP, or AVIF images are allowed.');
          return;
        }
        saveBtn.disabled = true;
        saveBtn.textContent = 'Uploading...';
        try {
          if (state.liveAdmin) {
            try {
              imagePath = await window.MaravoAdminBackend.uploadProductImage(file, code);
            } catch (storageErr) {
              // Fallback for Spark plan (when Firebase Storage isn't enabled yet):
              // compress to a compact WebP data URL stored directly in Firestore.
              console.warn('Storage unavailable, falling back to compressed image:', storageErr);
              imagePath = await compressImageToDataUrl(file, 720, 0.72);
            }
          } else {
            imagePath = await compressImageToDataUrl(file, 720, 0.72);
          }

          // Guard against oversized Firestore documents
          if (imagePath.startsWith('data:image/') && imagePath.length > 440000) {
            imagePath = await compressImageToDataUrl(file, 540, 0.6);
          }
          if (imagePath.startsWith('data:image/') && imagePath.length > 440000) {
            throw new Error('Image is too large even after compression. Try a smaller photo.');
          }
        } catch (err) {
          toast(`Upload failed: ${err.message}`);
          saveBtn.disabled = false;
          saveBtn.textContent = 'Save Product';
          return;
        } finally {
          saveBtn.disabled = false;
          saveBtn.textContent = 'Save Product';
        }
      }

      if (!imagePath) {
        imagePath = 'images/hero-red.webp';
      }

      const payload = {
        id: id || `mrv-${Date.now().toString(36)}`,
        code,
        name: document.getElementById('pf-name').value.trim(),
        price: Number(document.getElementById('pf-price').value) || 0,
        category: document.getElementById('pf-category').value,
        fabric: document.getElementById('pf-fabric').value.trim(),
        image: imagePath,
        description: document.getElementById('pf-desc').value.trim(),
        active: document.getElementById('pf-active').checked,
      };

      if (state.liveAdmin) {
        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';
        try {
          await window.MaravoAdminBackend.saveProduct(payload);
        } catch (err) {
          console.error('Firestore product save failed:', err);
          toast(`Could not save product: ${err.message}`);
          saveBtn.disabled = false;
          saveBtn.textContent = 'Save Product';
          return;
        } finally {
          saveBtn.disabled = false;
          saveBtn.textContent = 'Save Product';
        }
      }

      save(
        KEYS.products,
        id
          ? state.products.map((x) => (x.id === id ? { ...x, ...payload } : x))
          : [payload, ...state.products]
      );

      if (id) {
        const idx = state.products.findIndex((x) => x.id === id);
        if (idx !== -1) state.products[idx] = { ...state.products[idx], ...payload };
        toast('Product updated.');
      } else {
        state.products.unshift(payload);
        toast('New product added.');
      }

      if (fileInput) fileInput.value = '';
      document.getElementById('product-dialog').close();
      renderAll();
    });

    // Measurements unit & search
    document.querySelectorAll('[data-admin-unit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.unit = btn.dataset.adminUnit;
        document.querySelectorAll('[data-admin-unit]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        renderMeasurements();
      });
    });

    document.getElementById('measure-search').addEventListener('input', (e) => {
      state.measureSearch = e.target.value;
      renderMeasurements();
    });

    // Settings form
    document.getElementById('settings-form').addEventListener('submit', (e) => {
      e.preventDefault();
      state.settings = {
        brand: document.getElementById('set-brand').value.trim(),
        phone: document.getElementById('set-phone').value.trim(),
        email: document.getElementById('set-email').value.trim(),
        freeShipThreshold: Number(document.getElementById('set-free-ship').value) || 0,
        localFee: Number(document.getElementById('set-lagos-fee').value) || 0,
        interstateFee: Number(document.getElementById('set-interstate-fee').value) || 0,
      };
      save(KEYS.settings, state.settings);
      if (state.liveAdmin) {
        window.MaravoAdminBackend.saveSettings(state.settings).catch((err) => {
          console.warn('Firestore settings save failed:', err);
        });
      }
      toast('Settings saved.');
    });

    // Refresh live data button
    const refreshBtn = document.getElementById('refresh-live-btn');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => {
        if (state.liveAdmin) {
          hydrateFromFirestore();
          toast('Live data refreshed.');
        } else {
          toast('Sign in to refresh live Firebase data.');
        }
      });
    }

    // Create new admin/staff account
    const createAdminForm = document.getElementById('create-admin-form');
    if (createAdminForm) {
      createAdminForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const statusEl = document.getElementById('create-admin-status');
        const submitBtn = document.getElementById('create-admin-btn');
        if (!state.liveAdmin) {
          statusEl.textContent = 'Connect Firebase to create staff accounts.';
          return;
        }
        const name = document.getElementById('new-admin-name').value.trim();
        const email = document.getElementById('new-admin-email').value.trim();
        const password = document.getElementById('new-admin-password').value;
        const role = document.getElementById('new-admin-role').value;

        submitBtn.disabled = true;
        submitBtn.textContent = 'Creating...';
        statusEl.textContent = '';

        try {
          const created = await window.MaravoAdminBackend.createAdminAccount({
            name,
            email,
            password,
            role,
          });
          statusEl.style.color = 'var(--green)';
          statusEl.textContent = `Account created for ${created.email}. They can sign in at /login.html.`;
          createAdminForm.reset();
          state.admins = await window.MaravoAdminBackend.listAdmins();
          renderAdmins();
          toast(`Admin account created for ${created.email}`);
        } catch (err) {
          statusEl.style.color = 'var(--crimson)';
          statusEl.textContent = err?.message || 'Could not create account.';
        } finally {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Create Admin Account';
        }
      });
    }

    // Remove admin access
    document.body.addEventListener('click', async (e) => {
      const rmBtn = e.target.closest('[data-remove-admin]');
      if (!rmBtn || !state.liveAdmin) return;
      const uid = rmBtn.dataset.removeAdmin;
      if (uid === window.MaravoAdminBackend?.user?.uid) {
        toast('You cannot remove your own active admin account.');
        return;
      }
      try {
        await window.MaravoAdminBackend.removeAdminAccess(uid);
        state.admins = state.admins.filter((a) => a.uid !== uid);
        renderAdmins();
        toast('Admin access removed.');
      } catch (err) {
        toast(err?.message || 'Failed to remove access.');
      }
    });

    // Live sync if storefront saves in another tab (local mode only)
    window.addEventListener('storage', () => {
      if (state.liveAdmin) return;
      state.orders = load(KEYS.orders, []);
      state.products = load(KEYS.products, []);
      state.messages = load(KEYS.messages, []);
      renderAll();
    });
    // Sign out button (redirects to dedicated login.html)
    const signOutBtn = document.getElementById('admin-signout-btn');
    if (signOutBtn) {
      signOutBtn.addEventListener('click', async () => {
        await window.MaravoAdminBackend?.signOut();
        window.location.replace('login.html');
      });
    }
  }

  function renderAdmins() {
    const el = document.getElementById('admins-list');
    if (!el) return;
    if (!state.admins.length) {
      el.innerHTML = `<div class="empty-state" style="padding: 1rem;">No admin accounts loaded yet.</div>`;
      return;
    }
    const currentUid = window.MaravoAdminBackend?.user?.uid;
    el.innerHTML = state.admins
      .map(
        (a) => `
      <div class="msg-card" style="padding: 0.9rem 1.1rem; display:flex; align-items:center; justify-content:space-between; gap:1rem; flex-wrap:wrap;">
        <div>
          <strong>${escapeHtml(a.name || a.email || 'Admin')}</strong>
          ${a.uid === currentUid ? '<span class="status-badge status-badge--delivered" style="margin-left:0.4rem">You</span>' : ''}
          <div class="client-sub">${escapeHtml(a.email || a.uid)} · Role: ${escapeHtml(a.role || 'admin')}</div>
        </div>
        ${
          a.uid !== currentUid
            ? `<button type="button" class="btn btn--danger-outline btn--sm" data-remove-admin="${escapeHtml(a.uid)}">Remove Access</button>`
            : ''
        }
      </div>`
      )
      .join('');
  }

  async function hydrateFromFirestore() {
    const api = window.MaravoAdminBackend;
    try {
      const [orders, products, messages, settings, admins] = await Promise.all([
        api.loadCollection('orders', 'createdAt'),
        api.loadCollection('products'),
        api.loadCollection('messages', 'createdAt'),
        api.loadSettings(),
        api.listAdmins(),
      ]);
      state.orders = orders;
      state.messages = messages;
      state.admins = admins;

      // One-time sync: if Firestore products collection is empty, seed the 6 real storefront outfits
      if (!products.length && DEFAULT_PRODUCTS.length) {
        await Promise.all(DEFAULT_PRODUCTS.map((p) => api.saveProduct({ ...p })));
        state.products = await api.loadCollection('products');
      } else {
        state.products = products;
      }

      if (settings) state.settings = { ...state.settings, ...settings };
      renderAll();
      renderAdmins();
    } catch (err) {
      console.error('Firestore admin load error:', err);
      toast('Check admin permissions in Firestore Rules.');
    }
  }

  function connectAdminBackend() {
    const api = window.MaravoAdminBackend;
    if (!api) return;
    api.init({
      onAuthChange: ({ configured, user }) => {
        const noteEl = document.getElementById('admin-mode-note');
        const outBtn = document.getElementById('admin-signout-btn');

        if (!configured) {
          state.liveAdmin = false;
          state.orders = load(KEYS.orders, []);
          state.products = load(KEYS.products, DEFAULT_PRODUCTS);
          state.messages = load(KEYS.messages, []);
          document.body.classList.remove('is-auth-pending');
          if (noteEl) noteEl.textContent = 'Local mode';
          if (outBtn) outBtn.hidden = true;
          renderAll();
          return;
        }

        if (!user) {
          state.liveAdmin = false;
          window.location.replace('login.html');
          return;
        }

        state.liveAdmin = true;
        document.body.classList.remove('is-auth-pending');
        if (noteEl) noteEl.textContent = `Live · ${user.email}`;
        if (outBtn) outBtn.hidden = false;
        hydrateFromFirestore();
      },
    });
  }

  renderAll();
  bindEvents();
  if (window.MaravoAdminBackend) {
    connectAdminBackend();
  } else {
    window.addEventListener('maravo:admin-backend-loaded', connectAdminBackend, { once: true });
  }
})();
