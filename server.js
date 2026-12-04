/**
 * SEANGLY.EXE — Hardened Zero-Dependency Full-Stack Node.js Server
 * Security & Reliability:
 * - Safe URL/percent-decoding (returns 400 on malformed URIs, never crashes)
 * - CSP & full HTTP security headers
 * - IP rate limiting (5 POST/min) with automatic memory cleanup
 * - Dotfile & path-traversal protection + stream error handling
 * - Admin-token protection for viewing/deleting private messages
 * - HEAD support & graceful SIGINT/SIGTERM shutdown
 */

const http = require("http");
const fs = require("fs");
const path = require("path");

const HOST = process.env.HOST || "127.0.0.1";
const PORT = Number(process.env.PORT || 4173);
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || "";
const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, "data");
const MESSAGES_FILE = path.join(DATA_DIR, "messages.json");

const RATE_WINDOW_MS = 60 * 1000;
const RATE_MAX_REQUESTS = 5;
const rateBuckets = new Map();

const KHMER_CULTURE = {
  heritage: "Cambodia — Kingdom of Wonder",
  instruments: [
    { name: "Roneat Ek", role: "Bamboo xylophone leading bright Pinpeat melodies" },
    { name: "Chapei Dang Veng", role: "Two-string long-neck Khmer lute for storytelling" },
    { name: "Chhing", role: "Small bronze finger cymbals keeping crisp rhythm" },
    { name: "Skor Thom", role: "Traditional double-headed ceremonial drum" }
  ],
  festivals: [
    { name: "Khmer New Year (Choul Chnam Thmey)", season: "April", vibe: "Village games, water blessings & family reunions" },
    { name: "Pchum Ben", season: "September-October", vibe: "Ancestors' Day, pagoda offerings & morning bells" },
    { name: "Water Festival (Bon Om Touk)", season: "November", vibe: "Traditional boat racing, glowing lanterns & moon salute" }
  ],
  symbols: ["Apsara Celestial Dance", "Checkered Krama Scarf", "Golden Temple Spires", "Lotus Blossom"],
  proverbs: [
    "Slowly, slowly, you reach the destination — patience builds mastery.",
    "Knowledge is the greatest treasure that no one can ever take away.",
    "Respect your roots as deeply as you reach for the sky.",
    "A calm mind and steady hands turn hard days into lasting craft."
  ]
};

const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self' https://formsubmit.co; base-uri 'self'; form-action 'self' https://formsubmit.co; frame-ancestors 'none'; object-src 'none';"
};

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon"
};

function ensureDataFile() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(MESSAGES_FILE)) fs.writeFileSync(MESSAGES_FILE, "[]\n", "utf8");
}

function readMessages() {
  try {
    ensureDataFile();
    const parsed = JSON.parse(fs.readFileSync(MESSAGES_FILE, "utf8"));
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}

function writeMessages(list) {
  ensureDataFile();
  fs.writeFileSync(MESSAGES_FILE, JSON.stringify(list.slice(-50), null, 2) + "\n", "utf8");
}

function sanitizeText(str, maxLen) {
  return String(str || "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/[<>]/g, "")
    .trim()
    .slice(0, maxLen);
}

function isValidEmail(email) {
  if (!email) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

function isAdmin(req) {
  if (!ADMIN_TOKEN) return false;
  return String(req.headers["x-admin-token"] || "") === ADMIN_TOKEN;
}

function checkRateLimit(req) {
  const ip =
    (req.headers["x-forwarded-for"] || "").toString().split(",")[0].trim() ||
    req.socket.remoteAddress ||
    "unknown";
  const now = Date.now();
  const bucket = (rateBuckets.get(ip) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (bucket.length >= RATE_MAX_REQUESTS) {
    rateBuckets.set(ip, bucket);
    return false;
  }
  bucket.push(now);
  rateBuckets.set(ip, bucket);
  return true;
}

// Periodically prune stale IP buckets so memory stays flat over 24/7 uptime
const cleanupTimer = setInterval(() => {
  const now = Date.now();
  for (const [ip, list] of rateBuckets.entries()) {
    const fresh = list.filter((ts) => now - ts < RATE_WINDOW_MS);
    if (fresh.length === 0) rateBuckets.delete(ip);
    else rateBuckets.set(ip, fresh);
  }
}, RATE_WINDOW_MS * 5);
if (cleanupTimer.unref) cleanupTimer.unref();

function sendJson(res, status, payload, extraHeaders) {
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...(extraHeaders || {})
  });
  res.end(JSON.stringify(payload));
}

function parseJsonBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    let total = 0;
    let body = "";
    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error("Payload too large"));
        req.destroy();
        return;
      }
      body += chunk.toString("utf8");
    });
    req.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (_) {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

function isForbiddenPath(relPath, fullPath) {
  if (!fullPath.startsWith(ROOT + path.sep) && fullPath !== ROOT) return true;
  const segments = relPath.split(/[\\/]/);
  if (segments.some((s) => s.startsWith("."))) return true;
  if (relPath.startsWith("data/") || relPath.startsWith("api/")) return true;
  if (relPath === "server.js" || relPath === "package.json" || relPath === "package-lock.json") return true;
  return false;
}

function serveStatic(req, res, pathname) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { ...SECURITY_HEADERS, Allow: "GET, HEAD", "Content-Type": "text/plain; charset=utf-8" });
    res.end("Method Not Allowed");
    return;
  }

  const relPath = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  const fullPath = path.resolve(ROOT, relPath);

  if (isForbiddenPath(relPath, fullPath)) {
    res.writeHead(403, { ...SECURITY_HEADERS, "Content-Type": "text/plain; charset=utf-8" });
    res.end("Forbidden");
    return;
  }

  fs.stat(fullPath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { ...SECURITY_HEADERS, "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not Found");
      return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, {
      ...SECURITY_HEADERS,
      "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
      "Content-Length": stat.size,
      "Cache-Control": "no-cache"
    });
    if (req.method === "HEAD") {
      res.end();
      return;
    }
    const stream = fs.createReadStream(fullPath);
    stream.on("error", () => {
      if (!res.headersSent) {
        res.writeHead(500, { ...SECURITY_HEADERS, "Content-Type": "text/plain; charset=utf-8" });
      }
      res.end("Internal Server Error");
    });
    stream.pipe(res);
  });
}

