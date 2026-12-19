(function (global) {
  'use strict';

  const Store = global.SapheiraStore;
  if (!Store) return;

  const fmtMoney = Store.fmtMoney;
  const esc = Store.escapeHtml;

  let paymentMethod = 'card';
  let orderConfirmedRef = null;
  let backdropEl = null;
  let bodyEl = null;
  let footEl = null;
  let drawerTotalEl = null;
  let placeOrderBtn = null;
  let toastEl = null;
  let toastTimer = 0;

  const STYLES = `
    .sph-bag-btn-wrap { position: relative !important; }
    .sph-nav-badge {
      position: absolute;
      top: -5px;
      right: -5px;
      min-width: 18px;
      height: 18px;
      padding: 0 5px;
      border-radius: 999px;
      background: #b89b5e;
      color: #fff;
      font-family: 'Playfair Display', Georgia, serif;
      font-size: 10px;
      font-weight: 700;
      line-height: 1;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      pointer-events: none;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.35);
    }
    .sph-nav-badge[hidden] { display: none; }

    .sph-cart-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(2, 6, 16, 0.56);
      backdrop-filter: blur(6px);
      -webkit-backdrop-filter: blur(6px);
      z-index: 900;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.3s ease;
      font-family: 'Playfair Display', Georgia, serif;
    }
    .sph-cart-backdrop.is-open {
      opacity: 1;
      pointer-events: auto;
    }
    .sph-cart-drawer {
      position: fixed;
      top: 0;
      right: 0;
      bottom: 0;
      width: min(460px, 100vw);
      background: #fff;
      color: #070d1c;
      z-index: 901;
      display: flex;
      flex-direction: column;
      box-shadow: -20px 0 60px rgba(2, 6, 16, 0.28);
      transform: translateX(100%);
      transition: transform 0.34s cubic-bezier(0.22, 1, 0.36, 1);
      text-align: left;
    }
    .sph-cart-backdrop.is-open .sph-cart-drawer {
      transform: translateX(0);
    }
    .sph-cart-drawer *, .sph-cart-drawer *::before, .sph-cart-drawer *::after {
      box-sizing: border-box;
    }
    .sph-cart-drawer button, .sph-cart-drawer input {
      font-family: inherit;
    }
    .sph-cart-head {
      padding: 22px 26px;
      border-bottom: 1px solid rgba(7, 13, 28, 0.1);
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .sph-cart-head h2 {
      font-size: 24px;
      font-weight: 700;
      color: #070d1c;
      margin: 0;
    }
    .sph-close-btn {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      border: 1px solid rgba(7, 13, 28, 0.16);
      background: transparent;
      color: #070d1c;
      font-size: 20px;
      line-height: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: background 0.2s ease, color 0.2s ease;
    }
    .sph-close-btn:hover {
      background: #070d1c;
      color: #fff;
    }
    .sph-cart-body {
      flex: 1;
      overflow-y: auto;
      padding: 20px 26px;
    }
    .sph-cart-empty {
      text-align: center;
      padding: 48px 16px;
      color: #4d5568;
      font-size: 15px;
      line-height: 1.6;
    }
    .sph-cart-item {
      display: grid;
      grid-template-columns: 64px 1fr auto;
      gap: 14px;
      align-items: center;
      padding: 12px 0;
      border-bottom: 1px solid rgba(7, 13, 28, 0.1);
    }
    .sph-cart-item-thumb {
      width: 64px;
      height: 64px;
      border-radius: 12px;
      background: #00030e;
      padding: 6px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .sph-cart-item-thumb img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      display: block;
    }
    .sph-cart-item-name {
      font-size: 16px;
      font-weight: 700;
      color: #070d1c;
      margin-bottom: 2px;
    }
    .sph-cart-item-price {
      font-size: 13px;
      color: #4d5568;
    }
    .sph-qty-controls {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      border: 1px solid rgba(7, 13, 28, 0.14);
      border-radius: 999px;
      padding: 4px 10px;
      font-size: 13px;
      color: #070d1c;
    }
    .sph-qty-btn {
      font-size: 16px;
      line-height: 1;
      padding: 0 3px;
      background: none;
      border: none;
      color: #070d1c;
      cursor: pointer;
    }
    .sph-checkout-box {
      margin-top: 20px;
      padding-top: 18px;
      border-top: 1px solid rgba(7, 13, 28, 0.1);
    }
    .sph-pay-methods {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      margin: 10px 0 16px;
    }
    .sph-pay-option {
      padding: 12px 14px;
      border-radius: 14px;
      border: 1px solid rgba(7, 13, 28, 0.14);
      background: #f5f7fc;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      font-size: 14px;
      font-weight: 700;
      color: #070d1c;
      cursor: pointer;
      transition: border-color 0.2s ease, background 0.2s ease, color 0.2s ease;
    }
    .sph-pay-option.is-active {
      background: #020610;
      color: #fff;
      border-color: #020610;
    }
    .sph-pay-option svg {
      width: 16px;
      height: 16px;
      stroke: currentColor;
      stroke-width: 1.8;
      fill: none;
    }
    .sph-field-group { margin-bottom: 12px; }
    .sph-field-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }
    .sph-field-label {
      display: block;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.16em;
      color: #4d5568;
      margin-bottom: 5px;
    }
    .sph-field-input {
      width: 100%;
      height: 42px;
      padding: 0 13px;
      border-radius: 10px;
      border: 1px solid rgba(7, 13, 28, 0.2);
      background: #fff;
      color: #070d1c;
      font-size: 14px;
      outline: none;
      transition: border-color 0.2s ease;
    }
    .sph-field-input:focus { border-color: #1e3a8a; }
    .sph-field-input.is-invalid { border-color: #991b33; }
    .sph-field-error {
      display: block;
      min-height: 15px;
      font-size: 11px;
      color: #991b33;
      margin-top: 3px;
    }
    .sph-cart-foot {
      padding: 18px 26px 24px;
      border-top: 1px solid rgba(7, 13, 28, 0.1);
      background: #f5f7fc;
    }
    .sph-cart-foot[hidden] { display: none; }
    .sph-cart-total-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 14px;
      font-size: 18px;
      font-weight: 700;
      color: #070d1c;
    }
    .sph-btn-primary {
      width: 100%;
      height: 46px;
      border-radius: 999px;
      border: none;
      background: #020610;
      color: #fff;
      font-size: 14px;
      font-weight: 700;
      letter-spacing: 0.04em;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      transition: background 0.25s ease;
    }
    .sph-btn-primary:hover { background: #1e3a8a; }
    .sph-order-success {
      padding: 28px 18px;
      border-radius: 18px;
      background: #e9edf5;
      text-align: center;
      border: 1px solid rgba(30, 58, 138, 0.2);
    }
    .sph-order-success h3 {
      font-size: 24px;
      margin-bottom: 8px;
      color: #1e3a8a;
    }
    .sph-order-success p {
      font-size: 14px;
      color: #4d5568;
      line-height: 1.6;
    }
    .sph-empty-shop-link {
      display: inline-flex;
      margin-top: 18px;
      padding: 0 24px;
      height: 42px;
      border-radius: 999px;
      background: #020610;
      color: #fff;
      font-size: 13px;
      font-weight: 700;
      letter-spacing: 0.04em;
      align-items: center;
      justify-content: center;
      text-decoration: none;
    }
    .sph-empty-shop-link:hover { background: #1e3a8a; }
    .sph-bag-toast {
      position: fixed;
      left: 50%;
      bottom: 92px;
      transform: translate(-50%, 12px);
      padding: 10px 22px;
      border-radius: 999px;
      background: rgba(7, 13, 28, 0.92);
      color: #fff;
      font-family: 'Playfair Display', Georgia, serif;
      font-size: 14px;
      letter-spacing: 0.03em;
      z-index: 950;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.25s ease, transform 0.25s ease;
      white-space: nowrap;
    }
    .sph-bag-toast.show {
      opacity: 1;
      transform: translate(-50%, 0);
    }
  `;

  function injectUI() {
    if (document.getElementById('sphCartBackdrop')) return;

    const styleEl = document.createElement('style');
    styleEl.textContent = STYLES;
    document.head.appendChild(styleEl);

    const wrap = document.createElement('div');
    wrap.className = 'sph-cart-backdrop';
    wrap.id = 'sphCartBackdrop';
    wrap.setAttribute('aria-hidden', 'true');
    wrap.innerHTML = `
      <aside class="sph-cart-drawer" role="dialog" aria-modal="true" aria-label="Shopping Bag and Checkout">
        <div class="sph-cart-head">
          <h2>Your Bag</h2>
          <button type="button" class="sph-close-btn" id="sphCloseCartBtn" aria-label="Close bag">&times;</button>
        </div>
        <div class="sph-cart-body" id="sphCartBody"></div>
        <div class="sph-cart-foot" id="sphCartFoot">
          <div class="sph-cart-total-row">
            <span>Total</span>
            <span id="sphDrawerTotalText">$0</span>
          </div>
          <button type="button" class="sph-btn-primary" id="sphPlaceOrderBtn">Complete Order</button>
        </div>
      </aside>
    `;
    document.body.appendChild(wrap);

    toastEl = document.createElement('div');
    toastEl.className = 'sph-bag-toast';
    toastEl.setAttribute('role', 'status');
    toastEl.setAttribute('aria-live', 'polite');
    document.body.appendChild(toastEl);

    backdropEl = wrap;
    bodyEl = document.getElementById('sphCartBody');
    footEl = document.getElementById('sphCartFoot');
    drawerTotalEl = document.getElementById('sphDrawerTotalText');
    placeOrderBtn = document.getElementById('sphPlaceOrderBtn');

    // Attach badge to nav bag button
    const navBagBtn = document.getElementById('navBagBtn');
    if (navBagBtn) {
      navBagBtn.classList.add('sph-bag-btn-wrap');
      if (!navBagBtn.querySelector('.sph-nav-badge')) {
        const badge = document.createElement('span');
        badge.className = 'sph-nav-badge';
        badge.id = 'sphNavBadge';
        badge.hidden = true;
        navBagBtn.appendChild(badge);
      }
      navBagBtn.addEventListener('click', open);
    }

    document.querySelectorAll('[data-open-bag]').forEach((btn) => {
      btn.addEventListener('click', open);
    });

    document.getElementById('sphCloseCartBtn').addEventListener('click', close);
    backdropEl.addEventListener('click', (e) => {
      if (e.target === backdropEl) close();
    });

    bodyEl.addEventListener('click', onBodyClick);
    placeOrderBtn.addEventListener('click', onPlaceOrder);

    global.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && backdropEl.classList.contains('is-open')) close();
    });

    global.addEventListener('storage', (e) => {
      if (e.key === Store.KEYS.cart || e.key === Store.KEYS.products) {
        syncTotals();
        if (backdropEl.classList.contains('is-open')) render();
      }
    });
  }

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2000);
  }

  function syncTotals() {
    const products = Store.getProducts();
    const { count, total } = Store.getCartTotals(products);
    if (drawerTotalEl) drawerTotalEl.textContent = fmtMoney(total);

    const navBadge = document.getElementById('sphNavBadge');
    if (navBadge) {
      navBadge.textContent = String(count);
      navBadge.hidden = count === 0;
    }

    const liveTotalText = document.getElementById('liveTotalText');
    const liveCountBadge = document.getElementById('liveCountBadge');
    if (liveTotalText) liveTotalText.textContent = fmtMoney(total);
    if (liveCountBadge) liveCountBadge.textContent = String(count);

    return { count, total, products };
  }

  function luhnCheck(digits) {
    let sum = 0;
    let alt = false;
    for (let i = digits.length - 1; i >= 0; i--) {
      let n = parseInt(digits[i], 10);
      if (alt) {
        n *= 2;
        if (n > 9) n -= 9;
      }
      sum += n;
      alt = !alt;
    }
    return sum % 10 === 0;
  }

  function render() {
    if (!bodyEl) return;
    const { count, products } = syncTotals();

    if (orderConfirmedRef) {
      footEl.hidden = true;
      bodyEl.innerHTML = `
        <div class="sph-order-success">
          <h3>Order Confirmed</h3>
          <p>Thank you for choosing Sapheira.<br/>Reference: <strong>${esc(orderConfirmedRef.ref)}</strong><br/>Payment: <strong>${esc(orderConfirmedRef.method)}</strong> &middot; Total: <strong>${fmtMoney(orderConfirmedRef.total)}</strong></p>
          <button type="button" class="sph-btn-primary" id="sphContinueBtn" style="margin-top:18px;">Continue Exploring</button>
        </div>
      `;
      document.getElementById('sphContinueBtn').addEventListener('click', () => {
        orderConfirmedRef = null;
        close();
      });
      return;
    }

    if (count === 0) {
      footEl.hidden = true;
      const onGemstones = /gemstones\.html$/i.test(global.location.pathname);
      const shopLink = onGemstones
        ? ''
        : `<br/><a class="sph-empty-shop-link" href="gemstones.html">Browse Collection</a>`;
      bodyEl.innerHTML = `<div class="sph-cart-empty">Your Sapheira bag is currently empty.<br/>Add any ring, bracelet, or parure to continue.${shopLink}</div>`;
      return;
    }

    footEl.hidden = false;
    const cartObj = Store.getCart();
    let itemsHtml = '';
    Object.keys(cartObj).forEach((key) => {
      const qty = Math.max(0, Number(cartObj[key]) || 0);
      if (!qty) return;
      const { id, size } = Store.parseCartKey(key);
      const p = products.find((item) => item.id === id);
      if (!p) return;
      const unitPrice = Store.getFinalPrice(p);
      itemsHtml += `
        <div class="sph-cart-item">
          <div class="sph-cart-item-thumb"><img src="${esc(p.img)}" alt="${esc(p.name)}" /></div>
          <div>
            <div class="sph-cart-item-name">${esc(p.name)}</div>
            <div class="sph-cart-item-price">${size ? `Size ${esc(size)} &middot; ` : ''}${fmtMoney(unitPrice)} each</div>
          </div>
          <div class="sph-qty-controls">
            <button type="button" class="sph-qty-btn" data-sph-dec="${esc(key)}" aria-label="Decrease quantity">&minus;</button>
            <span>${qty}</span>
            <button type="button" class="sph-qty-btn" data-sph-inc="${esc(key)}" aria-label="Increase quantity">+</button>
          </div>
        </div>
      `;
    });

    const payFieldsHtml = paymentMethod === 'card'
      ? `
        <div class="sph-field-group">
          <label class="sph-field-label" for="sphCardName">Cardholder Name</label>
          <input class="sph-field-input" id="sphCardName" type="text" placeholder="Elena Vance" autocomplete="cc-name" />
          <span class="sph-field-error" data-sph-err="sphCardName"></span>
        </div>
        <div class="sph-field-group">
          <label class="sph-field-label" for="sphCardNumber">Card Number</label>
          <input class="sph-field-input" id="sphCardNumber" type="text" inputmode="numeric" maxlength="19" placeholder="4532 0192 8374 1122" autocomplete="cc-number" />
          <span class="sph-field-error" data-sph-err="sphCardNumber"></span>
        </div>
        <div class="sph-field-row">
          <div class="sph-field-group">
            <label class="sph-field-label" for="sphCardExpiry">Expiry (MM/YY)</label>
            <input class="sph-field-input" id="sphCardExpiry" type="text" inputmode="numeric" maxlength="5" placeholder="08/28" autocomplete="cc-exp" />
            <span class="sph-field-error" data-sph-err="sphCardExpiry"></span>
          </div>
          <div class="sph-field-group">
            <label class="sph-field-label" for="sphCardCvv">CVV</label>
            <input class="sph-field-input" id="sphCardCvv" type="password" inputmode="numeric" maxlength="4" placeholder="123" autocomplete="cc-csc" />
            <span class="sph-field-error" data-sph-err="sphCardCvv"></span>
          </div>
        </div>
      `
      : `
        <div class="sph-field-group">
          <label class="sph-field-label" for="sphCashName">Full Name</label>
          <input class="sph-field-input" id="sphCashName" type="text" placeholder="Elena Vance" autocomplete="name" />
          <span class="sph-field-error" data-sph-err="sphCashName"></span>
        </div>
        <div class="sph-field-group">
          <label class="sph-field-label" for="sphCashPhone">Phone Number</label>
          <input class="sph-field-input" id="sphCashPhone" type="tel" placeholder="+1 555 234 5678" autocomplete="tel" />
          <span class="sph-field-error" data-sph-err="sphCashPhone"></span>
        </div>
        <div class="sph-field-group">
          <label class="sph-field-label" for="sphCashAddress">Delivery Address</label>
          <input class="sph-field-input" id="sphCashAddress" type="text" placeholder="142 Fifth Avenue, Suite 4B" autocomplete="street-address" />
          <span class="sph-field-error" data-sph-err="sphCashAddress"></span>
        </div>
      `;

    bodyEl.innerHTML = `
      <div>${itemsHtml}</div>
      <div class="sph-checkout-box">
        <span class="sph-field-label">Payment Method</span>
        <div class="sph-pay-methods">
          <button type="button" class="sph-pay-option ${paymentMethod === 'card' ? 'is-active' : ''}" data-sph-pay="card">
            <svg viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
            <span>Credit Card</span>
          </button>
          <button type="button" class="sph-pay-option ${paymentMethod === 'cash' ? 'is-active' : ''}" data-sph-pay="cash">
            <svg viewBox="0 0 24 24"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/></svg>
            <span>Cash</span>
          </button>
        </div>
        <form id="sphCheckoutForm" novalidate>${payFieldsHtml}</form>
      </div>
    `;

    const numInput = document.getElementById('sphCardNumber');
    if (numInput) {
      numInput.addEventListener('input', () => {
        const digits = numInput.value.replace(/\D/g, '').slice(0, 16);
        numInput.value = digits.replace(/(.{4})/g, '$1 ').trim();
      });
    }
    const expInput = document.getElementById('sphCardExpiry');
    if (expInput) {
      expInput.addEventListener('input', () => {
        const d = expInput.value.replace(/\D/g, '').slice(0, 4);
        expInput.value = d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2) : d;
      });
    }
  }

  function setFieldErr(id, msg) {
    const inp = document.getElementById(id);
    const err = bodyEl.querySelector(`[data-sph-err="${id}"]`);
    if (inp) inp.classList.toggle('is-invalid', Boolean(msg));
    if (err) err.textContent = msg || '';
  }

  function validateCheckout() {
    let valid = true;
    if (paymentMethod === 'card') {
      const name = (document.getElementById('sphCardName')?.value || '').trim();
      const num = (document.getElementById('sphCardNumber')?.value || '').replace(/\s+/g, '');
      const exp = (document.getElementById('sphCardExpiry')?.value || '').trim();
      const cvv = (document.getElementById('sphCardCvv')?.value || '').trim();

      if (!/^[a-zA-Z\s'.-]{2,}$/.test(name)) {
        setFieldErr('sphCardName', 'Enter the cardholder name (letters only).');
        valid = false;
      } else setFieldErr('sphCardName', '');

      if (!/^\d{13,16}$/.test(num) || !luhnCheck(num)) {
        setFieldErr('sphCardNumber', 'Enter a valid card number.');
        valid = false;
      } else setFieldErr('sphCardNumber', '');

      const expMatch = exp.match(/^(0[1-9]|1[0-2])\/(\d{2})$/);
      if (!expMatch) {
        setFieldErr('sphCardExpiry', 'Use MM/YY format.');
        valid = false;
      } else {
        const mm = parseInt(expMatch[1], 10);
        const yy = 2000 + parseInt(expMatch[2], 10);
        const now = new Date();
        const curYm = now.getFullYear() * 12 + (now.getMonth() + 1);
        if (yy * 12 + mm < curYm) {
          setFieldErr('sphCardExpiry', 'Card has expired.');
          valid = false;
        } else setFieldErr('sphCardExpiry', '');
      }

      if (!/^\d{3,4}$/.test(cvv)) {
        setFieldErr('sphCardCvv', 'Enter 3 or 4 digits.');
        valid = false;
      } else setFieldErr('sphCardCvv', '');
    } else {
      const name = (document.getElementById('sphCashName')?.value || '').trim();
      const phone = (document.getElementById('sphCashPhone')?.value || '').replace(/[\s()-]/g, '');
      const addr = (document.getElementById('sphCashAddress')?.value || '').trim();

      if (name.length < 2) {
        setFieldErr('sphCashName', 'Enter your full name.');
        valid = false;
      } else setFieldErr('sphCashName', '');

      if (!/^\+?\d{7,15}$/.test(phone)) {
        setFieldErr('sphCashPhone', 'Enter a valid phone number (7–15 digits).');
        valid = false;
      } else setFieldErr('sphCashPhone', '');

      if (addr.length < 6) {
        setFieldErr('sphCashAddress', 'Enter your delivery address.');
        valid = false;
      } else setFieldErr('sphCashAddress', '');
    }
    return valid;
  }

  function onBodyClick(e) {
    const inc = e.target.closest('[data-sph-inc]');
    if (inc) {
      const key = inc.dataset.sphInc;
      const { id } = Store.parseCartKey(key);
      const p = Store.getProducts().find((item) => item.id === id);
      if (p) {
        const stock = Math.max(0, Math.floor(Number(p.stock) || 0));
        if (Store.getCartQtyForProduct(id) >= stock) {
          showToast(`Only ${stock} of ${p.name} in stock`);
          return;
        }
      }
      Store.setCartQty(key, 1);
      render();
      return;
    }
    const dec = e.target.closest('[data-sph-dec]');
    if (dec) {
      Store.setCartQty(dec.dataset.sphDec, -1);
      render();
      return;
    }
    const payBtn = e.target.closest('[data-sph-pay]');
    if (payBtn) {
      paymentMethod = payBtn.dataset.sphPay;
      render();
    }
  }

  function onPlaceOrder() {
    if (!validateCheckout()) return;
    const products = Store.getProducts();
    const cartObj = Store.getCart();
    const { total } = Store.getCartTotals(products);

    // Check available stock before completing order
    const qtyByProd = {};
    Object.keys(cartObj).forEach((key) => {
      const qty = Math.max(0, Number(cartObj[key]) || 0);
      if (!qty) return;
      const { id } = Store.parseCartKey(key);
      qtyByProd[id] = (qtyByProd[id] || 0) + qty;
    });
    for (const id of Object.keys(qtyByProd)) {
      const p = products.find((item) => item.id === id);
      if (!p) continue;
      const stock = Math.max(0, Math.floor(Number(p.stock) || 0));
      if (qtyByProd[id] > stock) {
        showToast(stock === 0 ? `${p.name} is out of stock` : `Only ${stock} of ${p.name} left in stock`);
        return;
      }
    }

    const items = [];
    Object.keys(cartObj).forEach((key) => {
      const qty = Math.max(0, Number(cartObj[key]) || 0);
      if (!qty) return;
      const { id, size } = Store.parseCartKey(key);
      const p = products.find((item) => item.id === id);
      if (!p) return;
      items.push({
        id: p.id,
        name: p.name,
        size,
        qty,
        unitPrice: Store.getFinalPrice(p),
        img: p.img
      });
    });

    let customer = {};
    if (paymentMethod === 'card') {
      const numDigits = (document.getElementById('sphCardNumber')?.value || '').replace(/\s+/g, '');
      customer = {
        name: (document.getElementById('sphCardName')?.value || '').trim(),
        cardLast4: numDigits.slice(-4)
      };
    } else {
      customer = {
        name: (document.getElementById('sphCashName')?.value || '').trim(),
        phone: (document.getElementById('sphCashPhone')?.value || '').trim(),
        address: (document.getElementById('sphCashAddress')?.value || '').trim()
      };
    }

    const saved = Store.addOrder({
      method: paymentMethod === 'card' ? 'Credit Card' : 'Cash on Delivery',
      customer,
      items,
      total
    });

    orderConfirmedRef = {
      ref: saved.ref,
      method: saved.method,
      total: saved.total
    };
    Store.clearCart();
    render();
  }

  function open() {
    injectUI();
    render();
    backdropEl.classList.add('is-open');
    backdropEl.setAttribute('aria-hidden', 'false');
  }

  function close() {
    if (!backdropEl) return;
    backdropEl.classList.remove('is-open');
    backdropEl.setAttribute('aria-hidden', 'true');
  }

  function add(id, size, notify = true) {
    injectUI();
    const p = Store.getProducts().find((item) => item.id === id);
    if (!p) return false;
    const stock = Math.max(0, Math.floor(Number(p.stock) || 0));
    if (stock <= 0 || Store.getCartQtyForProduct(id) >= stock) {
      if (notify) {
        showToast(stock <= 0 ? `${p.name} is out of stock` : `Only ${stock} of ${p.name} in stock`);
      }
      return false;
    }
    const chosenSize = size || (p.sizes && p.sizes[0]) || '';
    orderConfirmedRef = null;
    Store.addToCart(id, chosenSize, 1);
    syncTotals();
    if (backdropEl && backdropEl.classList.contains('is-open')) render();
    if (notify) {
      showToast(`${p.name}${chosenSize ? ` (Size ${chosenSize})` : ''} added to bag`);
    }
    return true;
  }

  function init() {
    injectUI();
    syncTotals();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  global.SapheiraBag = { open, close, render, add, syncTotals };
})(window);
