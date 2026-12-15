/* ============================================================
   Tiny client-side RAG engine
   1. Builds a knowledge base (chunks) from products + FAQs
   2. Retrieves the best chunks for a question using BM25
   3. Calls Groq / xAI chat-completions with those chunks as context
   No backend, no build step.
   ============================================================ */
(function () {
  const C = window.KLM_CONFIG;
  const STOP = new Set("a an the is are was were be to of and or for in on at by with from it this that these those i you we my me your our do does can could should would will what which who how much many any some please tell about give show have has get want need there their them they as if so than then also just not no yes".split(" "));
  const SYN = { cheap:"value price budget", cheaper:"value price budget", kid:"kids children child", kids:"kids children", baby:"baby infant", dog:"pet dog", cat:"pet cat", sweet:"sweet dessert chocolate", choc:"chocolate", noodle:"noodles", coffee:"coffee", tea:"tea chai", milk:"milk dairy", gift:"gift", breakfast:"breakfast cereal", deliver:"delivery", shipping:"delivery", cost:"price", costs:"price", rate:"price", rupees:"price" };

  const money = n => C.CURRENCY + n.toLocaleString("en-IN");
  const fill = s => s.replace("{{PHONE}}", C.PHONE).replace("{{EMAIL}}", C.EMAIL).replace("{{ADDRESS}}", C.ADDRESS);

  function tokenize(text) {
    const out = [];
    (text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").match(/[a-z0-9₹]+/g) || []).forEach(w => {
      if (STOP.has(w)) return;
      const base = w.length > 3 && w.endsWith("s") ? w.slice(0, -1) : w;
      out.push(base);
      if (SYN[w]) SYN[w].split(" ").forEach(x => out.push(x));
    });
    return out;
  }

  /* ---------- build chunks ---------- */
  const catName = id => (window.KLM_CATEGORIES.find(c => c.id === id) || {}).name || id;
  const chunks = [];
  window.KLM_PRODUCTS.forEach(p => {
    const packs = p.packs.map(k => `${k.l} – ${money(k.p)}`).join("; ");
    chunks.push({
      id: "p" + p.id + "a", productId: p.id, title: p.name,
      text: `${p.name} (${catName(p.cat)}). ${p.tagline}. ${p.desc} Available packs & prices at KLM Enterprise: ${packs}. Customer rating ${p.rating}/5. Highlights: ${p.highlights.join("; ")}.`,
      boost: p.name + " " + p.name + " " + p.tags
    });
    chunks.push({
      id: "p" + p.id + "b", productId: p.id, title: p.name + " – usage & storage",
      text: `${p.name} – how to use: ${p.use} Storage: ${p.storage}`,
      boost: p.name + " use prepare make storage store"
    });
  });
  window.KLM_CATEGORIES.forEach(c => {
    const list = window.KLM_PRODUCTS.filter(p => p.cat === c.id);
    chunks.push({
      id: "c" + c.id, title: c.name + " category",
      text: `${c.name} at KLM Enterprise: ` + list.map(p => `${p.name} (from ${money(Math.min(...p.packs.map(k => k.p)))})`).join(", ") + ".",
      boost: c.name + " category range list all"
    });
  });
  const cheapest = [...window.KLM_PRODUCTS].sort((a, b) => Math.min(...a.packs.map(k => k.p)) - Math.min(...b.packs.map(k => k.p)));
  chunks.push({ id: "budget", title: "Budget picks",
    text: "Lowest-priced items (starting price): " + cheapest.slice(0, 8).map(p => `${p.name} ${money(Math.min(...p.packs.map(k => k.p)))}`).join(", ") + ". Premium picks: Nespresso capsules, KitKat gift box, Purina pet food.",
    boost: "cheap budget lowest price under affordable value premium expensive" });
  window.KLM_FAQ.forEach((f, i) => chunks.push({ id: "f" + i, title: f.q, text: `${f.q}: ${fill(f.a)}`, boost: f.q }));

  /* ---------- BM25 index ---------- */
  chunks.forEach(c => {
    c.tokens = tokenize(c.title + " " + c.text);
    c.boostTokens = new Set(tokenize(c.boost || ""));
    c.tf = {};
    c.tokens.forEach(t => (c.tf[t] = (c.tf[t] || 0) + 1));
  });
  const N = chunks.length, avgLen = chunks.reduce((s, c) => s + c.tokens.length, 0) / N;
  const df = {};
  chunks.forEach(c => Object.keys(c.tf).forEach(t => (df[t] = (df[t] || 0) + 1)));

  function retrieve(query, k) {
    const q = [...new Set(tokenize(query))];
    if (!q.length) return [];
    const k1 = 1.4, b = 0.7;
    const scored = chunks.map(c => {
      let s = 0;
      q.forEach(t => {
        const f = c.tf[t] || 0;
        const idf = Math.log(1 + (N - (df[t] || 0) + 0.5) / ((df[t] || 0) + 0.5));
        if (f) s += idf * (f * (k1 + 1)) / (f + k1 * (1 - b + b * c.tokens.length / avgLen));
        if (c.boostTokens.has(t)) s += idf * 0.8;
      });
      return { c, s };
    }).filter(x => x.s > 0).sort((a, b) => b.s - a.s);
    return scored.slice(0, k || C.TOP_K).map(x => x.c);
  }

  /* ---------- settings & server .env proxy ---------- */
  const LS = "klm_llm_settings";
  let serverState = { checked: false, groqConfigured: false, model: "" };
  async function checkServer() {
    if (serverState.checked) return serverState;
    serverState.checked = true;
    if (!location.protocol.startsWith("http")) return serverState;
    try {
      const res = await fetch("/api/health");
      if (res.ok) {
        const d = await res.json();
        serverState.groqConfigured = Boolean(d.groqConfigured);
        serverState.model = d.model || "";
      }
    } catch (e) {}
    return serverState;
  }
  function loadSettings() {
    let s = {};
    try { s = JSON.parse(localStorage.getItem(LS) || "{}"); } catch (e) {}
    const provider = s.provider || C.PROVIDER;
    return { provider, key: s.key || C.API_KEY || "", model: s.model || C.MODELS[provider], customModel: s.model || "" };
  }
  function saveSettings(s) { try { localStorage.setItem(LS, JSON.stringify(s)); } catch (e) {} }
  function clearKey() { try { const s = JSON.parse(localStorage.getItem(LS) || "{}"); delete s.key; localStorage.setItem(LS, JSON.stringify(s)); } catch (e) {} }

  /* ---------- generation ---------- */
  const SYSTEM = `You are "KLM Assistant", the friendly shopping assistant for KLM Enterprise, a local shop selling Nestlé products.
Rules:
- Answer ONLY from the CONTEXT provided. Prices are in Indian rupees (₹). Quote prices exactly as given.
- If the answer is not in the context, say you are not sure and suggest contacting the shop (phone/email are in the context when relevant). Never invent products, prices, offers or health claims.
- Be concise (2–5 short sentences or a short bullet list). Warm, helpful tone. Recommend 1–3 relevant products when asked for suggestions and mention pack sizes.
- For baby, medical or dietary questions, add a one-line reminder to follow pack instructions / consult a doctor.
- Remind users that this is a demo store with no online payment only if they ask about payment.`;

  async function answer(question, history) {
    const st = loadSettings();
    const ctx = retrieve(question + " " + (history.length ? history[history.length - 1].user : ""), C.TOP_K);
    const sources = []; const seen = new Set();
    ctx.forEach(c => { if (c.productId && !seen.has(c.productId)) { seen.add(c.productId); sources.push(c.productId); } });

    const useServer = !st.key && (await checkServer()).groqConfigured;
    if (!st.key && !useServer) {
      return { offline: true, sources, text: offlineAnswer(question, ctx) };
    }
    const context = ctx.map((c, i) => `[${i + 1}] ${c.text}`).join("\n");
    const messages = [{ role: "system", content: SYSTEM + "\n\nCONTEXT:\n" + context }];
    history.slice(-4).forEach(h => { messages.push({ role: "user", content: h.user }); messages.push({ role: "assistant", content: h.bot }); });
    messages.push({ role: "user", content: question });

    const endpoint = useServer ? "/api/chat" : C.BASE_URLS[st.provider] + "/chat/completions";
    const headers = useServer
      ? { "Content-Type": "application/json" }
      : { "Content-Type": "application/json", Authorization: "Bearer " + st.key };
    const model = useServer ? (st.customModel || serverState.model || C.MODELS.groq) : st.model;

    const res = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify({ model, messages, temperature: C.TEMPERATURE, max_tokens: 1500 })
    });
    if (!res.ok) {
      let detail = ""; try { detail = (await res.json()).error.message; } catch (e) {}
      throw new Error(`API error ${res.status}${detail ? ": " + detail : ""}`);
    }
    const data = await res.json();
    return { sources, text: (data.choices && data.choices[0] && data.choices[0].message.content || "").trim() };
  }

  /* Works without a key too (retrieval only) so the demo never looks broken */
  function offlineAnswer(q, ctx) {
    if (!ctx.length) return "I couldn't find that in our catalogue. Try asking about a product (e.g. “tell me about KitKat”), delivery, or ordering – or call us at " + C.PHONE + ".";
    const top = ctx.slice(0, 2).map(c => "• " + c.text).join("\n");
    return "Here's what I found:\n" + top;
  }

  window.KLM_RAG = { answer, retrieve, loadSettings, saveSettings, clearKey, checkServer, getServerState: () => serverState, chunks };
})();
