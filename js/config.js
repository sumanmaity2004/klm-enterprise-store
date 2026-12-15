/* ============================================================
   KLM ENTERPRISE – site configuration
   Edit this file to customise your demo store.
   ============================================================ */
window.KLM_CONFIG = {
  SHOP_NAME: "KLM Enterprise",
  SHOP_TAGLINE: "Your trusted Nestlé products store",
  PHONE: "+91 00000 00000",          // <- put your real number
  EMAIL: "hello@klmenterprise.example", // <- put your real email
  ADDRESS: "KLM Enterprise, Your City, India", // <- put your real address
  CURRENCY: "₹",
  FREE_DELIVERY_ABOVE: 499,
  DELIVERY_FEE: 40,

  /* ---------- RAG chatbot / LLM ----------
     PROVIDER: "groq"  -> Groq Cloud  (keys start with gsk_...)
               "xai"   -> xAI Grok    (keys start with xai-...)
     You can paste the key here, OR leave it empty and paste it at
     runtime from the ⚙ button inside the chat window (saved only in
     your own browser).

     ⚠ DEMO ONLY: a key placed in front-end code is visible to anyone
     who opens the page. Before going public, move the call behind a
     tiny proxy/serverless function.                                  */
  PROVIDER: "groq",
  API_KEY: "",
  MODELS: {
    groq: "llama-3.3-70b-versatile",
    xai: "grok-3-mini"
  },
  BASE_URLS: {
    groq: "https://api.groq.com/openai/v1",
    xai: "https://api.x.ai/v1"
  },
  TOP_K: 5,           // how many knowledge chunks go into each answer
  TEMPERATURE: 0.3
};
