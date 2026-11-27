(function (global) {
  const Store = global.FactionStore;
  const Data = global.FactionData;

  const DEFAULT_FILTERS = {
    search: "",
    category: "All",
    line: "All",
    size: "All",
    color: "All",
    maxPrice: 1200,
    inStockOnly: false,
    onSaleOnly: false,
    savedOnly: false,
    sort: "featured"
  };

  const state = {
    filters: { ...DEFAULT_FILTERS },
    studioEditMode: false,
    detailProductId: null,
    detailSelectedSize: null,
    confirmCallback: null,
    uploadedImageDataUrl: null
  };

  const els = {};

  function cacheElements() {
    const ids = [
      "searchInput",
      "clearSearchBtn",
      "searchKbd",
      "openCreateProductBtn",
      "openWishlistBtn",
      "wishlistCountBadge",
      "authArea",
      "heroStudioBtn",
      "metricTotalProducts",
      "metricWishlistCount",
      "metricUserStatus",
      "mobileFilterToggle",
      "filterSidebar",
      "closeFilterSidebarBtn",
      "resultsSummary",
      "toggleInStockBtn",
      "toggleOnSaleBtn",
      "toggleSavedOnlyBtn",
      "toggleStudioModeBtn",
      "sortSelect",
      "activeFiltersBar",
      "activeFiltersList",
      "clearAllFiltersBtn",
      "categoryFilterList",
      "lineFilterList",
      "sizeFilterList",
      "colorFilterList",
      "priceRangeInput",
      "priceReadout",
      "resetSidebarFiltersBtn",
      "resetDefaultCatalogBtn",
      "productGrid",
      "catalogEmptyState",
      "emptyResetBtn",
      "emptyCreateBtn",
      "footerAddProductBtn",
      "footerWishlistBtn",
      "footerAuthBtn",
      "modalBackdrop",
      "wishlistDrawer",
      "wishlistOwnerLabel",
      "wishlistItemsContainer",
      "wishlistTotalValue",
      "closeWishlistBtn",
      "clearWishlistBtn",
      "wishlistContinueBtn",
      "authModal",
      "authModalTitle",
      "closeAuthModalBtn",
      "tabSignupBtn",
      "tabLoginBtn",
      "signupForm",
      "signupError",
      "signupName",
      "signupEmail",
      "signupPassword",
      "signupConfirm",
      "signupLine",
      "loginForm",
      "loginError",
      "loginEmail",
      "loginPassword",
      "fillDemoAccountBtn",
      "accountModal",
      "closeAccountModalBtn",
      "accountProfileBody",
      "productDetailModal",
      "closeDetailModalBtn",
      "productDetailContent",
      "productFormModal",
      "productFormTitle",
      "closeProductFormBtn",
      "productCrudForm",
      "crudProductId",
      "crudFormError",
      "crudName",
      "crudCategory",
      "crudLine",
      "crudPrice",
      "crudOriginalPrice",
      "crudStock",
      "crudColor",
      "crudMaterial",
      "crudBadge",
      "crudSizesGroup",
      "crudDescription",
      "crudPreviewImg",
      "crudImagePreset",
      "crudImageUrl",
      "crudImageFile",
      "cancelProductFormBtn",
      "saveProductBtn",
      "confirmModal",
      "confirmTitle",
      "confirmMessage",
      "closeConfirmBtn",
      "cancelConfirmBtn",
      "acceptConfirmBtn",
      "toastContainer"
    ];

    ids.forEach((id) => {
      els[id] = document.getElementById(id);
    });
    els.navLinks = Array.from(document.querySelectorAll("[data-nav-category]"));
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatCurrency(amount) {
    return "$" + Number(amount || 0).toLocaleString("en-US");
  }

  function getInitials(name) {
    const parts = String(name || "U").trim().split(/\s+/);
    return parts.slice(0, 2).map((p) => p[0].toUpperCase()).join("");
  }

  function showToast(message, variant = "default") {
    const toast = document.createElement("div");
    toast.className = `toast ${variant === "success" ? "is-success" : variant === "danger" ? "is-danger" : ""}`;
    toast.textContent = message;
    els.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transition = "opacity 200ms ease";
      setTimeout(() => toast.remove(), 220);
    }, 3200);
  }

  // Modal & Drawer Orchestration
  function closeAllOverlays() {
    [
      els.wishlistDrawer,
      els.authModal,
      els.accountModal,
      els.productDetailModal,
      els.productFormModal,
      els.confirmModal
    ].forEach((node) => node.classList.add("hidden"));
    els.filterSidebar.classList.remove("is-open");
    els.modalBackdrop.classList.add("hidden");
    document.body.style.overflow = "";
  }

  function openOverlay(node) {
    closeAllOverlays();
    node.classList.remove("hidden");
    els.modalBackdrop.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  // Auth UI Rendering
  function renderAuthHeader() {
    const user = Store.getCurrentUser();
    if (!user) {
      els.authArea.innerHTML = `
        <button type="button" class="btn btn-outline btn-sm" id="headerLoginBtn">Log In</button>
        <button type="button" class="btn btn-primary btn-sm" id="headerSignupBtn">Sign Up</button>
      `;
      document.getElementById("headerLoginBtn").addEventListener("click", () => openAuthModal("login"));
      document.getElementById("headerSignupBtn").addEventListener("click", () => openAuthModal("signup"));
      els.metricUserStatus.textContent = "Guest";
    } else {
      const firstName = escapeHtml(user.name.split(" ")[0]);
      const initials = escapeHtml(getInitials(user.name));
      els.authArea.innerHTML = `
        <div class="user-pill-group">
          <button type="button" class="user-profile-btn" id="headerAccountBtn" title="View account profile">
            <span class="user-avatar">${initials}</span>
            <span>${firstName}</span>
          </button>
          <button type="button" class="btn btn-outline btn-sm" id="headerLogoutBtn">Log Out</button>
        </div>
      `;
      document.getElementById("headerAccountBtn").addEventListener("click", openAccountModal);
      document.getElementById("headerLogoutBtn").addEventListener("click", handleLogout);
      els.metricUserStatus.textContent = firstName;
    }
  }

  function openAuthModal(tab = "signup") {
    els.signupError.classList.add("hidden");
    els.loginError.classList.add("hidden");
    switchAuthTab(tab);
    openOverlay(els.authModal);
    if (tab === "signup") {
      els.signupName.focus();
    } else {
      els.loginEmail.focus();
    }
  }

  function switchAuthTab(tab) {
    const isSignup = tab === "signup";
    els.tabSignupBtn.classList.toggle("is-active", isSignup);
    els.tabLoginBtn.classList.toggle("is-active", !isSignup);
    els.tabSignupBtn.setAttribute("aria-selected", String(isSignup));
    els.tabLoginBtn.setAttribute("aria-selected", String(!isSignup));
    els.signupForm.classList.toggle("hidden", !isSignup);
    els.loginForm.classList.toggle("hidden", isSignup);
    els.authModalTitle.textContent = isSignup ? "Create Account" : "Welcome Back";
  }

  function handleSignupSubmit(e) {
    e.preventDefault();
    els.signupError.classList.add("hidden");

    const name = els.signupName.value;
    const email = els.signupEmail.value;
    const password = els.signupPassword.value;
    const confirm = els.signupConfirm.value;
    const preferredLine = els.signupLine.value;

    if (password !== confirm) {
      els.signupError.textContent = "Passwords do not match.";
      els.signupError.classList.remove("hidden");
      return;
    }

    const result = Store.signup({ name, email, password, preferredLine });
    if (!result.ok) {
      els.signupError.textContent = result.error;
      els.signupError.classList.remove("hidden");
      return;
    }

    els.signupForm.reset();
    closeAllOverlays();
    renderAll();
    const extra = result.mergedCount > 0 ? ` (${result.mergedCount} wishlist item${result.mergedCount > 1 ? "s" : ""} synced)` : "";
    showToast(`Welcome to FACTION, ${result.user.name}!${extra}`, "success");
  }

  function handleLoginSubmit(e) {
    e.preventDefault();
    els.loginError.classList.add("hidden");

    const result = Store.login({
      email: els.loginEmail.value,
      password: els.loginPassword.value
    });

    if (!result.ok) {
      els.loginError.textContent = result.error;
      els.loginError.classList.remove("hidden");
      return;
    }

    els.loginForm.reset();
    closeAllOverlays();
    renderAll();
    showToast(`Signed in as ${result.user.name}.`, "success");
  }

  function handleLogout() {
    const previousUser = Store.logout();
    closeAllOverlays();
    renderAll();
    showToast(previousUser ? `Logged out of ${previousUser.name}'s account.` : "Logged out.");
  }

  function openAccountModal() {
    const user = Store.getCurrentUser();
    if (!user) {
      openAuthModal("login");
      return;
    }
    const wishlistCount = Store.getWishlistIds().length;
    const totalProducts = Store.getProducts().length;
    const joinedDate = new Date(user.createdAt).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric"
    });

    els.accountProfileBody.innerHTML = `
      <div class="account-summary-card">
        <div class="account-avatar-lg">${escapeHtml(getInitials(user.name))}</div>
        <div>
          <strong>${escapeHtml(user.name)}</strong>
          <div class="drawer-subtitle">${escapeHtml(user.email)}</div>
        </div>
      </div>

      <div class="account-meta-list">
        <div class="account-meta-box">
          <span>Department</span>
          <strong>${escapeHtml(user.preferredLine)}</strong>
        </div>
        <div class="account-meta-box">
          <span>Member Since</span>
          <strong>${escapeHtml(joinedDate)}</strong>
        </div>
        <div class="account-meta-box">
          <span>Wishlist Saved</span>
          <strong>${wishlistCount} piece${wishlistCount === 1 ? "" : "s"}</strong>
        </div>
        <div class="account-meta-box">
          <span>Catalog Items</span>
          <strong>${totalProducts} active</strong>
        </div>
      </div>

      <div class="account-actions-stack">
        <button type="button" class="btn btn-outline btn-full" id="accountOpenWishlistBtn">View Saved Wishlist (${wishlistCount})</button>
        <button type="button" class="btn btn-secondary btn-full" id="accountOpenStudioBtn">+ Add New Product</button>
        <button type="button" class="btn btn-danger btn-full" id="accountLogoutBtn">Log Out</button>
      </div>
    `;

    document.getElementById("accountOpenWishlistBtn").addEventListener("click", openWishlistDrawer);
    document.getElementById("accountOpenStudioBtn").addEventListener("click", () => openProductFormModal());
    document.getElementById("accountLogoutBtn").addEventListener("click", handleLogout);

    openOverlay(els.accountModal);
  }

  // Filter Rendering
  function renderFiltersSidebar() {
    const allProducts = Store.getProducts();
    const categories = ["All", "Outerwear", "Tailoring", "Knitwear", "Trousers", "Tops", "Footwear", "Accessories"];
    const extraCats = Array.from(new Set(allProducts.map((p) => p.category))).filter((c) => !categories.includes(c));
    const finalCategories = [...categories, ...extraCats];

    els.categoryFilterList.innerHTML = finalCategories
      .map((cat) => {
        const count = cat === "All" ? allProducts.length : allProducts.filter((p) => p.category === cat).length;
        const active = state.filters.category === cat ? "is-active" : "";
        return `
          <button type="button" class="filter-option-btn ${active}" data-filter-category="${escapeHtml(cat)}">
            <span>${escapeHtml(cat)}</span>
            <span class="filter-option-count">${count}</span>
          </button>
        `;
      })
      .join("");

    // Sync top nav highlight
    els.navLinks.forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.navCategory === state.filters.category);
    });

    const lines = ["All", "Women", "Men", "Unisex"];
    els.lineFilterList.innerHTML = lines
      .map((line) => {
        const active = state.filters.line === line ? "is-active" : "";
        return `<button type="button" class="pill-btn ${active}" data-filter-line="${escapeHtml(line)}">${escapeHtml(line)}</button>`;
      })
      .join("");

    const sizes = ["All", "XS", "S", "M", "L", "XL", "OS"];
    els.sizeFilterList.innerHTML = sizes
      .map((size) => {
        const active = state.filters.size === size ? "is-active" : "";
        return `<button type="button" class="pill-btn ${active}" data-filter-size="${escapeHtml(size)}">${escapeHtml(size)}</button>`;
      })
      .join("");

    const colors = ["All", ...Array.from(new Set(allProducts.map((p) => p.color).filter(Boolean)))];
    els.colorFilterList.innerHTML = colors
      .map((color) => {
        const active = state.filters.color.toLowerCase() === color.toLowerCase() ? "is-active" : "";
        return `<button type="button" class="pill-btn ${active}" data-filter-color="${escapeHtml(color)}">${escapeHtml(color)}</button>`;
      })
      .join("");

    // Adjust price slider ceiling dynamically if catalog contains higher-priced items
    const highestCatalogPrice = Math.max(1200, ...allProducts.map((p) => Number(p.price) || 0));
    els.priceRangeInput.max = String(highestCatalogPrice);
    if (state.filters.maxPrice > highestCatalogPrice) {
      state.filters.maxPrice = highestCatalogPrice;
    }
    els.priceRangeInput.value = String(state.filters.maxPrice);
    els.priceReadout.textContent = `Up to ${formatCurrency(state.filters.maxPrice)}`;
  }

  function renderActiveChips() {
    const chips = [];
    const f = state.filters;
    const maxSlider = Number(els.priceRangeInput.max) || 1200;

    if (f.search.trim()) chips.push({ key: "search", label: `Search: "${f.search.trim()}"` });
    if (f.category !== "All") chips.push({ key: "category", label: `Category: ${f.category}` });
    if (f.line !== "All") chips.push({ key: "line", label: `Department: ${f.line}` });
    if (f.size !== "All") chips.push({ key: "size", label: `Size: ${f.size}` });
    if (f.color !== "All") chips.push({ key: "color", label: `Color: ${f.color}` });
    if (f.maxPrice < maxSlider) chips.push({ key: "maxPrice", label: `Max: ${formatCurrency(f.maxPrice)}` });
    if (f.inStockOnly) chips.push({ key: "inStockOnly", label: "In Stock Only" });
    if (f.onSaleOnly) chips.push({ key: "onSaleOnly", label: "On Sale" });
    if (f.savedOnly) chips.push({ key: "savedOnly", label: "Wishlist Only" });

    if (chips.length === 0) {
      els.activeFiltersBar.classList.add("hidden");
      els.activeFiltersList.innerHTML = "";
      return;
    }

    els.activeFiltersBar.classList.remove("hidden");
    els.activeFiltersList.innerHTML = chips
      .map(
        (c) => `
        <span class="active-chip">
          <span>${escapeHtml(c.label)}</span>
          <button type="button" data-remove-chip="${escapeHtml(c.key)}" aria-label="Remove ${escapeHtml(c.label)}">&times;</button>
        </span>
      `
      )
      .join("");
  }

  function renderCatalogGrid() {
    const allProducts = Store.getProducts();
    const wishlistIds = Store.getWishlistIds();
    const wishlistSet = new Set(wishlistIds);
    const visibleProducts = Store.filterAndSortProducts(allProducts, state.filters, wishlistIds);

    els.metricTotalProducts.textContent = String(allProducts.length);
    els.metricWishlistCount.textContent = String(wishlistIds.length);
    els.wishlistCountBadge.textContent = String(wishlistIds.length);
    els.resultsSummary.textContent = `Showing ${visibleProducts.length} of ${allProducts.length} piece${allProducts.length === 1 ? "" : "s"}`;

    // Quick toggles UI sync
    els.toggleInStockBtn.classList.toggle("is-active", state.filters.inStockOnly);
    els.toggleInStockBtn.setAttribute("aria-pressed", String(state.filters.inStockOnly));
    els.toggleOnSaleBtn.classList.toggle("is-active", state.filters.onSaleOnly);
    els.toggleOnSaleBtn.setAttribute("aria-pressed", String(state.filters.onSaleOnly));
    els.toggleSavedOnlyBtn.classList.toggle("is-active", state.filters.savedOnly);
    els.toggleSavedOnlyBtn.setAttribute("aria-pressed", String(state.filters.savedOnly));
    els.toggleStudioModeBtn.classList.toggle("is-active", state.studioEditMode);
    els.toggleStudioModeBtn.setAttribute("aria-pressed", String(state.studioEditMode));

    els.clearSearchBtn.classList.toggle("hidden", !state.filters.search);
    els.searchKbd.classList.toggle("hidden", Boolean(state.filters.search));

    if (visibleProducts.length === 0) {
      els.productGrid.innerHTML = "";
      els.catalogEmptyState.classList.remove("hidden");
      return;
    }

    els.catalogEmptyState.classList.add("hidden");
    els.productGrid.innerHTML = visibleProducts
      .map((product) => {
        const isSaved = wishlistSet.has(product.id);
        const isOut = product.stock <= 0;
        const hasSale = product.originalPrice && product.originalPrice > product.price;
        const badgeText = isOut ? "OUT OF STOCK" : product.badge || (hasSale ? "SALE" : "");
        const badgeClass = isOut
          ? "badge-out"
          : badgeText === "SALE"
          ? "badge-sale"
          : badgeText === "LIMITED"
          ? "badge-limited"
          : "";

        return `
          <article class="product-card" data-product-id="${escapeHtml(product.id)}">
            <div class="product-media" data-action="open-detail">
              <img
                src="${escapeHtml(product.image)}"
                alt="${escapeHtml(product.name)}"
                loading="lazy"
                onerror="this.src='assets/coat-trench.jpg'"
              />
              <div class="product-badges">
                ${badgeText ? `<span class="badge ${badgeClass}">${escapeHtml(badgeText)}</span>` : ""}
              </div>
              <button
                type="button"
                class="wishlist-card-btn ${isSaved ? "is-saved" : ""}"
                data-action="toggle-wishlist"
                aria-label="${isSaved ? "Remove from wishlist" : "Add to wishlist"}"
                aria-pressed="${isSaved}"
              >
                <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                  <path d="M12 20.5s-7.5-4.6-9.4-9.3C1.2 7.8 3.2 4.5 6.8 4.5c2 0 3.7 1 5.2 2.8 1.5-1.8 3.2-2.8 5.2-2.8 3.6 0 5.6 3.3 4.2 6.7-1.9 4.7-9.4 9.3-9.4 9.3Z" />
                </svg>
              </button>
              <button type="button" class="card-quick-view" data-action="open-detail">Quick View</button>
            </div>

            <div class="product-body">
              <div class="product-meta-row">
                <span>${escapeHtml(product.category)}</span>
                <span>${escapeHtml(product.line)}</span>
              </div>
              <h3 class="product-title" data-action="open-detail">${escapeHtml(product.name)}</h3>
              <div class="product-color-material">${escapeHtml(product.color)} · ${escapeHtml(product.material)}</div>

              <div class="product-bottom-row">
                <div class="price-group">
                  <span class="price-current">${formatCurrency(product.price)}</span>
                  ${hasSale ? `<span class="price-original">${formatCurrency(product.originalPrice)}</span>` : ""}
                </div>
                <span class="sizes-preview">${escapeHtml((product.sizes || []).join(" · "))}</span>
              </div>

              ${
                state.studioEditMode
                  ? `
                <div class="card-crud-bar">
                  <button type="button" class="card-crud-btn" data-action="edit-product">Edit</button>
                  <button type="button" class="card-crud-btn is-delete" data-action="delete-product">Delete</button>
                </div>
              `
                  : ""
              }
            </div>
          </article>
        `;
      })
      .join("");
  }

  // Wishlist Drawer
  function renderWishlistDrawer() {
    const user = Store.getCurrentUser();
    const ids = Store.getWishlistIds();
    const items = ids.map((id) => Store.getProductById(id)).filter(Boolean);

    els.wishlistOwnerLabel.textContent = user
      ? `Synced to ${user.name}'s account`
      : "Guest wishlist — sign up to sync across sessions";

    const total = items.reduce((sum, item) => sum + Number(item.price || 0), 0);
    els.wishlistTotalValue.textContent = formatCurrency(total);
    els.clearWishlistBtn.disabled = items.length === 0;

    if (items.length === 0) {
      els.wishlistItemsContainer.innerHTML = `
        <div class="wishlist-empty">
          <p>Your wishlist is currently empty.</p>
          <p>Tap the heart icon on any piece to curate your wardrobe.</p>
        </div>
      `;
      return;
    }

    els.wishlistItemsContainer.innerHTML = items
      .map(
        (item) => `
        <div class="wishlist-item" data-wishlist-id="${escapeHtml(item.id)}">
          <img
            src="${escapeHtml(item.image)}"
            alt="${escapeHtml(item.name)}"
            class="wishlist-item-thumb"
            data-wishlist-view="${escapeHtml(item.id)}"
            onerror="this.src='assets/coat-trench.jpg'"
          />
          <div class="wishlist-item-info">
            <h4 data-wishlist-view="${escapeHtml(item.id)}">${escapeHtml(item.name)}</h4>
            <div class="wishlist-item-meta">${escapeHtml(item.color)} · ${escapeHtml(item.category)} · ${
          item.stock > 0 ? `${item.stock} in stock` : "Out of stock"
        }</div>
            <div class="price-current">${formatCurrency(item.price)}</div>
            <div class="wishlist-item-actions">
              <button type="button" class="text-link-btn" data-wishlist-view="${escapeHtml(item.id)}">View Piece</button>
              <button type="button" class="text-link-btn" data-wishlist-remove="${escapeHtml(item.id)}">Remove</button>
            </div>
          </div>
        </div>
      `
      )
      .join("");
  }

  function openWishlistDrawer() {
    renderWishlistDrawer();
    openOverlay(els.wishlistDrawer);
  }

  function handleToggleWishlist(productId) {
    const product = Store.getProductById(productId);
    if (!product) return;

    const result = Store.toggleWishlist(productId);
    renderCatalogGrid();
    if (!els.wishlistDrawer.classList.contains("hidden")) {
      renderWishlistDrawer();
    }
    if (state.detailProductId === productId && !els.productDetailModal.classList.contains("hidden")) {
      openProductDetailModal(productId);
    }

    showToast(
      result.added ? `Saved "${product.name}" to wishlist.` : `Removed "${product.name}" from wishlist.`,
      result.added ? "success" : "default"
    );
  }

  // Product Detail Modal
  function openProductDetailModal(productId) {
    const product = Store.getProductById(productId);
    if (!product) return;

    state.detailProductId = productId;
    const sizes = product.sizes || ["M"];
    if (!sizes.includes(state.detailSelectedSize)) {
      state.detailSelectedSize = sizes[0];
    }

    const isSaved = Store.isWishlisted(productId);
    const hasSale = product.originalPrice && product.originalPrice > product.price;

    els.productDetailContent.innerHTML = `
      <div class="detail-media">
        <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" onerror="this.src='assets/coat-trench.jpg'" />
      </div>
      <div class="detail-info">
        <div class="detail-kicker">${escapeHtml(product.category)} · ${escapeHtml(product.line)} · ${escapeHtml(product.sku)}</div>
        <h2 id="detailTitle">${escapeHtml(product.name)}</h2>
        <div class="detail-price-row">
          <span>${formatCurrency(product.price)}</span>
          ${hasSale ? `<span class="price-original">${formatCurrency(product.originalPrice)}</span>` : ""}
        </div>
        <p class="detail-description">${escapeHtml(product.description)}</p>

        <div class="detail-specs">
          <div><span>Colorway</span><strong>${escapeHtml(product.color)}</strong></div>
          <div><span>Material</span><strong>${escapeHtml(product.material)}</strong></div>
          <div><span>Availability</span><strong>${product.stock > 0 ? `${product.stock} pieces ready` : "Out of Stock"}</strong></div>
          <div><span>Status</span><strong>${escapeHtml(product.badge || "Core Archive")}</strong></div>
        </div>

        <div>
          <div class="filter-group-title">Select Size</div>
          <div class="detail-size-row">
            ${sizes
              .map(
                (sz) =>
                  `<button type="button" class="detail-size-btn ${state.detailSelectedSize === sz ? "is-selected" : ""}" data-detail-size="${escapeHtml(sz)}">${escapeHtml(sz)}</button>`
              )
              .join("")}
          </div>
        </div>

        <div class="detail-actions">
          <button type="button" class="btn btn-primary btn-full" id="detailWishlistToggleBtn">
            ${isSaved ? "Saved in Wishlist ♥" : "Add to Wishlist ♡"}
          </button>
          <div class="detail-crud-row">
            <button type="button" class="btn btn-outline" id="detailEditProductBtn">Edit Piece</button>
            <button type="button" class="btn btn-outline" id="detailDeleteProductBtn" style="color: var(--danger)">Delete Piece</button>
          </div>
        </div>
      </div>
    `;

    els.productDetailContent.querySelectorAll("[data-detail-size]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.detailSelectedSize = btn.dataset.detailSize;
        openProductDetailModal(productId);
      });
    });

    document.getElementById("detailWishlistToggleBtn").addEventListener("click", () => handleToggleWishlist(productId));
    document.getElementById("detailEditProductBtn").addEventListener("click", () => openProductFormModal(productId));
    document.getElementById("detailDeleteProductBtn").addEventListener("click", () => promptDeleteProduct(productId));

    openOverlay(els.productDetailModal);
  }

  // Product CRUD Studio Form (Create + Update)
  function openProductFormModal(productId = null) {
    els.crudFormError.classList.add("hidden");
    state.uploadedImageDataUrl = null;
    els.crudImageFile.value = "";

    const isEditing = Boolean(productId);
    const product = isEditing ? Store.getProductById(productId) : null;

    els.productFormTitle.textContent = isEditing ? "Edit Product" : "Add New Product";
    els.saveProductBtn.textContent = isEditing ? "Save Changes" : "Create Product";
    els.crudProductId.value = product ? product.id : "";

    if (product) {
      els.crudName.value = product.name;
      els.crudCategory.value = product.category;
      els.crudLine.value = product.line;
      els.crudPrice.value = product.price;
      els.crudOriginalPrice.value = product.originalPrice || "";
      els.crudStock.value = product.stock;
      els.crudColor.value = product.color;
      els.crudMaterial.value = product.material || "";
      els.crudBadge.value = product.badge || "";
      els.crudDescription.value = product.description;

      const sizeSet = new Set(product.sizes || []);
      els.crudSizesGroup.querySelectorAll("input[type='checkbox']").forEach((cb) => {
        cb.checked = sizeSet.has(cb.value);
      });

      const isPreset = Data.PRESET_IMAGES.some((p) => p.value === product.image);
      els.crudImagePreset.value = isPreset ? product.image : "custom";
      els.crudImageUrl.value = isPreset ? "" : product.image;
      els.crudPreviewImg.src = product.image;
    } else {
      els.productCrudForm.reset();
      els.crudStock.value = "12";
      els.crudSizesGroup.querySelectorAll("input[type='checkbox']").forEach((cb) => {
        cb.checked = ["S", "M", "L"].includes(cb.value);
      });
      els.crudImagePreset.value = "assets/coat-trench.jpg";
      els.crudImageUrl.value = "";
      els.crudPreviewImg.src = "assets/coat-trench.jpg";
    }

    openOverlay(els.productFormModal);
    els.crudName.focus();
  }

  function resolveFormImage() {
    if (state.uploadedImageDataUrl) {
      return state.uploadedImageDataUrl;
    }
    const customUrl = els.crudImageUrl.value.trim();
    if (customUrl) {
      return customUrl;
    }
    if (els.crudImagePreset.value && els.crudImagePreset.value !== "custom") {
      return els.crudImagePreset.value;
    }
    return "assets/coat-trench.jpg";
  }

  function handleCrudFormSubmit(e) {
    e.preventDefault();
    els.crudFormError.classList.add("hidden");

    const name = els.crudName.value.trim();
    const price = Number(els.crudPrice.value);
    const originalPriceVal = els.crudOriginalPrice.value.trim();
    const originalPrice = originalPriceVal ? Number(originalPriceVal) : null;
    const stock = Number(els.crudStock.value);
    const color = els.crudColor.value.trim();
    const description = els.crudDescription.value.trim();
    const sizes = Array.from(els.crudSizesGroup.querySelectorAll("input[type='checkbox']:checked")).map((cb) => cb.value);

    if (name.length < 2) {
      els.crudFormError.textContent = "Please provide a product title.";
      els.crudFormError.classList.remove("hidden");
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      els.crudFormError.textContent = "Price must be greater than $0.";
      els.crudFormError.classList.remove("hidden");
      return;
    }
    if (originalPrice !== null && originalPrice <= price) {
      els.crudFormError.textContent = "Compare-at price should be higher than the sale price (or left blank).";
      els.crudFormError.classList.remove("hidden");
      return;
    }
    if (!color) {
      els.crudFormError.textContent = "Please specify a colorway.";
      els.crudFormError.classList.remove("hidden");
      return;
    }
    if (sizes.length === 0) {
      els.crudFormError.textContent = "Select at least one available size.";
      els.crudFormError.classList.remove("hidden");
      return;
    }
    if (description.length < 8) {
      els.crudFormError.textContent = "Please write a short editorial description (at least 8 characters).";
      els.crudFormError.classList.remove("hidden");
      return;
    }

    const payload = {
      name,
      category: els.crudCategory.value,
      line: els.crudLine.value,
      price,
      originalPrice,
      stock: Number.isFinite(stock) ? stock : 0,
      color,
      material: els.crudMaterial.value.trim() || "Atelier Textile",
      badge: els.crudBadge.value,
      sizes,
      image: resolveFormImage(),
      description
    };

    const editingId = els.crudProductId.value;
    if (editingId) {
      const updated = Store.updateProduct(editingId, payload);
      closeAllOverlays();
      renderAll();
      if (updated) {
        showToast(`Updated "${updated.name}".`, "success");
      }
    } else {
      const created = Store.createProduct(payload);
      // Ensure maxPrice slider covers newly created product
      if (created.price > state.filters.maxPrice) {
        state.filters.maxPrice = Math.max(created.price, Number(els.priceRangeInput.max) || 1200);
      }
      closeAllOverlays();
      renderAll();
      showToast(`Created "${created.name}" in catalog.`, "success");
    }
  }

  // Confirm Dialog (Delete Product or Reset Catalog)
  function openConfirmDialog({ title, message, confirmLabel, onConfirm }) {
    els.confirmTitle.textContent = title;
    els.confirmMessage.textContent = message;
    els.acceptConfirmBtn.textContent = confirmLabel;
    state.confirmCallback = onConfirm;
    openOverlay(els.confirmModal);
  }

  function promptDeleteProduct(productId) {
    const product = Store.getProductById(productId);
    if (!product) return;

    openConfirmDialog({
      title: "Delete Product",
      message: `Remove "${product.name}" (${product.sku}) permanently from the catalog and any saved wishlists?`,
      confirmLabel: "Delete Product",
      onConfirm: () => {
        const deleted = Store.deleteProduct(productId);
        closeAllOverlays();
        renderAll();
        if (deleted) {
          showToast(`Deleted "${deleted.name}".`, "danger");
        }
      }
    });
  }

  function resetAllFilters() {
    const maxSlider = Math.max(1200, ...Store.getProducts().map((p) => Number(p.price) || 0));
    state.filters = { ...DEFAULT_FILTERS, maxPrice: maxSlider };
    els.searchInput.value = "";
    els.sortSelect.value = "featured";
    renderAll();
  }

  function renderAll() {
    renderAuthHeader();
    renderFiltersSidebar();
    renderActiveChips();
    renderCatalogGrid();
    if (!els.wishlistDrawer.classList.contains("hidden")) {
      renderWishlistDrawer();
    }
  }

  function bindEvents() {
    // Search
    els.searchInput.addEventListener("input", (e) => {
      state.filters.search = e.target.value;
      renderActiveChips();
      renderCatalogGrid();
    });

    els.clearSearchBtn.addEventListener("click", () => {
      state.filters.search = "";
      els.searchInput.value = "";
      renderActiveChips();
      renderCatalogGrid();
      els.searchInput.focus();
    });

    // Top Nav Category Shortcuts
    els.navLinks.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.filters.category = btn.dataset.navCategory;
        renderFiltersSidebar();
        renderActiveChips();
        renderCatalogGrid();
        document.getElementById("catalogSection").scrollIntoView({ behavior: "smooth" });
      });
    });

    // Sidebar Filters (delegated)
    els.categoryFilterList.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-filter-category]");
      if (!btn) return;
      state.filters.category = btn.dataset.filterCategory;
      renderFiltersSidebar();
      renderActiveChips();
      renderCatalogGrid();
    });

    els.lineFilterList.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-filter-line]");
      if (!btn) return;
      state.filters.line = btn.dataset.filterLine;
      renderFiltersSidebar();
      renderActiveChips();
      renderCatalogGrid();
    });

    els.sizeFilterList.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-filter-size]");
      if (!btn) return;
      state.filters.size = btn.dataset.filterSize;
      renderFiltersSidebar();
      renderActiveChips();
      renderCatalogGrid();
    });

    els.colorFilterList.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-filter-color]");
      if (!btn) return;
      state.filters.color = btn.dataset.filterColor;
      renderFiltersSidebar();
      renderActiveChips();
      renderCatalogGrid();
    });

    els.priceRangeInput.addEventListener("input", (e) => {
      state.filters.maxPrice = Number(e.target.value);
      els.priceReadout.textContent = `Up to ${formatCurrency(state.filters.maxPrice)}`;
      renderActiveChips();
      renderCatalogGrid();
    });

    // Quick Toggles & Sort
    els.toggleInStockBtn.addEventListener("click", () => {
      state.filters.inStockOnly = !state.filters.inStockOnly;
      renderActiveChips();
      renderCatalogGrid();
    });

    els.toggleOnSaleBtn.addEventListener("click", () => {
      state.filters.onSaleOnly = !state.filters.onSaleOnly;
      renderActiveChips();
      renderCatalogGrid();
    });

    els.toggleSavedOnlyBtn.addEventListener("click", () => {
      state.filters.savedOnly = !state.filters.savedOnly;
      renderActiveChips();
      renderCatalogGrid();
    });

    els.toggleStudioModeBtn.addEventListener("click", () => {
      state.studioEditMode = !state.studioEditMode;
      renderCatalogGrid();
      showToast(state.studioEditMode ? "Edit Mode enabled on product cards." : "Edit Mode hidden.");
    });

    els.sortSelect.addEventListener("change", (e) => {
      state.filters.sort = e.target.value;
      renderCatalogGrid();
    });

    // Active Filter Chip Removal
    els.activeFiltersList.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-remove-chip]");
      if (!btn) return;
      const key = btn.dataset.removeChip;
      if (key === "search") {
        state.filters.search = "";
        els.searchInput.value = "";
      } else if (key === "maxPrice") {
        state.filters.maxPrice = Number(els.priceRangeInput.max) || 1200;
      } else if (typeof state.filters[key] === "boolean") {
        state.filters[key] = false;
      } else {
        state.filters[key] = "All";
      }
      renderFiltersSidebar();
      renderActiveChips();
      renderCatalogGrid();
    });

    [els.clearAllFiltersBtn, els.resetSidebarFiltersBtn, els.emptyResetBtn].forEach((btn) => {
      btn.addEventListener("click", resetAllFilters);
    });

    els.resetDefaultCatalogBtn.addEventListener("click", () => {
      openConfirmDialog({
        title: "Restore Default Catalog",
        message: "Reset the store catalog back to the original 10 FACTION pieces? Any custom added or edited products will be replaced.",
        confirmLabel: "Restore Defaults",
        onConfirm: () => {
          Store.resetCatalog();
          resetAllFilters();
          closeAllOverlays();
          showToast("Default catalog restored.", "success");
        }
      });
    });

    // Product Grid Actions (Delegated)
    els.productGrid.addEventListener("click", (e) => {
      const card = e.target.closest(".product-card");
      if (!card) return;
      const productId = card.dataset.productId;
      const actionEl = e.target.closest("[data-action]");
      if (!actionEl) return;

      const action = actionEl.dataset.action;
      if (action === "toggle-wishlist") {
        e.stopPropagation();
        handleToggleWishlist(productId);
      } else if (action === "open-detail") {
        openProductDetailModal(productId);
      } else if (action === "edit-product") {
        openProductFormModal(productId);
      } else if (action === "delete-product") {
        promptDeleteProduct(productId);
      }
    });

    // Mobile Filter Drawer
    els.mobileFilterToggle.addEventListener("click", () => {
      els.filterSidebar.classList.add("is-open");
      els.modalBackdrop.classList.remove("hidden");
    });
    els.closeFilterSidebarBtn.addEventListener("click", closeAllOverlays);

    // Wishlist Drawer
    els.openWishlistBtn.addEventListener("click", openWishlistDrawer);
    els.footerWishlistBtn.addEventListener("click", openWishlistDrawer);
    els.closeWishlistBtn.addEventListener("click", closeAllOverlays);
    els.wishlistContinueBtn.addEventListener("click", closeAllOverlays);

    els.clearWishlistBtn.addEventListener("click", () => {
      Store.clearWishlist();
      renderWishlistDrawer();
      renderCatalogGrid();
      showToast("Wishlist cleared.");
    });

    els.wishlistItemsContainer.addEventListener("click", (e) => {
      const removeBtn = e.target.closest("[data-wishlist-remove]");
      if (removeBtn) {
        handleToggleWishlist(removeBtn.dataset.wishlistRemove);
        return;
      }
      const viewTrigger = e.target.closest("[data-wishlist-view]");
      if (viewTrigger) {
        openProductDetailModal(viewTrigger.dataset.wishlistView);
      }
    });

    // Product Studio Modal Triggers & Media Preview
    [els.openCreateProductBtn, els.heroStudioBtn, els.emptyCreateBtn, els.footerAddProductBtn].forEach((btn) => {
      btn.addEventListener("click", () => openProductFormModal());
    });
    els.closeProductFormBtn.addEventListener("click", closeAllOverlays);
    els.cancelProductFormBtn.addEventListener("click", closeAllOverlays);
    els.productCrudForm.addEventListener("submit", handleCrudFormSubmit);

    els.crudImagePreset.addEventListener("change", () => {
      if (els.crudImagePreset.value !== "custom") {
        state.uploadedImageDataUrl = null;
        els.crudImageUrl.value = "";
        els.crudPreviewImg.src = els.crudImagePreset.value;
      }
    });

    els.crudImageUrl.addEventListener("input", () => {
      const url = els.crudImageUrl.value.trim();
      if (url) {
        state.uploadedImageDataUrl = null;
        els.crudImagePreset.value = "custom";
        els.crudPreviewImg.src = url;
      }
    });

    els.crudImageFile.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        state.uploadedImageDataUrl = reader.result;
        els.crudImagePreset.value = "custom";
        els.crudImageUrl.value = "";
        els.crudPreviewImg.src = reader.result;
      };
      reader.readAsDataURL(file);
    });

    // Auth Modal & Account Modal
    els.tabSignupBtn.addEventListener("click", () => switchAuthTab("signup"));
    els.tabLoginBtn.addEventListener("click", () => switchAuthTab("login"));
    els.closeAuthModalBtn.addEventListener("click", closeAllOverlays);
    els.signupForm.addEventListener("submit", handleSignupSubmit);
    els.loginForm.addEventListener("submit", handleLoginSubmit);

    els.fillDemoAccountBtn.addEventListener("click", () => {
      els.loginEmail.value = Data.DEMO_USER.email;
      els.loginPassword.value = Data.DEMO_USER.password;
      els.loginError.classList.add("hidden");
    });

    els.closeAccountModalBtn.addEventListener("click", closeAllOverlays);
    els.footerAuthBtn.addEventListener("click", () => {
      if (Store.getCurrentUser()) {
        openAccountModal();
      } else {
        openAuthModal("login");
      }
    });

    // Detail & Confirm Modals
    els.closeDetailModalBtn.addEventListener("click", closeAllOverlays);
    els.closeConfirmBtn.addEventListener("click", closeAllOverlays);
    els.cancelConfirmBtn.addEventListener("click", closeAllOverlays);
    els.acceptConfirmBtn.addEventListener("click", () => {
      if (typeof state.confirmCallback === "function") {
        const cb = state.confirmCallback;
        state.confirmCallback = null;
        cb();
      }
    });

    // Backdrop & Keyboard Shortcuts
    els.modalBackdrop.addEventListener("click", closeAllOverlays);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeAllOverlays();
      } else if (
        e.key === "/" &&
        document.activeElement &&
        !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)
      ) {
        e.preventDefault();
        els.searchInput.focus();
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    cacheElements();
    bindEvents();
    renderAll();
  });
})(window);
