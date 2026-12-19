(function (global) {
  'use strict';

  const KEYS = {
    products: 'sapheira_products_v1',
    orders: 'sapheira_orders_v1',
    auth: 'sapheira_admin_auth_v1',
    cart: 'sapheira_cart_v1'
  };

  const ORDER_STATUSES = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

  const DEFAULT_SIZES = {
    ring: ['5', '6', '7', '8', '9'],
    bracelet: ['S', 'M', 'L'],
    set: ['Standard', 'Long (45cm)']
  };

  const DEFAULT_PRODUCTS = [
    {
      id: 'blue',
      kind: 'ring',
      name: 'Royal Blue Sapphire',
      meta: 'Oval Solitaire · Platinum',
      price: 4850,
      discount: 0,
      stock: 10,
      sizes: ['5', '6', '7', '8', '9'],
      img: './assests/ring.webp',
      modelImg: './assests/hand.webp'
    },
    {
      id: 'red',
      kind: 'ring',
      name: 'Crimson Ruby',
      meta: 'Oval Solitaire · Platinum',
      price: 5200,
      discount: 0,
      stock: 10,
      sizes: ['5', '6', '7', '8', '9'],
      img: './assests/ring_red.webp',
      modelImg: './assests/hand_red.webp'
    },
    {
      id: 'crystal',
      kind: 'ring',
      name: 'Brilliant Solitaire',
      meta: 'Six-Prong Diamond · Platinum',
      price: 4400,
      discount: 0,
      stock: 10,
      sizes: ['5', '6', '7', '8', '9'],
      img: './assests/crystal ring.webp',
      modelImg: './assests/hand_crystal ring.webp'
    },
    {
      id: 'golden',
      kind: 'ring',
      name: 'Aurelia Pear',
      meta: 'Marquise Crown · 18k Gold',
      price: 4950,
      discount: 0,
      stock: 10,
      sizes: ['5', '6', '7', '8', '9'],
      img: './assests/crystal golden ring.webp',
      modelImg: './assests/hand_crystal golden ring.webp'
    },
    {
      id: 'crystal-b',
      kind: 'bracelet',
      name: 'Multi-Cut Tennis',
      meta: 'Mixed Diamonds · Platinum',
      price: 3600,
      discount: 0,
      stock: 10,
      sizes: ['S', 'M', 'L'],
      img: './assests/crystal bracelet.webp',
      modelImg: './assests/hand_crystal bracelet.webp'
    },
    {
      id: 'silver-b',
      kind: 'bracelet',
      name: 'Pav\u00e9 Link',
      meta: 'Interwoven Chain · White Gold',
      price: 2950,
      discount: 0,
      stock: 10,
      sizes: ['S', 'M', 'L'],
      img: './assests/selver bracelet.webp',
      modelImg: './assests/hand_selver bracelet.webp'
    },
    {
      id: 'set1',
      kind: 'set',
      name: 'Ros\u00e9 Halo Parure',
      meta: 'Rose-Tinted Crystal · Necklace & Drop Earrings',
      price: 6800,
      discount: 0,
      stock: 10,
      sizes: ['Standard', 'Long (45cm)'],
      img: './assests/Necklace & Earrings Set 1.webp',
      modelImg: './assests/model for Necklace & Earrings Set 1.webp'
    },
    {
      id: 'set2',
      kind: 'set',
      name: 'Celeste Marquise Set',
      meta: 'Floral Diamond Cluster · Necklace & Earrings',
      price: 7400,
      discount: 0,
      stock: 10,
      sizes: ['Standard', 'Long (45cm)'],
      img: './assests/Necklace & Earrings Set 2.webp',
      modelImg: './assests/model for Necklace & Earrings Set 2.webp'
    },
    {
      id: 'set3',
      kind: 'set',
      name: 'Aurelia Scroll Set',
      meta: '18k Gold Filigree · Necklace & Earrings',
      price: 6200,
      discount: 0,
      stock: 10,
      sizes: ['Standard', 'Long (45cm)'],
      img: './assests/Necklace & Earrings Set 3.webp',
      modelImg: './assests/model for Necklace & Earrings Set 3.webp'
    }
  ];

  function safeParse(raw, fallback) {
    if (!raw) return fallback;
    try {
      const parsed = JSON.parse(raw);
      return parsed !== null && parsed !== undefined ? parsed : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function cloneDefaults() {
    return DEFAULT_PRODUCTS.map((p) => Object.assign({}, p, { sizes: p.sizes.slice() }));
  }

  function normalizeProduct(p) {
    const kind = p.kind === 'bracelet' || p.kind === 'set' ? p.kind : 'ring';
    const sizes = Array.isArray(p.sizes) && p.sizes.length
      ? p.sizes.map((s) => String(s).trim()).filter(Boolean)
      : DEFAULT_SIZES[kind].slice();
    const price = Math.max(0, Number(p.price) || 0);
    const discount = Math.max(0, Math.min(90, Number(p.discount) || 0));
    const hasStock = p.stock !== undefined && p.stock !== null && p.stock !== '';
    const stock = hasStock ? Math.max(0, Math.floor(Number(p.stock) || 0)) : 10;
    return {
      id: String(p.id || ('prod-' + Date.now() + '-' + Math.floor(Math.random() * 1000))),
      kind,
      name: String(p.name || 'Untitled Piece').trim(),
      meta: String(p.meta || '').trim(),
      price,
      discount,
      stock,
      sizes: sizes.length ? sizes : DEFAULT_SIZES[kind].slice(),
      img: String(p.img || '').trim(),
      modelImg: String(p.modelImg || '').trim()
    };
  }

  function getProducts() {
    try {
      const raw = localStorage.getItem(KEYS.products);
      if (!raw) {
        const defaults = cloneDefaults();
        localStorage.setItem(KEYS.products, JSON.stringify(defaults));
        return defaults;
      }
      const parsed = safeParse(raw, null);
      if (!Array.isArray(parsed)) {
        const defaults = cloneDefaults();
        localStorage.setItem(KEYS.products, JSON.stringify(defaults));
        return defaults;
      }
      return parsed.map(normalizeProduct);
    } catch (_) {
      return cloneDefaults();
    }
  }

  function saveProducts(list) {
    const normalized = (Array.isArray(list) ? list : []).map(normalizeProduct);
    try {
      localStorage.setItem(KEYS.products, JSON.stringify(normalized));
      return { ok: true, products: normalized };
    } catch (err) {
      return { ok: false, error: 'Storage limit reached. Try smaller images or image paths.' };
    }
  }

  function resetProducts() {
    const defaults = cloneDefaults();
    try {
      localStorage.setItem(KEYS.products, JSON.stringify(defaults));
    } catch (_) {}
    return defaults;
  }

  function getFinalPrice(product) {
    const price = Math.max(0, Number(product?.price) || 0);
    const discount = Math.max(0, Math.min(90, Number(product?.discount) || 0));
    if (!discount) return price;
    return Math.round(price * (1 - discount / 100));
  }

  function getOrders() {
    try {
      const parsed = safeParse(localStorage.getItem(KEYS.orders), []);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function saveOrders(list) {
    try {
      localStorage.setItem(KEYS.orders, JSON.stringify(Array.isArray(list) ? list : []));
      return true;
    } catch (_) {
      return false;
    }
  }

  function adjustStockForItems(items, direction) {
    if (!Array.isArray(items) || !items.length || !direction) return false;
    const products = getProducts();
    let stockChanged = false;
    items.forEach((it) => {
      const idx = products.findIndex((p) => p.id === it.id);
      if (idx !== -1) {
        const qty = Math.max(0, Math.floor(Number(it.qty) || 0));
        if (qty > 0) {
          products[idx].stock = Math.max(0, (Number(products[idx].stock) || 0) + direction * qty);
          stockChanged = true;
        }
      }
    });
    if (stockChanged) {
      saveProducts(products);
    }
    return stockChanged;
  }

  function addOrder(order) {
    const orders = getOrders();
    const items = Array.isArray(order.items) ? order.items : [];
    const status = ORDER_STATUSES.includes(order.status) ? order.status : 'Pending';
    const record = {
      ref: order.ref || ('SPH-' + Math.floor(100000 + Math.random() * 900000)),
      createdAt: order.createdAt || new Date().toISOString(),
      status,
      method: order.method || 'Credit Card',
      customer: order.customer || {},
      items,
      total: Math.max(0, Number(order.total) || 0)
    };

    // Subtract ordered quantities from product stock (unless created already cancelled)
    const stockChanged = status !== 'Cancelled' ? adjustStockForItems(items, -1) : false;

    orders.unshift(record);
    saveOrders(orders);
    if (stockChanged && typeof global.dispatchEvent === 'function') {
      global.dispatchEvent(new CustomEvent('sapheira:products-updated'));
    }
    return record;
  }

  function getCartQtyForProduct(productId) {
    const cartObj = getCart();
    let totalQty = 0;
    Object.keys(cartObj).forEach((key) => {
      const { id } = parseCartKey(key);
      if (id === productId) {
        totalQty += Math.max(0, Number(cartObj[key]) || 0);
      }
    });
    return totalQty;
  }

  function updateOrderStatus(ref, status) {
    if (!ORDER_STATUSES.includes(status)) return false;
    const orders = getOrders();
    const idx = orders.findIndex((o) => o.ref === ref);
    if (idx === -1) return false;
    const prevStatus = orders[idx].status;
    if (prevStatus === status) return true;

    orders[idx].status = status;
    const saved = saveOrders(orders);
    if (!saved) return false;

    let stockChanged = false;
    if (prevStatus !== 'Cancelled' && status === 'Cancelled') {
      // Restore stock when an order is cancelled
      stockChanged = adjustStockForItems(orders[idx].items, 1);
    } else if (prevStatus === 'Cancelled' && status !== 'Cancelled') {
      // Re-deduct stock when a cancelled order is reopened
      stockChanged = adjustStockForItems(orders[idx].items, -1);
    }

    if (stockChanged && typeof global.dispatchEvent === 'function') {
      global.dispatchEvent(new CustomEvent('sapheira:products-updated'));
    }
    return true;
  }

  function isLoggedIn() {
    try {
      return localStorage.getItem(KEYS.auth) === 'true';
    } catch (_) {
      return false;
    }
  }

  function parseCartKey(key) {
    const str = String(key || '');
    const sep = str.indexOf('::');
    return sep === -1 ? { id: str, size: '' } : { id: str.slice(0, sep), size: str.slice(sep + 2) };
  }

  function getCart() {
    try {
      const parsed = safeParse(localStorage.getItem(KEYS.cart), {});
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  function saveCart(cartObj) {
    try {
      localStorage.setItem(KEYS.cart, JSON.stringify(cartObj && typeof cartObj === 'object' ? cartObj : {}));
      return true;
    } catch (_) {
      return false;
    }
  }

  function getCartTotals(products) {
    const list = Array.isArray(products) ? products : getProducts();
    const cartObj = getCart();
    let count = 0;
    let total = 0;
    Object.keys(cartObj).forEach((key) => {
      const qty = Math.max(0, Number(cartObj[key]) || 0);
      if (!qty) return;
      const { id } = parseCartKey(key);
      const p = list.find((item) => item.id === id);
      if (p) {
        count += qty;
        total += getFinalPrice(p) * qty;
      }
    });
    return { count, total };
  }

  function addToCart(id, size, delta = 1) {
    const cartObj = getCart();
    const key = `${id}::${size || ''}`;
    const next = Math.max(0, (Number(cartObj[key]) || 0) + delta);
    if (next <= 0) delete cartObj[key];
    else cartObj[key] = next;
    saveCart(cartObj);
    return cartObj;
  }

  function setCartQty(key, delta) {
    const cartObj = getCart();
    const next = Math.max(0, (Number(cartObj[key]) || 0) + delta);
    if (next <= 0) delete cartObj[key];
    else cartObj[key] = next;
    saveCart(cartObj);
    return cartObj;
  }

  function clearCart() {
    saveCart({});
    return {};
  }

  function login(username, password) {
    const u = String(username || '').trim();
    const p = String(password || '');
    if (u === 'admin' && p === 'admin') {
      try {
        localStorage.setItem(KEYS.auth, 'true');
      } catch (_) {}
      return true;
    }
    return false;
  }

  function logout() {
    try {
      localStorage.removeItem(KEYS.auth);
    } catch (_) {}
  }

  function fmtMoney(n) {
    return '$' + Math.round(Number(n) || 0).toLocaleString('en-US');
  }

  function defaultSizesForKind(kind) {
    return (DEFAULT_SIZES[kind] || DEFAULT_SIZES.ring).slice();
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Compress uploaded image files before storing as data URLs in localStorage
  function fileToDataUrl(file, maxDim = 900, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Could not read file.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => resolve(String(reader.result));
        img.onload = () => {
          const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
          const w = Math.max(1, Math.round(img.naturalWidth * scale));
          const h = Math.max(1, Math.round(img.naturalHeight * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          const preserveAlpha = file.type === 'image/png' || file.type === 'image/webp';
          try {
            const out = preserveAlpha
              ? canvas.toDataURL('image/webp', quality)
              : canvas.toDataURL('image/jpeg', quality);
            resolve(out);
          } catch (_) {
            resolve(String(reader.result));
          }
        };
        img.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    });
  }

  global.SapheiraStore = {
    KEYS,
    ORDER_STATUSES,
    DEFAULT_SIZES,
    DEFAULT_PRODUCTS,
    getProducts,
    saveProducts,
    resetProducts,
    getFinalPrice,
    getOrders,
    saveOrders,
    addOrder,
    updateOrderStatus,
    parseCartKey,
    getCart,
    saveCart,
    getCartTotals,
    getCartQtyForProduct,
    addToCart,
    setCartQty,
    clearCart,
    isLoggedIn,
    login,
    logout,
    fmtMoney,
    defaultSizesForKind,
    escapeHtml,
    fileToDataUrl
  };
})(window);
