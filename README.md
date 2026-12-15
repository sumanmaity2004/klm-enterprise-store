# KLM Enterprise – Nestlé demo store

Static e-commerce demo (HTML + CSS + vanilla JS). No backend, no payment, no build step.

## Run
With `.env` Groq support (recommended):
    node server.js                   # then open http://127.0.0.1:3000

Or double-click `index.html`, or serve the folder:
    python3 -m http.server 8000      # then open http://localhost:8000

## Folder
- `index.html` – page layout
- `css/style.css` – design
- `js/config.js` – shop name, phone, delivery fee, **API key / provider / model**
- `js/products.js` – 20 products, packs, prices + shop FAQs (chatbot knowledge)
- `js/rag.js` – RAG engine: chunks → BM25 retrieval → Groq/xAI chat completion
- `js/app.js` – catalogue, search, quick view, cart, checkout (orders saved in localStorage only)
- `js/chatbot.js` – chat widget
- `images/` – product photos (`1001.jpg` main, `1001A/B.jpg` gallery). **Currently placeholders** – overwrite with real photos using the same file names.

## Chatbot / API key
Either set `API_KEY` in `js/config.js`, or open the chat and click ⚙ to paste a key (kept in your browser only).
- `PROVIDER: "groq"` – Groq key (`gsk_…`), default model `llama-3.3-70b-versatile`
- `PROVIDER: "xai"`  – xAI Grok key (`xai-…`), default model `grok-3-mini`
Model names change over time – edit `MODELS` in `config.js` if a model is retired.
Without a key the bot still answers from the catalogue (retrieval only).

⚠ A key in front-end code is visible to visitors. For a public launch, call the API through a small serverless proxy.

## Customise
Edit prices/text in `js/products.js`; contact details in `js/config.js`. Prices shown are sample values.
