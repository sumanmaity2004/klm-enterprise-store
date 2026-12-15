(function () {
  const C = window.KLM_CONFIG, P = window.KLM_PRODUCTS, CATS = window.KLM_CATEGORIES, FAQS = window.KLM_FAQ || [];
  const $ = s => document.querySelector(s);
  const money = n => C.CURRENCY + n.toLocaleString("en-IN");
  const catOf = id => CATS.find(c => c.id === id);
  const prodOf = id => P.find(p => p.id === id);
  const minPrice = p => Math.min(...p.packs.map(k => k.p));
  const img = (p, s) => `images/${p.id}${s || ""}.jpg`;
  const esc = s => String(s).replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  const norm = s => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const matchProduct = (p, q) => !q || norm(p.name + " " + p.tagline + " " + p.desc + " " + p.tags + " " + catOf(p.cat).name).includes(q);
  const stars = r => `<span class="stars">${"★".repeat(Math.round(r))}${"☆".repeat(5 - Math.round(r))}</span>`;
  const fillFaq = s => String(s).replace("{{PHONE}}", C.PHONE).replace("{{EMAIL}}", C.EMAIL).replace("{{ADDRESS}}", C.ADDRESS);

  const phoneDigits = String(C.PHONE).replace(/\D/g, "");
  const telHref = phoneDigits ? `tel:${C.PHONE.replace(/\s+/g, "")}` : "contact.html";
  const waHref = phoneDigits ? `https://wa.me/${phoneDigits}` : "contact.html";

  /* ---------- inject shared overlays, mobile nav drawer, mobile bar & chatbot synchronously ---------- */
  function mountSharedShell() {
    if ($("#modalOverlay")) return;
    const page = (location.pathname.split("/").pop() || "index.html").toLowerCase();
    const navItems = [
      ["index.html", "Home"],
      ["shop.html", "Shop"],
      ["story.html", "Our Story"],
      ["gallery.html", "Gallery"],
      ["contact.html", "Contact"]
    ].map(([href, label]) => `<a href="${href}" class="${page === href || (!page && href === "index.html") ? "active" : ""}">${label}</a>`).join("");
    document.body.insertAdjacentHTML("beforeend", `
      <nav class="mobile-nav-drawer" id="mobileNavDrawer" hidden aria-label="Mobile navigation">
        ${navItems}
      </nav>
      <nav class="mobile-bar" aria-label="Quick mobile actions">
        <a id="mobCall" href="${esc(telHref)}">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
          <span>Call</span>
        </a>
        <a id="mobWa" href="${esc(waHref)}" target="_blank" rel="noopener noreferrer">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
          <span>WhatsApp</span>
        </a>
        <button type="button" id="mobCart">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M6 7h12l1 13H5z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg>
          <span>Cart (<em id="mobCartCount">0</em>)</span>
        </button>
      </nav>

      <div class="overlay" id="modalOverlay" hidden>
        <div class="modal" role="dialog" aria-modal="true" aria-labelledby="mTitle">
          <button class="x" id="modalClose" aria-label="Close">×</button>
          <div class="m-gallery">
            <div class="m-main"><img id="mImg" alt=""></div>
            <div class="m-thumbs" id="mThumbs"></div>
          </div>
          <div class="m-info">
            <span class="m-cat" id="mCat"></span>
            <h3 id="mTitle"></h3>
            <div class="rating" id="mRating"></div>
            <p class="m-tag" id="mTag"></p>
            <p id="mDesc"></p>
            <div class="m-label">Select pack</div>
            <div class="packs" id="mPacks"></div>
            <div class="m-buy">
              <div class="price" id="mPrice"></div>
              <div class="qty"><button id="mMinus" aria-label="Decrease">−</button><span id="mQty">1</span><button id="mPlus" aria-label="Increase">+</button></div>
              <button class="btn btn--primary" id="mAdd">Add to cart</button>
            </div>
            <details open><summary>Highlights</summary><ul id="mHigh"></ul></details>
            <details><summary>How to use</summary><p id="mUse"></p></details>
            <details><summary>Storage</summary><p id="mStore"></p></details>
          </div>
        </div>
      </div>

      <div class="overlay overlay-side" id="cartOverlay" hidden>
        <aside class="drawer" role="dialog" aria-modal="true" aria-label="Shopping cart">
          <div class="drawer-head"><h3>Your cart</h3><button class="x x-static" id="cartClose" aria-label="Close">×</button></div>
          <div class="drawer-body" id="cartBody"></div>
          <div class="drawer-foot" id="cartFoot"></div>
        </aside>
      </div>

      <div class="checkout-screen" id="coOverlay" hidden role="dialog" aria-modal="true" aria-label="Checkout">
        <header class="co-bar">
          <div class="wrap co-bar-in">
            <div class="logo">
              <img class="logo-img" src="images/klm-mark.png?v=2" alt="KLM Enterprise" width="36" height="36">
              <span class="logo-text"><b>KLM Enterprise</b></span>
            </div>
            <button type="button" class="btn btn--ghost btn--sm" id="coClose">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M19 12H5M11 18l-6-6 6-6"/></svg>
              <span>Back</span>
            </button>
          </div>
        </header>
        <div class="wrap co-wrap" id="coContent"></div>
      </div>

      <div class="toast" id="toast" role="status" aria-live="polite"></div>

      <button class="chat-fab" id="chatFab" aria-label="Open KLM AI assistant" title="Ask KLM AI">
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>
      </button>
      <section class="chat" id="chat" hidden aria-label="KLM AI assistant">
        <header class="chat-head">
          <div class="avatar"><img src="images/klm-mark.png?v=2" alt="KLM Assistant"></div>
          <div class="chat-title"><b>KLM Assistant</b><small id="chatStatus">Ask me about products &amp; orders</small></div>
          <button id="chatClear" title="New chat" aria-label="New chat">⟲</button>
          <button id="chatClose" aria-label="Close chat">×</button>
        </header>
        <div class="chat-body" id="chatBody"></div>
        <div class="chat-suggest" id="chatSuggest"></div>
        <form class="chat-form" id="chatForm">
          <input id="chatInput" type="text" placeholder="Ask e.g. “best gift under ₹300?”" autocomplete="off">
          <button type="submit" aria-label="Send">➤</button>
        </form>
      </section>
    `);
  }
  mountSharedShell();

  function mountFooter() {
    const f = $("#siteFooter");
    if (!f) return;
    const isContact = (location.pathname.split("/").pop() || "").toLowerCase() === "contact.html";
    const actionHref = isContact ? "shop.html" : "contact.html";
    const actionLabel = isContact ? "Shop All" : "Contact Us";
    f.innerHTML = `
      <div class="wrap">
        <div class="b16-panel">
          <div class="b16-head">
            <img class="b16-logo" src="images/klm-mark.png?v=2" alt="KLM Enterprise logo">
            <span class="b16-mark">KLM</span>
            <span class="b16-title">Delivery &amp; Hours</span>
          </div>

          <div class="b16-row">
            <div><b>Local Dispatch:</b> 1–2 working days after phone confirmation.</div>
            <div><b>Free Delivery:</b> Orders above ${esc(money(C.FREE_DELIVERY_ABOVE))} (${esc(money(C.DELIVERY_FEE))} flat below).</div>
          </div>

          <div class="b16-split">
            <div class="b16-addr">
              ${esc(C.ADDRESS)}
              <small>${esc(C.PHONE)} · ${esc(C.EMAIL)}</small>
            </div>
            <a href="${actionHref}" class="b16-btn">${actionLabel}</a>
          </div>

          <div class="b16-note">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
            <span>Order online for local delivery. We confirm every order by phone and settle by cash or UPI on arrival.</span>
          </div>
        </div>

        <div class="b16-bottom">
          <nav class="b16-links" aria-label="Footer navigation">
            <a href="index.html">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>
              <span>Home</span>
            </a>
            <a href="shop.html">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 7h12l1 13H5z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg>
              <span>Shop</span>
            </a>
            <a href="story.html">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
              <span>Our Story</span>
            </a>
            <a href="gallery.html">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>
              <span>Gallery</span>
            </a>
            <a href="${esc(waHref)}" target="_blank" rel="noopener noreferrer">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
              <span>WhatsApp</span>
            </a>
          </nav>

          <div class="b16-credit">
            <span>Powered by <a href="https://github.com/sumanmaity2004" target="_blank" rel="noopener noreferrer">Suman Maity ↗</a></span>
            <span>|</span>
            <span>Independent Retailer</span>
            <span>|</span>
            <span>© ${new Date().getFullYear()} KLM Enterprise</span>
          </div>
        </div>
      </div>`;
  }
  mountFooter();

  /* ---------- state (supports URL params for cross-page links) ---------- */
  const params = new URLSearchParams(location.search);
  const state = { cat: "all", q: "", sort: "featured", galCat: "all", cart: [] };
  if (params.get("cat") && catOf(params.get("cat"))) state.cat = params.get("cat");
  if (params.get("q")) state.q = norm(params.get("q").trim());
  if (params.get("tile") === "baby") { state.cat = "all"; state.q = "cerelac"; }
  try { state.cart = JSON.parse(localStorage.getItem("klm_cart") || "[]"); } catch (e) {}
  const saveCart = () => { try { localStorage.setItem("klm_cart", JSON.stringify(state.cart)); } catch (e) {} };
  if ($("#searchInput") && params.get("q")) $("#searchInput").value = params.get("q");
  if ($("#searchInput") && params.get("tile") === "baby") $("#searchInput").value = "Cerelac";

  /* ---------- static config & contact links ---------- */
  if ($("#freeAbove")) $("#freeAbove").textContent = money(C.FREE_DELIVERY_ABOVE);
  if ($("#deliveryFeeVal")) $("#deliveryFeeVal").textContent = money(C.DELIVERY_FEE);
  if ($("#footAddr")) $("#footAddr").textContent = C.ADDRESS;
  if ($("#footPhone")) $("#footPhone").textContent = C.PHONE;
  if ($("#footEmail")) $("#footEmail").textContent = C.EMAIL;
  if ($("#year")) $("#year").textContent = new Date().getFullYear();
  if ($("#contactAddr")) $("#contactAddr").textContent = C.ADDRESS;
  if ($("#contactDelivery")) $("#contactDelivery").textContent = `Free above ${money(C.FREE_DELIVERY_ABOVE)}; otherwise ${money(C.DELIVERY_FEE)} flat`;
  if ($("#contactPhoneLink")) { $("#contactPhoneLink").textContent = C.PHONE; $("#contactPhoneLink").href = telHref; }
  if ($("#contactEmailLink")) { $("#contactEmailLink").textContent = C.EMAIL; $("#contactEmailLink").href = `mailto:${C.EMAIL}`; }
  if ($("#contactCallBtn")) $("#contactCallBtn").href = telHref;
  if ($("#contactWaBtn")) $("#contactWaBtn").href = waHref;

  /* ---------- card template ---------- */
  function productCard(p) {
    return `
      <article class="card">
        <div class="card-img" data-open="${p.id}">
          <img src="${img(p)}" alt="${esc(p.name)}" loading="lazy">
          <img class="alt" src="${img(p, "A")}" alt="" loading="lazy">
          <span class="qv">Quick view</span>
        </div>
        <div class="card-body">
          <span class="card-cat">${esc(catOf(p.cat).name)}</span>
          <h3>${esc(p.name)}</h3>
          <div class="rating">${stars(p.rating)} <span>${p.rating}</span> <span>(${p.reviews.toLocaleString("en-IN")})</span></div>
          <p>${esc(p.tagline)}</p>
          <div class="card-foot">
            <div class="price"><small>from</small>${money(minPrice(p))}</div>
            <button type="button" class="add-btn" data-quick="${p.id}" aria-label="Add ${esc(p.name)} to cart">Add to cart</button>
          </div>
        </div>
      </article>`;
  }

  /* ---------- home best sellers ---------- */
  const BEST_IDS = [1001, 1007, 1013, 1018, 1003, 1017];
  if ($("#bestGrid")) {
    $("#bestGrid").innerHTML = BEST_IDS.map(prodOf).filter(Boolean).map(productCard).join("");
  }

  /* ---------- card-style reviews (real catalogue ratings & highlights) ---------- */
  if ($("#reviewsGrid")) {
    const topReviewed = [...P].sort((a, b) => b.reviews - a.reviews).slice(0, 6);
    $("#reviewsGrid").innerHTML = topReviewed.map(p => `
      <article class="rev-card" data-open="${p.id}" role="button" tabindex="0">
        <div class="rev-top">
          ${stars(p.rating)}
          <span class="rev-score">${p.rating} / 5</span>
        </div>
        <p class="rev-quote">“${esc(p.tagline)}.”</p>
        <p class="rev-highlight">${esc(p.highlights[0] || "")}</p>
        <div class="rev-foot">
          <img src="${img(p)}" alt="${esc(p.name)}" loading="lazy">
          <div>
            <b>${esc(p.name)}</b>
            <small>${esc(catOf(p.cat).name)} · ${p.reviews.toLocaleString("en-IN")} reviews</small>
          </div>
        </div>
      </article>`).join("");
  }

  /* ---------- value combos (real products & exact pack prices) ---------- */
  const COMBOS = [
    { id: "breakfast", title: "Morning Brew & Breakfast", items: [{ id: 1001, pack: 1 }, { id: 1017, pack: 0 }, { id: 1015, pack: 0 }] },
    { id: "snack", title: "Evening Snack Time", items: [{ id: 1013, pack: 1 }, { id: 1007, pack: 2 }, { id: 1004, pack: 0 }] },
    { id: "family", title: "Family Pantry Pack", items: [{ id: 1003, pack: 1 }, { id: 1018, pack: 1 }, { id: 1011, pack: 2 }] }
  ];
  if ($("#comboGrid")) {
    $("#comboGrid").innerHTML = COMBOS.map(c => {
      const resolved = c.items.map(it => { const p = prodOf(it.id); return { p, packIdx: it.pack, pack: p.packs[it.pack] }; });
      const total = resolved.reduce((s, r) => s + r.pack.p, 0);
      return `
        <article class="combo-card">
          <div class="combo-photos">${resolved.map(r => `<img src="${img(r.p)}" alt="${esc(r.p.name)}" loading="lazy">`).join("")}</div>
          <div class="combo-body">
            <div class="combo-top">
              <h3>${esc(c.title)}</h3>
              <div class="combo-price">${money(total)}</div>
            </div>
            <ul class="combo-list">${resolved.map(r => `<li>${esc(r.p.name)} · ${esc(r.pack.l)} (${money(r.pack.p)})</li>`).join("")}</ul>
            <button type="button" class="btn btn--primary" data-combo="${c.id}">Add bundle to cart</button>
          </div>
        </article>`;
    }).join("");
  }

  /* ---------- category tiles & chips (Shop page) ---------- */
  const CAT_TILES = [
    { id: "beverages", label: "Coffee & Drinks", filterType: "cat", value: "beverages", count: P.filter(p => p.cat === "beverages").length },
    { id: "food", label: "Noodles & Meals", filterType: "cat", value: "food", count: P.filter(p => p.cat === "food").length },
    { id: "chocolate", label: "Chocolate & Sweets", filterType: "cat", value: "chocolate", count: P.filter(p => p.cat === "chocolate").length },
    { id: "dairy", label: "Dairy & Desserts", filterType: "cat", value: "dairy", count: P.filter(p => p.cat === "dairy").length },
    { id: "baby", label: "Baby Food", filterType: "query", value: "cerelac", count: 1 },
    { id: "pet", label: "Pet Care", filterType: "cat", value: "pet", count: P.filter(p => p.cat === "pet").length }
  ];

  if ($("#catHomeCards")) {
    $("#catHomeCards").innerHTML = CAT_TILES.map(t => {
      const href = t.filterType === "cat" ? `shop.html?cat=${encodeURIComponent(t.value)}` : `shop.html?tile=${encodeURIComponent(t.id)}`;
      return `<a class="cat-card" href="${href}"><b>${esc(t.label)}</b><small>${t.count} product${t.count === 1 ? "" : "s"} →</small></a>`;
    }).join("");
  }

  function renderCats() {
    if ($("#catCards")) {
      $("#catCards").innerHTML = CAT_TILES.map(t => {
        const active = t.filterType === "cat" ? (state.cat === t.value && !state.q) : state.q === t.value;
        return `<button type="button" class="cat-card ${active ? "active" : ""}" data-tile="${t.id}"><b>${esc(t.label)}</b><small>${t.count} product${t.count === 1 ? "" : "s"}</small></button>`;
      }).join("");
    }
    if ($("#chips")) {
      $("#chips").innerHTML = [{ id: "all", name: "All" }, ...CATS]
        .map(c => `<button type="button" class="chip ${state.cat === c.id && !state.q ? "active" : ""}" data-cat="${c.id}">${esc(c.name)}</button>`)
        .join("");
    }
  }

  function renderGrid() {
    if (!$("#grid")) return;
    let list = P.filter(p => (state.cat === "all" || p.cat === state.cat) && matchProduct(p, state.q));
    const s = state.sort;
    list = [...list];
    if (s === "price-asc") list.sort((a, b) => minPrice(a) - minPrice(b));
    if (s === "price-desc") list.sort((a, b) => minPrice(b) - minPrice(a));
    if (s === "rating") list.sort((a, b) => b.rating - a.rating);
    if (s === "name") list.sort((a, b) => a.name.localeCompare(b.name));
    if ($("#resultInfo")) $("#resultInfo").textContent = `${list.length} product${list.length === 1 ? "" : "s"}` + (state.cat !== "all" ? ` in ${catOf(state.cat).name}` : "");
    if ($("#empty")) $("#empty").hidden = list.length > 0;
    $("#grid").innerHTML = list.map(productCard).join("");
  }

  /* ---------- gallery page (all 60 real product photos) ---------- */
  function renderGallery() {
    if (!$("#fullGalleryGrid")) return;
    if ($("#galleryChips")) {
      $("#galleryChips").innerHTML = [{ id: "all", name: "All (60 photos)" }, ...CATS]
        .map(c => `<button type="button" class="chip ${state.galCat === c.id ? "active" : ""}" data-gal-cat="${c.id}">${esc(c.name)}</button>`)
        .join("");
    }
    const items = P.filter(p => state.galCat === "all" || p.cat === state.galCat);
    const angles = [
      { s: "", label: "Primary pack" },
      { s: "A", label: "Alternate view" },
      { s: "B", label: "Shelf detail" }
    ];
    $("#fullGalleryGrid").innerHTML = items.flatMap(p =>
      angles.map(a => `
        <figure class="gal-card" data-open="${p.id}">
          <div class="gal-img"><img src="${img(p, a.s)}" alt="${esc(p.name)} — ${a.label}" loading="lazy"></div>
          <figcaption>
            <strong>${esc(p.name)}</strong>
            <span>${esc(catOf(p.cat).name)} · ${a.label}</span>
            <em>from ${money(minPrice(p))} · View packs →</em>
          </figcaption>
        </figure>`)
    ).join("");
  }
  renderGallery();

  /* ---------- contact FAQs & bulk enquiry form ---------- */
  if ($("#faqList") && FAQS.length) {
    $("#faqList").innerHTML = FAQS.map((f, i) => `
      <details ${i === 0 ? "open" : ""}>
        <summary>${esc(f.q)}</summary>
        <p>${esc(fillFaq(f.a))}</p>
      </details>`).join("");
  }
  if ($("#enquiryForm")) {
    $("#enquiryForm").addEventListener("submit", e => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(e.target));
      try {
        const list = JSON.parse(localStorage.getItem("klm_enquiries") || "[]");
        list.push({ ...data, at: new Date().toISOString() });
        localStorage.setItem("klm_enquiries", JSON.stringify(list));
      } catch (err) {}
      const msg = encodeURIComponent(`Hello KLM Enterprise, enquiry from ${data.name} (${data.type}): ${data.items}. ${data.notes || ""}`);
      const waLink = phoneDigits ? `https://wa.me/${phoneDigits}?text=${msg}` : "#";
      $("#enquiryResult").innerHTML = `
        <div class="enquiry-ok">
          <b>Enquiry saved for ${esc(data.name)}</b>
          <p style="margin-top:6px">We've recorded your ${esc(data.type)} request. Call us at ${esc(C.PHONE)}${phoneDigits ? ` or <a href="${waLink}" target="_blank" rel="noopener noreferrer" style="color:var(--gold);text-decoration:underline">send directly on WhatsApp ↗</a>` : ""}.</p>
        </div>`;
      e.target.reset();
    });
  }

  /* ---------- global click delegation ---------- */
  document.addEventListener("click", e => {
    const t = e.target.closest("[data-cat]");
    if (t) {
      if ($("#grid")) {
        e.preventDefault();
        state.q = "";
        if ($("#searchInput")) $("#searchInput").value = "";
        state.cat = state.cat === t.dataset.cat && t.dataset.cat !== "all" ? "all" : t.dataset.cat;
        renderCats(); renderGrid();
        if (t.tagName === "A") $("#shop").scrollIntoView({ behavior: "smooth" });
      }
      return;
    }
    const gal = e.target.closest("[data-gal-cat]");
    if (gal) {
      state.galCat = gal.dataset.galCat;
      renderGallery();
      return;
    }
    const tile = e.target.closest("[data-tile]");
    if (tile) {
      const cfg = CAT_TILES.find(x => x.id === tile.dataset.tile);
      if (!cfg) return;
      if (cfg.filterType === "cat") {
        state.q = ""; if ($("#searchInput")) $("#searchInput").value = "";
        state.cat = state.cat === cfg.value ? "all" : cfg.value;
      } else {
        const next = state.q === cfg.value ? "" : cfg.value;
        state.cat = "all"; state.q = next;
        if ($("#searchInput")) $("#searchInput").value = next ? "Cerelac" : "";
      }
      renderCats(); renderGrid();
      return;
    }
    const comboBtn = e.target.closest("[data-combo]");
    if (comboBtn) {
      const c = COMBOS.find(x => x.id === comboBtn.dataset.combo);
      if (!c) return;
      c.items.forEach(it => addToCart(it.id, it.pack, 1, true));
      toast(`Added ${c.title} bundle to cart`);
      return;
    }
    const quick = e.target.closest("[data-quick]");
    if (quick) { addToCart(+quick.dataset.quick, 0, 1); return; }
    const open = e.target.closest("[data-open]");
    if (open) openModal(+open.dataset.open);
  });

  /* ---------- header search bar & live dropdown ---------- */
  function renderSearchDrop() {
    const drop = $("#searchDrop");
    if (!drop) return;
    if (!state.q) { drop.hidden = true; drop.innerHTML = ""; return; }
    const hits = P.filter(p => matchProduct(p, state.q));
    if (!hits.length) {
      drop.innerHTML = `<div class="sd-empty">No products match “${esc($("#searchInput").value.trim())}”</div>`;
      drop.hidden = false;
      return;
    }
    drop.innerHTML = hits.slice(0, 6).map(p => `
      <div class="sd-item">
        <button type="button" class="sd-open" data-sd-open="${p.id}">
          <img src="${img(p)}" alt="">
          <div class="sd-info">
            <b>${esc(p.name)}</b>
            <small>${esc(catOf(p.cat).name)} · <em>from ${money(minPrice(p))}</em></small>
          </div>
        </button>
        <button type="button" class="sd-add" data-sd-add="${p.id}" aria-label="Add ${esc(p.name)} to cart">+</button>
      </div>`).join("") + `<button type="button" class="sd-all" id="sdAll">View ${hits.length} result${hits.length === 1 ? "" : "s"} in shop →</button>`;
    drop.hidden = false;
  }

  function goShopWithQuery() {
    const raw = $("#searchInput").value.trim();
    if ($("#grid")) {
      $("#searchDrop").hidden = true;
      $("#shop").scrollIntoView({ behavior: "smooth" });
    } else {
      location.href = raw ? `shop.html?q=${encodeURIComponent(raw)}` : "shop.html";
    }
  }

  if ($("#searchInput")) {
    const onSearchInput = () => {
      state.q = norm($("#searchInput").value.trim());
      if (state.q && state.cat !== "all") state.cat = "all";
      renderCats(); renderGrid(); renderSearchDrop();
    };
    $("#searchInput").addEventListener("input", onSearchInput);
    $("#searchInput").addEventListener("search", onSearchInput);
    $("#searchInput").addEventListener("focus", () => { if (state.q) renderSearchDrop(); });
    $("#searchInput").addEventListener("keydown", e => {
      if (e.key === "Enter") { e.preventDefault(); goShopWithQuery(); }
      else if (e.key === "Escape") { $("#searchDrop").hidden = true; }
    });
  }
  if ($("#searchDrop")) {
    $("#searchDrop").addEventListener("click", e => {
      const addBtn = e.target.closest("[data-sd-add]");
      if (addBtn) { e.stopPropagation(); addToCart(+addBtn.dataset.sdAdd, 0, 1); return; }
      const openItem = e.target.closest("[data-sd-open]");
      if (openItem) { $("#searchDrop").hidden = true; openModal(+openItem.dataset.sdOpen); return; }
      if (e.target.closest("#sdAll")) goShopWithQuery();
    });
  }
  document.addEventListener("click", e => { if ($("#searchDrop") && !e.target.closest(".search")) $("#searchDrop").hidden = true; });
  if ($("#sortSelect")) $("#sortSelect").addEventListener("change", e => { state.sort = e.target.value; renderGrid(); });
  if ($("#resetFilters")) $("#resetFilters").addEventListener("click", () => {
    state.q = ""; state.cat = "all";
    if ($("#searchInput")) $("#searchInput").value = "";
    if ($("#searchDrop")) $("#searchDrop").hidden = true;
    renderCats(); renderGrid();
  });

  /* ---------- product modal ---------- */
  const m = { p: null, pack: 0, qty: 1 };
  function openModal(id, pack) {
    const p = prodOf(id); if (!p) return;
    m.p = p; m.pack = pack || 0; m.qty = 1;
    $("#mCat").textContent = catOf(p.cat).name;
    $("#mTitle").textContent = p.name;
    $("#mRating").innerHTML = `${stars(p.rating)} <b>${p.rating}</b> <span class="muted">· ${p.reviews.toLocaleString("en-IN")} reviews</span>`;
    $("#mTag").textContent = p.tagline;
    $("#mDesc").textContent = p.desc;
    $("#mHigh").innerHTML = p.highlights.map(h => `<li>${esc(h)}</li>`).join("");
    $("#mUse").textContent = p.use; $("#mStore").textContent = p.storage;
    $("#mThumbs").innerHTML = ["", "A", "B"].map((s, i) => `<button class="${i ? "" : "on"}" data-img="${s}"><img src="${img(p, s)}" alt=""></button>`).join("");
    setModalImg("");
    drawPacks();
    $("#modalOverlay").hidden = false; document.body.style.overflow = "hidden";
  }
  function setModalImg(s) {
    $("#mImg").src = img(m.p, s); $("#mImg").alt = m.p.name;
    document.querySelectorAll("#mThumbs button").forEach(b => b.classList.toggle("on", b.dataset.img === s));
  }
  function drawPacks() {
    $("#mPacks").innerHTML = m.p.packs.map((k, i) => `<button class="pack ${i === m.pack ? "on" : ""}" data-pack="${i}"><b>${esc(k.l)}</b>${money(k.p)}</button>`).join("");
    $("#mQty").textContent = m.qty;
    $("#mPrice").textContent = money(m.p.packs[m.pack].p * m.qty);
  }
  $("#mThumbs").addEventListener("click", e => { const b = e.target.closest("button"); if (b) setModalImg(b.dataset.img); });
  $("#mPacks").addEventListener("click", e => { const b = e.target.closest("[data-pack]"); if (b) { m.pack = +b.dataset.pack; drawPacks(); } });
  $("#mMinus").onclick = () => { m.qty = Math.max(1, m.qty - 1); drawPacks(); };
  $("#mPlus").onclick = () => { m.qty = Math.min(99, m.qty + 1); drawPacks(); };
  $("#mAdd").onclick = () => { addToCart(m.p.id, m.pack, m.qty); closeModal(); openCart(); };
  function closeModal() { $("#modalOverlay").hidden = true; document.body.style.overflow = ""; }
  $("#modalClose").onclick = closeModal;
  $("#modalOverlay").addEventListener("mousedown", e => { if (e.target.id === "modalOverlay") closeModal(); });

  /* ---------- cart ---------- */
  function addToCart(id, pack, qty, silent) {
    const ex = state.cart.find(i => i.id === id && i.pack === pack);
    if (ex) ex.qty = Math.min(99, ex.qty + qty); else state.cart.push({ id, pack, qty });
    saveCart(); renderCart();
    const p = prodOf(id);
    if (!silent) toast(`Added ${p.name} · ${p.packs[pack].l}`);
    const b = $("#cartBtn"); if (b) { b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump"); }
  }
  const totals = () => {
    const sub = state.cart.reduce((s, i) => s + prodOf(i.id).packs[i.pack].p * i.qty, 0);
    const delivery = sub === 0 || sub >= C.FREE_DELIVERY_ABOVE ? 0 : C.DELIVERY_FEE;
    return { sub, delivery, total: sub + delivery, count: state.cart.reduce((s, i) => s + i.qty, 0) };
  };
  function renderCart() {
    state.cart = state.cart.filter(i => prodOf(i.id) && prodOf(i.id).packs[i.pack]);
    const t = totals();
    if ($("#cartCount")) $("#cartCount").textContent = t.count;
    if ($("#mobCartCount")) $("#mobCartCount").textContent = t.count;
    if (!state.cart.length) {
      $("#cartBody").innerHTML = `<div class="cart-empty"><svg viewBox="0 0 24 24" width="38" height="38" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M6 7h12l1 13H5z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg><p>Your cart is empty.</p></div>`;
      $("#cartFoot").innerHTML = `<button class="btn btn--ghost" id="contShop">Browse shop</button>`;
      return;
    }
    $("#cartBody").innerHTML = state.cart.map((i, idx) => {
      const p = prodOf(i.id), k = p.packs[i.pack];
      return `<div class="ci"><img src="${img(p)}" alt="">
        <div><b>${esc(p.name)}</b><small>${esc(k.l)} · ${money(k.p)}</small>
          <div class="qty"><button data-dec="${idx}" aria-label="Decrease">−</button><span>${i.qty}</span><button data-inc="${idx}" aria-label="Increase">+</button></div>
          <button class="rm" data-rm="${idx}">Remove</button></div>
        <div class="ci-price">${money(k.p * i.qty)}</div></div>`;
    }).join("");
    const need = C.FREE_DELIVERY_ABOVE - t.sub;
    $("#cartFoot").innerHTML = `
      ${need > 0 ? `<div class="free-note">Add ${money(need)} more for free delivery</div>` : `<div class="free-note">Free local delivery unlocked</div>`}
      <div class="sum"><span>Subtotal</span><span>${money(t.sub)}</span></div>
      <div class="sum"><span>Delivery</span><span>${t.delivery ? money(t.delivery) : "Free"}</span></div>
      <div class="sum total"><span>Total</span><span>${money(t.total)}</span></div>
      <button class="btn btn--primary" id="checkoutBtn">Proceed to checkout</button>`;
  }
  $("#cartBody").addEventListener("click", e => {
    const g = a => e.target.closest(`[${a}]`);
    let el;
    if ((el = g("data-inc"))) state.cart[+el.dataset.inc].qty = Math.min(99, state.cart[+el.dataset.inc].qty + 1);
    else if ((el = g("data-dec"))) { const i = state.cart[+el.dataset.dec]; i.qty = Math.max(1, i.qty - 1); }
    else if ((el = g("data-rm"))) state.cart.splice(+el.dataset.rm, 1);
    else return;
    saveCart(); renderCart();
  });
  $("#cartFoot").addEventListener("click", e => {
    if (e.target.id === "checkoutBtn") { closeCart(); openCheckout(); }
    if (e.target.id === "contShop") {
      closeCart();
      if ($("#shop")) $("#shop").scrollIntoView({ behavior: "smooth" });
      else location.href = "shop.html";
    }
  });
  const openCart = () => { renderCart(); $("#cartOverlay").hidden = false; document.body.style.overflow = "hidden"; };
  const closeCart = () => { $("#cartOverlay").hidden = true; document.body.style.overflow = ""; };
  if ($("#cartBtn")) $("#cartBtn").onclick = openCart;
  if ($("#mobCart")) $("#mobCart").onclick = openCart;
  $("#cartClose").onclick = closeCart;
  $("#cartOverlay").addEventListener("mousedown", e => { if (e.target.id === "cartOverlay") closeCart(); });

  const navToggle = $("#navToggle"), mobileDrawer = $("#mobileNavDrawer");
  if (navToggle && mobileDrawer) {
    navToggle.onclick = () => {
      const opening = mobileDrawer.hidden;
      mobileDrawer.hidden = !opening;
      navToggle.setAttribute("aria-expanded", String(opening));
      document.body.style.overflow = opening ? "hidden" : "";
    };
    mobileDrawer.addEventListener("click", e => {
      if (e.target.tagName === "A") {
        mobileDrawer.hidden = true;
        navToggle.setAttribute("aria-expanded", "false");
        document.body.style.overflow = "";
      }
    });
  }

  /* ---------- full-screen checkout / payment ---------- */
  function openCheckout() {
    const t = totals();
    const summaryItems = state.cart.map(i => {
      const p = prodOf(i.id), k = p.packs[i.pack];
      return `<div class="co-item"><img src="${img(p)}" alt=""><div><b>${esc(p.name)}</b><small>${esc(k.l)} × ${i.qty}</small></div><div class="co-item-price">${money(k.p * i.qty)}</div></div>`;
    }).join("");
    $("#coContent").innerHTML = `
      <div class="co-head">
        <p class="eyebrow" style="color:var(--gold)">Checkout</p>
        <h2>Delivery &amp; Payment</h2>
        <p>${t.count} item${t.count === 1 ? "" : "s"} · Local delivery in 1–2 working days</p>
      </div>
      <form class="form co-grid" id="coForm">
        <div class="co-panel">
          <div class="co-step">1 · Delivery details</div>
          <div class="form-row">
            <label>Full name<input name="name" required maxlength="60" autocomplete="name" placeholder="Your full name"></label>
            <label>Phone number<input name="phone" required pattern="[0-9+ ]{8,15}" inputmode="tel" autocomplete="tel" placeholder="e.g. 98765 43210"></label>
          </div>
          <label>Delivery address<textarea name="addr" required rows="3" maxlength="250" autocomplete="street-address" placeholder="House / flat no., street, area, PIN code"></textarea></label>
          <label>Delivery notes (optional)<input name="note" maxlength="120" placeholder="Landmark or preferred delivery window…"></label>

          <div class="co-step co-step-gap">2 · Payment method</div>
          <div class="pay-methods">
            <label class="pay-opt">
              <input type="radio" name="pay" value="Cash on Delivery" checked>
              <span class="pay-dot" aria-hidden="true"></span>
              <span><b>Cash on Delivery</b><small>Pay in cash when your order arrives at your doorstep</small></span>
            </label>
            <label class="pay-opt">
              <input type="radio" name="pay" value="UPI on Delivery">
              <span class="pay-dot" aria-hidden="true"></span>
              <span><b>UPI on Delivery</b><small>Scan QR code via GPay, PhonePe or Paytm at delivery</small></span>
            </label>
            <label class="pay-opt">
              <input type="radio" name="pay" value="Wholesale / Office Settlement">
              <span class="pay-dot" aria-hidden="true"></span>
              <span><b>Wholesale / Office Settlement</b><small>For bulk and corporate accounts settled on confirmation</small></span>
            </label>
          </div>
          <div class="demo-note">Our shop confirms every order by phone before dispatch; payment is settled on delivery.</div>
        </div>

        <aside class="co-summary">
          <div class="co-step">Order summary</div>
          <div class="co-items">${summaryItems}</div>
          <div class="sum"><span>Subtotal</span><span>${money(t.sub)}</span></div>
          <div class="sum"><span>Delivery</span><span>${t.delivery ? money(t.delivery) : "Free"}</span></div>
          <div class="sum total"><span>Total payable</span><span>${money(t.total)}</span></div>
          <button class="btn btn--primary" type="submit">Confirm order · ${money(t.total)}</button>
        </aside>
      </form>`;
    $("#coOverlay").hidden = false;
    $("#coOverlay").scrollTop = 0;
    document.body.style.overflow = "hidden";
    $("#coForm").addEventListener("submit", ev => {
      ev.preventDefault();
      const f = Object.fromEntries(new FormData(ev.target));
      const order = { id: "KLM" + Date.now().toString().slice(-6), ...f, items: state.cart.map(i => ({ ...i })), totals: t, at: new Date().toISOString() };
      try { const o = JSON.parse(localStorage.getItem("klm_orders") || "[]"); o.push(order); localStorage.setItem("klm_orders", JSON.stringify(o)); } catch (e) {}
      const lines = order.items.map(i => { const p = prodOf(i.id), k = p.packs[i.pack]; return `<li><span>${esc(p.name)} · ${esc(k.l)} × ${i.qty}</span><b>${money(k.p * i.qty)}</b></li>`; }).join("");
      $("#coContent").innerHTML = `<div class="ok-screen"><div class="tick">✓</div><h3>Thank you, ${esc(f.name.split(" ")[0])}!</h3>
        <p class="muted">Your order is confirmed for ${esc(f.pay || "Cash on Delivery")}.</p><div class="oid">${order.id}</div>
        <ul>${lines}<li><span>Delivery</span><b>${t.delivery ? money(t.delivery) : "Free"}</b></li><li><span><b>Total payable</b></span><b>${money(t.total)}</b></li></ul>
        <p class="muted">We'll call you on <b>${esc(f.phone)}</b> prior to dispatch.</p>
        <button class="btn btn--primary" id="coDone">Return to store</button></div>`;
      state.cart = []; saveCart(); renderCart();
      $("#coOverlay").scrollTop = 0;
      $("#coDone").onclick = closeCheckout;
    });
  }
  function closeCheckout() { $("#coOverlay").hidden = true; document.body.style.overflow = ""; }
  $("#coClose").onclick = closeCheckout;
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") { closeModal(); closeCart(); closeCheckout(); return; }
    if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-open][role='button']")) {
      e.preventDefault();
      openModal(+e.target.dataset.open);
    }
  });

  /* ---------- toast ---------- */
  let tt; function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("show"), 2000); }

  window.KLM_APP = { openProduct: openModal, addToCart, toast };

  renderCats(); renderGrid(); renderCart();

  /* ---------- intro logo splash -> hero video reveal ---------- */
  const splash = $("#introSplash");
  if (splash) {
    const hideSplash = () => splash.classList.add("is-done");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      hideSplash();
    } else {
      setTimeout(hideSplash, 1050);
      splash.addEventListener("click", hideSplash);
    }
  }

  /* ---------- transparent header scroll & subtle GSAP animations ---------- */
  const header = $("#siteHeader");
  const onScroll = () => { if (header) header.classList.toggle("is-scrolled", window.scrollY > 30); };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function initMotion() {
    const line = $("#scrollLine");
    if (!window.gsap || reducedMotion) {
      window.addEventListener("scroll", () => {
        const h = document.documentElement.scrollHeight - window.innerHeight;
        if (line && h > 0) line.style.transform = `scaleX(${Math.min(1, window.scrollY / h)})`;
      }, { passive: true });
      return;
    }
    const { gsap, ScrollTrigger } = window;
    if (ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

    if (line && ScrollTrigger) {
      gsap.to(line, {
        scaleX: 1,
        ease: "none",
        scrollTrigger: { trigger: document.body, start: "top top", end: "bottom bottom", scrub: 0.25 }
      });
    }

    if ($(".hero")) {
      const tl = gsap.timeline({ delay: splash ? 0.95 : 0, defaults: { ease: "power3.out" } });
      tl.from(".hero-kicker", { y: 16, opacity: 0, duration: 0.55 })
        .from(".hero h1", { y: 24, opacity: 0, duration: 0.65 }, "-=0.35")
        .from(".hero .lead", { y: 16, opacity: 0, duration: 0.55 }, "-=0.4")
        .from(".hero-cta", { y: 14, opacity: 0, duration: 0.5 }, "-=0.35")
        .from(".hero-trust .trust-card", { y: 12, opacity: 0, stagger: 0.06, duration: 0.45, clearProps: "transform,opacity" }, "-=0.3")
        .from(".hero-prod", { y: 24, opacity: 0, stagger: 0.1, duration: 0.65, clearProps: "transform,opacity" }, "-=0.5");

      if (ScrollTrigger) {
        gsap.to(".video-bg", {
          yPercent: 8,
          ease: "none",
          scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true }
        });
      }
    }

    if (ScrollTrigger) {
      const below = [...document.querySelectorAll(".reveal, .card, .combo-card, .gal-card, .policy-card, .rev-card")]
        .filter(el => el.getBoundingClientRect().top > window.innerHeight * 0.95);
      if (below.length) {
        gsap.set(below, { y: 22, opacity: 0 });
        ScrollTrigger.batch(below, {
          start: "top 92%",
          once: true,
          onEnter: batch => gsap.to(batch, {
            y: 0,
            opacity: 1,
            duration: 0.55,
            stagger: 0.04,
            ease: "power2.out",
            clearProps: "transform,opacity"
          })
        });
      }
    }
  }
  initMotion();

  /* ---------- hero: rotating headline, desktop mouse parallax & graceful image fallback ---------- */
  function initHeroStage() {
    const hero = $(".hero");
    if (!hero) return;

    // Hide missing hero cutouts gracefully without showing broken image icons
    const cluster = $("#heroCluster");
    const imgs = $$(".hero-prod img", hero);
    const syncCluster = () => {
      if (cluster && imgs.every(im => im.closest(".hero-prod")?.hidden)) cluster.hidden = true;
    };
    imgs.forEach(img => {
      const wrap = img.closest(".hero-prod");
      const hide = () => { if (wrap) wrap.hidden = true; syncCluster(); };
      img.addEventListener("error", hide, { once: true });
      if (img.complete && img.naturalWidth === 0) hide();
    });

    // Rotating word after "Every" every ~2.5s (respects prefers-reduced-motion)
    const rotWords = $$("[data-rot] .rot-word", hero);
    if (rotWords.length > 1 && !reducedMotion) {
      let idx = 0, exitTimer = null;
      setInterval(() => {
        if (document.hidden) return;
        const prev = rotWords[idx];
        idx = (idx + 1) % rotWords.length;
        const next = rotWords[idx];
        prev.classList.remove("is-active");
        prev.classList.add("is-exit");
        prev.setAttribute("aria-hidden", "true");
        next.classList.remove("is-exit");
        next.classList.add("is-active");
        next.removeAttribute("aria-hidden");
        clearTimeout(exitTimer);
        exitTimer = setTimeout(() => prev.classList.remove("is-exit"), 560);
      }, 2500);
    }

    // Subtle mouse-move parallax on desktop only (disabled < 768px & reduced-motion)
    const stage = $("#heroStage");
    if (stage && !reducedMotion && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      let raf = 0, tx = 0, ty = 0;
      const apply = () => {
        raf = 0;
        stage.style.setProperty("--mx", tx.toFixed(3));
        stage.style.setProperty("--my", ty.toFixed(3));
      };
      hero.addEventListener("pointermove", e => {
        if (window.innerWidth < 768) return;
        const r = hero.getBoundingClientRect();
        tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
        ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
        if (!raf) raf = requestAnimationFrame(apply);
      }, { passive: true });
      hero.addEventListener("pointerleave", () => {
        tx = 0; ty = 0;
        if (!raf) raf = requestAnimationFrame(apply);
      });
    }
  }
  initHeroStage();
})();
