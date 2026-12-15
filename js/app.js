(function () {
  const C = window.KLM_CONFIG, P = window.KLM_PRODUCTS, CATS = window.KLM_CATEGORIES;
  const $ = s => document.querySelector(s);
  const money = n => C.CURRENCY + n.toLocaleString("en-IN");
  const catOf = id => CATS.find(c => c.id === id);
  const minPrice = p => Math.min(...p.packs.map(k => k.p));
  const img = (p, s) => `images/${p.id}${s || ""}.jpg`;
  const esc = s => String(s).replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  const norm = s => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const matchProduct = (p, q) => !q || norm(p.name + " " + p.tagline + " " + p.desc + " " + p.tags + " " + catOf(p.cat).name).includes(q);
  const stars = r => `<span class="stars">${"★".repeat(Math.round(r))}${"☆".repeat(5 - Math.round(r))}</span>`;

  /* ---------- state ---------- */
  const state = { cat: "all", q: "", sort: "featured", cart: [] };
  try { state.cart = JSON.parse(localStorage.getItem("klm_cart") || "[]"); } catch (e) {}
  const saveCart = () => { try { localStorage.setItem("klm_cart", JSON.stringify(state.cart)); } catch (e) {} };

  /* ---------- static bits ---------- */
  $("#freeAbove").textContent = money(C.FREE_DELIVERY_ABOVE);
  $("#footAddr").textContent = C.ADDRESS;
  $("#footPhone").textContent = "📞 " + C.PHONE;
  $("#footEmail").textContent = "✉ " + C.EMAIL;
  $("#year").textContent = new Date().getFullYear();
  const mq = P.map(p => `<span>${esc(p.name)}</span><i>✦</i>`).join("");
  $("#marqueeTrack").innerHTML = mq + mq;

  /* ---------- categories + chips ---------- */
  function renderCats() {
    $("#catGrid").innerHTML = CATS.map(c => {
      const n = P.filter(p => p.cat === c.id).length;
      return `<button class="cat ${state.cat === c.id ? "active" : ""}" style="--c:${c.color}" data-cat="${c.id}"><div class="e">${c.emoji}</div><b>${c.name}</b><small>${n} products</small></button>`;
    }).join("");
    $("#chips").innerHTML = [{ id: "all", name: "All" }, ...CATS].map(c => `<button class="chip ${state.cat === c.id ? "active" : ""}" data-cat="${c.id}">${c.name}</button>`).join("");
  }
  function setCat(id, scroll) {
    state.cat = state.cat === id && id !== "all" ? "all" : id;
    renderCats(); renderGrid();
    if (scroll) $("#shop").scrollIntoView({ behavior: "smooth" });
  }
  document.addEventListener("click", e => {
    const t = e.target.closest("[data-cat]");
    if (t) { e.preventDefault(); setCat(t.dataset.cat, t.classList.contains("cat") || t.tagName === "A"); }
  });

  /* ---------- grid ---------- */
  function renderGrid() {
    let list = P.filter(p => (state.cat === "all" || p.cat === state.cat) && matchProduct(p, state.q));
    const s = state.sort;
    list = [...list];
    if (s === "price-asc") list.sort((a, b) => minPrice(a) - minPrice(b));
    if (s === "price-desc") list.sort((a, b) => minPrice(b) - minPrice(a));
    if (s === "rating") list.sort((a, b) => b.rating - a.rating);
    if (s === "name") list.sort((a, b) => a.name.localeCompare(b.name));
    $("#resultInfo").textContent = `${list.length} product${list.length === 1 ? "" : "s"}` + (state.cat !== "all" ? ` in ${catOf(state.cat).name}` : "");
    $("#empty").hidden = list.length > 0;
    $("#grid").innerHTML = list.map((p, i) => `
      <article class="card" style="animation-delay:${Math.min(i, 12) * 40}ms">
        <div class="card-img" data-open="${p.id}">
          ${p.badge ? `<span class="badge">${esc(p.badge)}</span>` : ""}
          <img src="${img(p)}" alt="${esc(p.name)}" loading="lazy">
          <img class="alt" src="${img(p, "A")}" alt="" loading="lazy">
          <span class="qv">Quick view</span>
        </div>
        <div class="card-body">
          <span class="card-cat">${catOf(p.cat).name}</span>
          <h3>${esc(p.name)}</h3>
          <div class="rating">${stars(p.rating)} <span>${p.rating}</span> <span class="muted">(${p.reviews.toLocaleString("en-IN")})</span></div>
          <p>${esc(p.tagline)}</p>
          <div class="card-foot">
            <div class="price"><small>from</small>${money(minPrice(p))}</div>
            <button class="add" data-quick="${p.id}" aria-label="Add ${esc(p.name)} to cart">+</button>
          </div>
        </div>
      </article>`).join("");
  }
  function renderSearchDrop() {
    const drop = $("#searchDrop");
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
            <small>${catOf(p.cat).name} · <em>from ${money(minPrice(p))}</em></small>
          </div>
        </button>
        <button type="button" class="sd-add" data-sd-add="${p.id}" aria-label="Add ${esc(p.name)} to cart">+</button>
      </div>`).join("") + `<button type="button" class="sd-all" id="sdAll">View ${hits.length} result${hits.length === 1 ? "" : "s"} in shop ↓</button>`;
    drop.hidden = false;
  }
  function onSearchInput() {
    state.q = norm($("#searchInput").value.trim());
    if (state.q && state.cat !== "all") { state.cat = "all"; renderCats(); }
    renderGrid();
    renderSearchDrop();
  }
  $("#searchInput").addEventListener("input", onSearchInput);
  $("#searchInput").addEventListener("search", onSearchInput);
  $("#searchInput").addEventListener("focus", () => { if (state.q) renderSearchDrop(); });
  $("#searchInput").addEventListener("keydown", e => {
    if (e.key === "Enter") {
      e.preventDefault();
      $("#searchDrop").hidden = true;
      $("#shop").scrollIntoView({ behavior: "smooth" });
    } else if (e.key === "Escape") {
      $("#searchDrop").hidden = true;
    }
  });
  $("#searchDrop").addEventListener("click", e => {
    const addBtn = e.target.closest("[data-sd-add]");
    if (addBtn) { e.stopPropagation(); addToCart(+addBtn.dataset.sdAdd, 0, 1); return; }
    const openItem = e.target.closest("[data-sd-open]");
    if (openItem) { $("#searchDrop").hidden = true; openModal(+openItem.dataset.sdOpen); return; }
    if (e.target.closest("#sdAll")) { $("#searchDrop").hidden = true; $("#shop").scrollIntoView({ behavior: "smooth" }); }
  });
  document.addEventListener("click", e => { if (!e.target.closest(".search")) $("#searchDrop").hidden = true; });
  $("#sortSelect").addEventListener("change", e => { state.sort = e.target.value; renderGrid(); });
  $("#resetFilters").addEventListener("click", () => { state.q = ""; state.cat = "all"; $("#searchInput").value = ""; $("#searchDrop").hidden = true; renderCats(); renderGrid(); });
  $("#grid").addEventListener("click", e => {
    const q = e.target.closest("[data-quick]");
    if (q) { addToCart(+q.dataset.quick, 0, 1); return; }
    const o = e.target.closest("[data-open]");
    if (o) openModal(+o.dataset.open);
  });

  /* ---------- product modal ---------- */
  const m = { p: null, pack: 0, qty: 1 };
  function openModal(id, pack) {
    const p = P.find(x => x.id === id); if (!p) return;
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
  function addToCart(id, pack, qty) {
    const ex = state.cart.find(i => i.id === id && i.pack === pack);
    if (ex) ex.qty = Math.min(99, ex.qty + qty); else state.cart.push({ id, pack, qty });
    saveCart(); renderCart();
    const p = P.find(x => x.id === id);
    toast(`Added ${p.name} · ${p.packs[pack].l}`);
    const b = $("#cartBtn"); b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump");
  }
  const totals = () => {
    const sub = state.cart.reduce((s, i) => s + P.find(p => p.id === i.id).packs[i.pack].p * i.qty, 0);
    const delivery = sub === 0 || sub >= C.FREE_DELIVERY_ABOVE ? 0 : C.DELIVERY_FEE;
    return { sub, delivery, total: sub + delivery, count: state.cart.reduce((s, i) => s + i.qty, 0) };
  };
  function renderCart() {
    state.cart = state.cart.filter(i => P.find(p => p.id === i.id) && P.find(p => p.id === i.id).packs[i.pack]);
    const t = totals();
    $("#cartCount").textContent = t.count;
    if (!state.cart.length) {
      $("#cartBody").innerHTML = `<div class="cart-empty"><big>🛒</big><p>Your cart is empty.</p><p>Add something tasty!</p></div>`;
      $("#cartFoot").innerHTML = `<button class="btn btn-ghost" id="contShop">Continue shopping</button>`;
      return;
    }
    $("#cartBody").innerHTML = state.cart.map((i, idx) => {
      const p = P.find(x => x.id === i.id), k = p.packs[i.pack];
      return `<div class="ci"><img src="${img(p)}" alt="">
        <div><b>${esc(p.name)}</b><small>${esc(k.l)} · ${money(k.p)}</small>
          <div class="qty"><button data-dec="${idx}" aria-label="Decrease">−</button><span>${i.qty}</span><button data-inc="${idx}" aria-label="Increase">+</button></div>
          <button class="rm" data-rm="${idx}">Remove</button></div>
        <div class="ci-price">${money(k.p * i.qty)}</div></div>`;
    }).join("");
    const need = C.FREE_DELIVERY_ABOVE - t.sub;
    $("#cartFoot").innerHTML = `
      ${need > 0 ? `<div class="free-note">Add ${money(need)} more for free delivery</div>` : `<div class="free-note">🎉 You've unlocked free delivery</div>`}
      <div class="sum"><span>Subtotal</span><span>${money(t.sub)}</span></div>
      <div class="sum"><span>Delivery</span><span>${t.delivery ? money(t.delivery) : "Free"}</span></div>
      <div class="sum total"><span>Total</span><span>${money(t.total)}</span></div>
      <button class="btn btn-primary" id="checkoutBtn">Checkout</button>`;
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
    if (e.target.id === "contShop") { closeCart(); $("#shop").scrollIntoView({ behavior: "smooth" }); }
  });
  const openCart = () => { renderCart(); $("#cartOverlay").hidden = false; document.body.style.overflow = "hidden"; };
  const closeCart = () => { $("#cartOverlay").hidden = true; document.body.style.overflow = ""; };
  $("#cartBtn").onclick = openCart; $("#cartClose").onclick = closeCart;
  $("#cartOverlay").addEventListener("mousedown", e => { if (e.target.id === "cartOverlay") closeCart(); });

  /* ---------- checkout (no payment, no backend) ---------- */
  function openCheckout() {
    const t = totals();
    $("#coContent").innerHTML = `
      <form class="form" id="coForm">
        <h3>Place your order</h3><p class="muted">Total ${money(t.total)} · ${t.count} item${t.count === 1 ? "" : "s"}</p>
        <label>Full name<input name="name" required maxlength="60" autocomplete="name"></label>
        <label>Phone number<input name="phone" required pattern="[0-9+ ]{8,15}" inputmode="tel" autocomplete="tel" placeholder="e.g. 98765 43210"></label>
        <label>Delivery address<textarea name="addr" required rows="3" maxlength="250" autocomplete="street-address"></textarea></label>
        <label>Notes (optional)<input name="note" maxlength="120" placeholder="Landmark, delivery time…"></label>
        <div class="demo-note">💡 Demo store: no online payment. The shop will confirm your order by phone and you pay on delivery.</div>
        <button class="btn btn-primary" type="submit">Confirm order · ${money(t.total)}</button>
      </form>`;
    $("#coOverlay").hidden = false; document.body.style.overflow = "hidden";
    $("#coForm").addEventListener("submit", ev => {
      ev.preventDefault();
      const f = Object.fromEntries(new FormData(ev.target));
      const order = { id: "KLM" + Date.now().toString().slice(-6), ...f, items: state.cart.map(i => ({ ...i })), totals: t, at: new Date().toISOString() };
      try { const o = JSON.parse(localStorage.getItem("klm_orders") || "[]"); o.push(order); localStorage.setItem("klm_orders", JSON.stringify(o)); } catch (e) {}
      const lines = order.items.map(i => { const p = P.find(x => x.id === i.id), k = p.packs[i.pack]; return `<li><span>${esc(p.name)} · ${esc(k.l)} × ${i.qty}</span><b>${money(k.p * i.qty)}</b></li>`; }).join("");
      $("#coContent").innerHTML = `<div class="ok"><div class="tick">✓</div><h3>Thank you, ${esc(f.name.split(" ")[0])}!</h3>
        <p class="muted">Your order has been received.</p><div class="oid">${order.id}</div>
        <ul>${lines}<li><span>Delivery</span><b>${t.delivery ? money(t.delivery) : "Free"}</b></li><li><span><b>Total</b></span><b>${money(t.total)}</b></li></ul>
        <p class="muted">We'll call you on <b>${esc(f.phone)}</b> to confirm. Pay on delivery.</p>
        <button class="btn btn-primary" id="coDone" style="margin-top:16px;width:100%">Continue shopping</button></div>`;
      state.cart = []; saveCart(); renderCart();
      $("#coDone").onclick = closeCheckout;
    });
  }
  function closeCheckout() { $("#coOverlay").hidden = true; document.body.style.overflow = ""; }
  $("#coClose").onclick = closeCheckout;
  $("#coOverlay").addEventListener("mousedown", e => { if (e.target.id === "coOverlay") closeCheckout(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") { closeModal(); closeCart(); closeCheckout(); } });

  /* ---------- toast ---------- */
  let tt; function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("show"), 2000); }

  /* public hooks for the chatbot */
  window.KLM_APP = { openProduct: openModal, addToCart, toast };

  renderCats(); renderGrid(); renderCart();
})();