const server = http.createServer(async (req, res) => {
  let pathname = "/";
  try {
    const urlObj = new URL(req.url || "/", `http://${HOST}:${PORT}`);
    pathname = decodeURIComponent(urlObj.pathname);
  } catch (_) {
    return sendJson(res, 400, { ok: false, error: "Malformed request URI." });
  }

  if (req.method === "OPTIONS" && pathname.startsWith("/api/")) {
    res.writeHead(204, {
      ...SECURITY_HEADERS,
      Allow: "GET, HEAD, POST, DELETE, OPTIONS"
    });
    res.end();
    return;
  }

  if (pathname === "/api/health" && (req.method === "GET" || req.method === "HEAD")) {
    return sendJson(res, 200, {
      ok: true,
      service: "seangly-portfolio",
      security: "hardened",
      features: ["messages", "khmer-culture"],
      uptimeSeconds: Math.round(process.uptime())
    });
  }

  if ((pathname === "/api/culture" || pathname === "/api/culture/daily") && (req.method === "GET" || req.method === "HEAD")) {
    const dayIndex = new Date().getDate() % KHMER_CULTURE.proverbs.length;
    const payload =
      pathname === "/api/culture/daily"
        ? {
            ok: true,
            proverb: KHMER_CULTURE.proverbs[dayIndex],
            instrument: KHMER_CULTURE.instruments[dayIndex % KHMER_CULTURE.instruments.length]
          }
        : { ok: true, dailyProverb: KHMER_CULTURE.proverbs[dayIndex], culture: KHMER_CULTURE };
    return sendJson(res, 200, payload);
  }

  if (pathname === "/api/messages" && req.method === "GET") {
    const list = readMessages();
    if (!isAdmin(req)) {
      // Protect visitor emails & private messages unless authenticated with ADMIN_TOKEN
      return sendJson(res, 200, { ok: true, count: list.length });
    }
    return sendJson(res, 200, { ok: true, count: list.length, messages: list });
  }

  if (pathname === "/api/messages" && req.method === "POST") {
    if (!checkRateLimit(req)) {
      return sendJson(
        res,
        429,
        { ok: false, error: "Too many messages. Please wait a minute." },
        { "Retry-After": "60" }
      );
    }

    const ct = String(req.headers["content-type"] || "");
    if (!ct.includes("application/json")) {
      return sendJson(res, 415, { ok: false, error: "Content-Type must be application/json." });
    }

    try {
      const data = await parseJsonBody(req, 8192);
      if (data._honey && String(data._honey).trim().length > 0) {
        return sendJson(res, 200, { ok: true, ignored: true });
      }
      const name = sanitizeText(data.name, 80);
      const email = sanitizeText(data.email, 120);
      const message = sanitizeText(data.message, 500);

      if (!name || !message) {
        return sendJson(res, 400, { ok: false, error: "Name and message are required." });
      }
      if (!isValidEmail(email)) {
        return sendJson(res, 400, { ok: false, error: "Invalid email format." });
      }

      const list = readMessages();
      const entry = { id: Date.now().toString(36), name, email, message, createdAt: new Date().toISOString() };
      list.push(entry);
      writeMessages(list);
      return sendJson(res, 201, { ok: true, entry });
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err.message });
    }
  }

  if (pathname.startsWith("/api/messages/") && req.method === "DELETE") {
    if (!isAdmin(req)) {
      return sendJson(res, 401, { ok: false, error: "Unauthorized. Set ADMIN_TOKEN to delete messages." });
    }
    const id = pathname.slice("/api/messages/".length).trim();
    const list = readMessages();
    const next = list.filter((m) => m.id !== id);
    if (next.length === list.length) {
      return sendJson(res, 404, { ok: false, error: "Message not found." });
    }
    writeMessages(next);
    return sendJson(res, 200, { ok: true, deletedId: id });
  }

  if (pathname.startsWith("/api/")) {
    const isKnownRoute =
      pathname === "/api/health" ||
      pathname === "/api/culture" ||
      pathname === "/api/culture/daily" ||
      pathname === "/api/messages" ||
      pathname.startsWith("/api/messages/");
    return sendJson(res, isKnownRoute ? 405 : 404, {
      ok: false,
      error: isKnownRoute ? "Method not allowed." : "API route not found."
    });
  }

  serveStatic(req, res, pathname);
});

ensureDataFile();
server.listen(PORT, HOST, () => {
  console.log(`SEANGLY.EXE hardened server running at http://${HOST}:${PORT}`);
});

function shutdown() {
  clearInterval(cleanupTimer);
  server.close(() => process.exit(0));
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
