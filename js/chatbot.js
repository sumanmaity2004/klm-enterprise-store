(function () {
  const $ = s => document.querySelector(s);
  const P = window.KLM_PRODUCTS, R = window.KLM_RAG;
  const history = [];
  let busy = false;

  const esc = s => String(s).replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  function md(t) {
    const lines = esc(t).split("\n"); let out = "", list = false;
    lines.forEach(l => {
      const b = l.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/(^|[^\w])_(.+?)_(?!\w)/g, "$1<i>$2</i>");
      const li = b.match(/^\s*[-*•]\s+(.*)/);
      if (li) { if (!list) { out += "<ul>"; list = true; } out += `<li>${li[1]}</li>`; }
      else { if (list) { out += "</ul>"; list = false; } if (b.trim()) out += `<p>${b}</p>`; }
    });
    return out + (list ? "</ul>" : "");
  }

  function add(role, html, sources) {
    const d = document.createElement("div");
    d.className = "msg " + role; d.innerHTML = html;
    if (sources && sources.length) {
      const w = document.createElement("div");
      w.innerHTML = `<div class="src-label">Related products</div><div class="srcs">` +
        sources.slice(0, 4).map(id => `<button class="src" data-pid="${id}">${esc(P.find(p => p.id === id).name)}</button>`).join("") + `</div>`;
      d.appendChild(w);
    }
    $("#chatBody").appendChild(d);
    $("#chatBody").scrollTop = $("#chatBody").scrollHeight;
    return d;
  }
  function greet() {
    $("#chatBody").innerHTML = "";
    add("bot", `<p>Hi! 👋 I'm the <b>KLM Enterprise</b> assistant. Ask me about our Nestlé products, prices, gift ideas, delivery or how to order.</p>`);
    $("#chatSuggest").innerHTML = ["What coffee do you have?", "Best snacks under ₹100", "Something for my kid's lunchbox", "How does delivery work?", "How do I make Milkmaid dessert?"]
      .map(q => `<button>${q}</button>`).join("");
    history.length = 0;
  }
  async function send(text) {
    text = text.trim(); if (!text || busy) return;
    busy = true; $("#chatSuggest").innerHTML = "";
    add("user", esc(text)); $("#chatInput").value = "";
    const typing = add("bot", `<div class="typing"><i></i><i></i><i></i></div>`);
    try {
      const r = await R.answer(text, history);
      typing.remove();
      add("bot", md(r.text), r.sources);
      history.push({ user: text, bot: r.text });
    } catch (err) {
      typing.remove();
      add("bot", `<p>⚠ Sorry, I couldn't reach the AI service.</p><p><small>${esc(err.message)}</small></p><p><small>Please check your connection and try again.</small></p>`);
    }
    busy = false;
  }

  const open = () => { $("#chat").hidden = false; $("#chatFab").hidden = true; setTimeout(() => $("#chatInput").focus(), 50); };
  const close = () => { $("#chat").hidden = true; $("#chatFab").hidden = false; };
  $("#chatFab").onclick = open; $("#chatClose").onclick = close;
  if ($("#heroChat")) $("#heroChat").onclick = open;
  $("#chatClear").onclick = greet;
  $("#chatForm").addEventListener("submit", e => { e.preventDefault(); send($("#chatInput").value); });
  $("#chatSuggest").addEventListener("click", e => { if (e.target.tagName === "BUTTON") send(e.target.textContent); });
  $("#chatBody").addEventListener("click", e => { const b = e.target.closest("[data-pid]"); if (b) window.KLM_APP.openProduct(+b.dataset.pid); });

  greet();
})();
