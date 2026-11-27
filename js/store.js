(function (global) {
  const KEYS = {
    USERS: "faction_users_v1",
    SESSION: "faction_session_v1",
    PRODUCTS: "faction_products_v1",
    WISHLISTS: "faction_wishlists_v1"
  };

  const memoryFallback = {};

  function readStorage(key, fallback) {
    try {
      const raw = global.localStorage.getItem(key);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch (_err) {
      return key in memoryFallback ? memoryFallback[key] : fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      global.localStorage.setItem(key, JSON.stringify(value));
    } catch (_err) {
      memoryFallback[key] = value;
    }
  }

  function clone(val) {
    return JSON.parse(JSON.stringify(val));
  }

  function initSeedData() {
    const data = global.FactionData;
    const users = readStorage(KEYS.USERS, null);
    if (!Array.isArray(users) || users.length === 0) {
      writeStorage(KEYS.USERS, [clone(data.DEMO_USER)]);
    }

    const products = readStorage(KEYS.PRODUCTS, null);
    if (!Array.isArray(products)) {
      writeStorage(KEYS.PRODUCTS, clone(data.DEFAULT_PRODUCTS));
    }

    const wishlists = readStorage(KEYS.WISHLISTS, null);
    if (!wishlists || typeof wishlists !== "object") {
      writeStorage(KEYS.WISHLISTS, {
        [data.DEMO_USER.id]: clone(data.DEFAULT_WISHLIST),
        guest: []
      });
    }
  }

  function getUsers() {
    return readStorage(KEYS.USERS, []);
  }

  function saveUsers(users) {
    writeStorage(KEYS.USERS, users);
  }

  function getCurrentUser() {
    const session = readStorage(KEYS.SESSION, null);
    if (!session || !session.userId) return null;
    return getUsers().find((u) => u.id === session.userId) || null;
  }

  function signup({ name, email, password, preferredLine }) {
    const cleanName = String(name || "").trim();
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanPassword = String(password || "");

    if (cleanName.length < 2) {
      return { ok: false, error: "Please enter your full name (at least 2 characters)." };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { ok: false, error: "Please enter a valid email address." };
    }
    if (cleanPassword.length < 6) {
      return { ok: false, error: "Password must be at least 6 characters long." };
    }

    const users = getUsers();
    if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      return { ok: false, error: "An account with this email already exists. Try logging in." };
    }

    const newUser = {
      id: "usr_" + Date.now().toString(36),
      name: cleanName,
      email: cleanEmail,
      password: cleanPassword,
      preferredLine: preferredLine || "Unisex",
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    saveUsers(users);

    // Merge any guest wishlist items into the newly created account
    const wishlists = readStorage(KEYS.WISHLISTS, { guest: [] });
    const guestItems = Array.isArray(wishlists.guest) ? wishlists.guest : [];
    wishlists[newUser.id] = Array.from(new Set(guestItems));
    wishlists.guest = [];
    writeStorage(KEYS.WISHLISTS, wishlists);

    writeStorage(KEYS.SESSION, { userId: newUser.id, loggedInAt: new Date().toISOString() });
    return { ok: true, user: newUser, mergedCount: wishlists[newUser.id].length };
  }

  function login({ email, password }) {
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanPassword = String(password || "");
    const user = getUsers().find((u) => u.email.toLowerCase() === cleanEmail);

    if (!user || user.password !== cleanPassword) {
      return { ok: false, error: "Invalid email or password." };
    }

    // Merge guest wishlist additions into user's saved wishlist on login
    const wishlists = readStorage(KEYS.WISHLISTS, { guest: [] });
    const guestItems = Array.isArray(wishlists.guest) ? wishlists.guest : [];
    const userItems = Array.isArray(wishlists[user.id]) ? wishlists[user.id] : [];
    if (guestItems.length > 0) {
      wishlists[user.id] = Array.from(new Set([...userItems, ...guestItems]));
      wishlists.guest = [];
      writeStorage(KEYS.WISHLISTS, wishlists);
    }

    writeStorage(KEYS.SESSION, { userId: user.id, loggedInAt: new Date().toISOString() });
    return { ok: true, user };
  }

  function logout() {
    const user = getCurrentUser();
    try {
      global.localStorage.removeItem(KEYS.SESSION);
    } catch (_err) {
      delete memoryFallback[KEYS.SESSION];
    }
    return user;
  }

  // Products CRUD
  function getProducts() {
    return readStorage(KEYS.PRODUCTS, []);
  }

  function saveProducts(products) {
    writeStorage(KEYS.PRODUCTS, products);
  }

  function getProductById(id) {
    return getProducts().find((p) => p.id === id) || null;
  }

  function generateSku(category) {
    const prefix = String(category || "GEN").slice(0, 3).toUpperCase();
    const suffix = Math.floor(100 + Math.random() * 900);
    return `FAC-${prefix}-${suffix}`;
  }

  function createProduct(payload) {
    const products = getProducts();
    const newProduct = {
      id: "prd_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      sku: generateSku(payload.category),
      name: String(payload.name).trim(),
      category: payload.category,
      line: payload.line,
      price: Number(payload.price),
      originalPrice: payload.originalPrice ? Number(payload.originalPrice) : null,
      stock: Math.max(0, Number(payload.stock) || 0),
      color: String(payload.color).trim(),
      material: String(payload.material || "Atelier Textile").trim(),
      badge: payload.badge || "",
      sizes: Array.isArray(payload.sizes) && payload.sizes.length ? payload.sizes : ["M"],
      image: payload.image || "assets/coat-trench.jpg",
      description: String(payload.description).trim(),
      createdAt: Date.now()
    };

    const next = [newProduct, ...products];
    saveProducts(next);
    return newProduct;
  }

  function updateProduct(id, payload) {
    const products = getProducts();
    let updated = null;
    const next = products.map((item) => {
      if (item.id !== id) return item;
      updated = {
        ...item,
        name: String(payload.name).trim(),
        category: payload.category,
        line: payload.line,
        price: Number(payload.price),
        originalPrice: payload.originalPrice ? Number(payload.originalPrice) : null,
        stock: Math.max(0, Number(payload.stock) || 0),
        color: String(payload.color).trim(),
        material: String(payload.material || "Atelier Textile").trim(),
        badge: payload.badge || "",
        sizes: Array.isArray(payload.sizes) && payload.sizes.length ? payload.sizes : ["M"],
        image: payload.image || item.image,
        description: String(payload.description).trim(),
        updatedAt: Date.now()
      };
      return updated;
    });

    if (updated) {
      saveProducts(next);
    }
    return updated;
  }

  function deleteProduct(id) {
    const products = getProducts();
    const target = products.find((p) => p.id === id);
    if (!target) return null;

    const nextProducts = products.filter((p) => p.id !== id);
    saveProducts(nextProducts);

    // Prune deleted product ID across all wishlists
    const wishlists = readStorage(KEYS.WISHLISTS, {});
    Object.keys(wishlists).forEach((ownerKey) => {
      if (Array.isArray(wishlists[ownerKey])) {
        wishlists[ownerKey] = wishlists[ownerKey].filter((pid) => pid !== id);
      }
    });
    writeStorage(KEYS.WISHLISTS, wishlists);

    return target;
  }

  function resetCatalog() {
    const defaults = clone(global.FactionData.DEFAULT_PRODUCTS);
    saveProducts(defaults);
    const validIds = new Set(defaults.map((p) => p.id));

    const wishlists = readStorage(KEYS.WISHLISTS, {});
    Object.keys(wishlists).forEach((ownerKey) => {
      if (Array.isArray(wishlists[ownerKey])) {
        wishlists[ownerKey] = wishlists[ownerKey].filter((pid) => validIds.has(pid));
      }
    });
    writeStorage(KEYS.WISHLISTS, wishlists);
    return defaults;
  }

  // Wishlist Management (Per User + Guest)
  function getWishlistOwnerKey() {
    const user = getCurrentUser();
    return user ? user.id : "guest";
  }

  function getWishlistIds() {
    const wishlists = readStorage(KEYS.WISHLISTS, {});
    const ownerKey = getWishlistOwnerKey();
    const rawIds = Array.isArray(wishlists[ownerKey]) ? wishlists[ownerKey] : [];
    const existingIds = new Set(getProducts().map((p) => p.id));
    return rawIds.filter((id) => existingIds.has(id));
  }

  function isWishlisted(productId) {
    return getWishlistIds().includes(productId);
  }

  function toggleWishlist(productId) {
    const wishlists = readStorage(KEYS.WISHLISTS, {});
    const ownerKey = getWishlistOwnerKey();
    const current = Array.isArray(wishlists[ownerKey]) ? wishlists[ownerKey] : [];
    const exists = current.includes(productId);

    const next = exists ? current.filter((id) => id !== productId) : [productId, ...current];
    wishlists[ownerKey] = next;
    writeStorage(KEYS.WISHLISTS, wishlists);

    return {
      added: !exists,
      ids: getWishlistIds()
    };
  }

  function clearWishlist() {
    const wishlists = readStorage(KEYS.WISHLISTS, {});
    const ownerKey = getWishlistOwnerKey();
    wishlists[ownerKey] = [];
    writeStorage(KEYS.WISHLISTS, wishlists);
  }

  // Search, Multi-Facet Filter & Sort Engine
  function filterAndSortProducts(products, filters, wishlistIds) {
    const wishlistSet = new Set(wishlistIds || []);
    const tokens = String(filters.search || "")
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);

    const filtered = products.filter((product) => {
      if (filters.category && filters.category !== "All" && product.category !== filters.category) {
        return false;
      }
      if (filters.line && filters.line !== "All" && product.line !== filters.line) {
        return false;
      }
      if (filters.size && filters.size !== "All" && !(product.sizes || []).includes(filters.size)) {
        return false;
      }
      if (filters.color && filters.color !== "All" && product.color.toLowerCase() !== filters.color.toLowerCase()) {
        return false;
      }
      if (typeof filters.maxPrice === "number" && product.price > filters.maxPrice) {
        return false;
      }
      if (filters.inStockOnly && product.stock <= 0) {
        return false;
      }
      if (filters.onSaleOnly && !(product.originalPrice && product.originalPrice > product.price) && product.badge !== "SALE") {
        return false;
      }
      if (filters.savedOnly && !wishlistSet.has(product.id)) {
        return false;
      }

      if (tokens.length > 0) {
        const haystack = [
          product.name,
          product.category,
          product.line,
          product.color,
          product.material,
          product.description,
          product.sku,
          product.badge
        ]
          .join(" ")
          .toLowerCase();

        if (!tokens.every((token) => haystack.includes(token))) {
          return false;
        }
      }

      return true;
    });

    const sorted = filtered.slice();
    switch (filters.sort) {
      case "price-asc":
        sorted.sort((a, b) => a.price - b.price);
        break;
      case "price-desc":
        sorted.sort((a, b) => b.price - a.price);
        break;
      case "newest":
        sorted.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        break;
      case "name-asc":
        sorted.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case "featured":
      default:
        break;
    }

    return sorted;
  }

  initSeedData();

  global.FactionStore = {
    getCurrentUser,
    signup,
    login,
    logout,
    getProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct,
    resetCatalog,
    getWishlistIds,
    isWishlisted,
    toggleWishlist,
    clearWishlist,
    filterAndSortProducts
  };
})(window);
