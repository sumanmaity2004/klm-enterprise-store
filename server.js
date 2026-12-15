const http = require("http");
const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".mp4": "video/mp4",
  ".csv": "text/csv; charset=utf-8",
  ".ico": "image/x-icon"
};

/**
 * Load key=value pairs from a .env file into process.env without overwriting existing vars.
 */
function loadEnv(envPath) {
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (key && process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(body);
}

function readJsonBody(req, maxBytes = 262144) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", chunk => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error("Request body too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"));
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

async function handleChat(req, res) {
  const apiKey = (process.env.GROQ_API_KEY || "").trim();
  if (!apiKey) {
    return sendJson(res, 400, { error: { message: "GROQ_API_KEY is not set in .env" } });
  }
  let payload;
  try {
    payload = await readJsonBody(req);
  } catch (err) {
    return sendJson(res, 400, { error: { message: err.message } });
  }
  const model = payload.model || process.env.GROQ_MODEL || "llama-3.3-70b-versatile";
  const upstream = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      messages: Array.isArray(payload.messages) ? payload.messages : [],
      temperature: typeof payload.temperature === "number" ? payload.temperature : 0.3,
      max_tokens: Math.max(typeof payload.max_tokens === "number" ? payload.max_tokens : 1500, 1500)
    })
  });
  const text = await upstream.text();
  res.writeHead(upstream.status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(text);
}

function serveStatic(req, res, pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    res.writeHead(400);
    return res.end("Bad request");
  }
  const rel = decoded === "/" ? "index.html" : decoded.replace(/^\/+/, "");
  const filePath = path.resolve(ROOT, rel);
  const base = path.basename(filePath).toLowerCase();
  if ((!filePath.startsWith(ROOT + path.sep) && filePath !== ROOT) || base.startsWith(".env") || base === "server.js" || base === ".gitignore") {
    res.writeHead(403);
    return res.end("Forbidden");
  }
  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404);
      return res.end("Not found");
    }
    const ext = path.extname(filePath).toLowerCase();
    const mime = MIME[ext] || "application/octet-stream";
    const noCache = ext === ".html" || ext === ".css" || ext === ".js";
    const cacheHeader = noCache ? "no-cache, no-store, must-revalidate" : "public, max-age=3600";
    const range = req.headers.range;
    if (range) {
      const [startStr, endStr] = range.replace(/bytes=/, "").split("-");
      const start = parseInt(startStr, 10) || 0;
      const end = endStr ? parseInt(endStr, 10) : stat.size - 1;
      if (start >= stat.size || end >= stat.size || start > end) {
        res.writeHead(416, { "Content-Range": `bytes */${stat.size}` });
        return res.end();
      }
      res.writeHead(206, {
        "Content-Range": `bytes ${start}-${end}/${stat.size}`,
        "Accept-Ranges": "bytes",
        "Content-Length": end - start + 1,
        "Content-Type": mime,
        "Cache-Control": cacheHeader
      });
      return req.method === "HEAD" ? res.end() : fs.createReadStream(filePath, { start, end }).pipe(res);
    }
    res.writeHead(200, {
      "Content-Length": stat.size,
      "Content-Type": mime,
      "Accept-Ranges": "bytes",
      "Cache-Control": cacheHeader
    });
    if (req.method === "HEAD") return res.end();
    fs.createReadStream(filePath).pipe(res);
  });
}

loadEnv(path.join(ROOT, ".env"));
const PORT = Number(process.env.PORT) || 3000;

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  if (req.method === "GET" && url.pathname === "/api/health") {
    return sendJson(res, 200, {
      ok: true,
      groqConfigured: Boolean((process.env.GROQ_API_KEY || "").trim()),
      model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile"
    });
  }
  if (req.method === "POST" && url.pathname === "/api/chat") {
    return handleChat(req, res).catch(err => sendJson(res, 502, { error: { message: err.message } }));
  }
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405);
    return res.end("Method not allowed");
  }
  serveStatic(req, res, url.pathname);
});

server.listen(PORT, "127.0.0.1", () => {
  const hasKey = Boolean((process.env.GROQ_API_KEY || "").trim());
  console.log(`KLM Enterprise running at http://127.0.0.1:${PORT} (Groq .env key: ${hasKey ? "loaded" : "not set"})`);
});
