/**
 * SEANGLY.EXE — Hardened Zero-Dependency Full-Stack Node.js Server
 * Security: CSP, Security Headers, IP Rate Limiting, Dotfile/Traversal Blocking,
 * Strict Input Sanitization, Payload Limits & Admin-Guarded Delete.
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
  // Block hidden dotfiles (.git, .env, .vercel) and server/private directories
  if (segments.some((s) => s.startsWith("."))) return true;
  if (relPath.startsWith("data/") || relPath.startsWith("api/")) return true;
  if (relPath === "server.js" || relPath === "package.json" || relPath === "package-lock.json") return true;
  return false;
}

function serveStatic(req, res, pathname) {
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
      "Cache-Control": "no-cache"
    });
    fs.createReadStream(fullPath).pipe(res);
  });
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url || "/", `http://${HOST}:${PORT}`);
  const pathname = decodeURIComponent(urlObj.pathname);

  if (pathname === "/api/health" && req.method === "GET") {
    return sendJson(res, 200, {
      ok: true,
      service: "seangly-portfolio",
      security: "hardened",
      uptimeSeconds: Math.round(process.uptime())
    });
  }

  if (pathname === "/api/messages" && req.method === "GET") {
    return sendJson(res, 200, { ok: true, count: readMessages().length, messages: readMessages() });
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
      // Silently ignore bot honeypot submissions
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
    const provided = String(req.headers["x-admin-token"] || "");
    if (!ADMIN_TOKEN || provided !== ADMIN_TOKEN) {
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

  serveStatic(req, res, pathname);
});

ensureDataFile();
server.listen(PORT, HOST, () => {
  console.log(`SEANGLY.EXE hardened server running at http://${HOST}:${PORT}`);
});
