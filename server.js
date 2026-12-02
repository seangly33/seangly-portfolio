/**
 * SEANGLY.EXE — Zero-Dependency Full-Stack Node.js Server
 * Serves static frontend assets + REST API (/api/health, /api/messages).
 * Run with: npm start  (or: node server.js)
 */

const http = require("http");
const fs = require("fs");
const path = require("path");

const HOST = process.env.HOST || "127.0.0.1";
const PORT = Number(process.env.PORT || 4173);
const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, "data");
const MESSAGES_FILE = path.join(DATA_DIR, "messages.json");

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
    const raw = fs.readFileSync(MESSAGES_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}

function writeMessages(list) {
  ensureDataFile();
  fs.writeFileSync(MESSAGES_FILE, JSON.stringify(list.slice(-50), null, 2) + "\n", "utf8");
}

function sendJson(res, status, payload) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Accept",
    "Cache-Control": "no-store"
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
      } catch (err) {
        reject(new Error("Invalid JSON"));
      }
    });
    req.on("error", reject);
  });
}

function serveStatic(req, res, pathname) {
  const relPath = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  const fullPath = path.resolve(ROOT, relPath);

  // Prevent directory traversal outside project root or exposing data/server files
  if (!fullPath.startsWith(ROOT) || relPath.startsWith("data/") || relPath === "server.js") {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Forbidden");
    return;
  }

  fs.stat(fullPath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not Found");
      return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, {
      "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
      "Cache-Control": "no-cache"
    });
    fs.createReadStream(fullPath).pipe(res);
  });
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url || "/", `http://${HOST}:${PORT}`);
  const pathname = decodeURIComponent(urlObj.pathname);

  if (req.method === "OPTIONS" && pathname.startsWith("/api/")) {
    return sendJson(res, 200, { ok: true });
  }

  if (pathname === "/api/health" && req.method === "GET") {
    return sendJson(res, 200, {
      ok: true,
      service: "seangly-portfolio",
      uptimeSeconds: Math.round(process.uptime())
    });
  }

  if (pathname === "/api/messages" && req.method === "GET") {
    return sendJson(res, 200, { ok: true, messages: readMessages() });
  }

  if (pathname.startsWith("/api/messages/") && req.method === "DELETE") {
    const id = pathname.slice("/api/messages/".length).trim();
    const list = readMessages();
    const next = list.filter((m) => m.id !== id);
    if (next.length === list.length) {
      return sendJson(res, 404, { ok: false, error: "Message not found." });
    }
    writeMessages(next);
    return sendJson(res, 200, { ok: true, deletedId: id });
  }

  if (pathname === "/api/messages" && req.method === "POST") {
    try {
      const data = await parseJsonBody(req, 8192);
      const name = String(data.name || "").trim().slice(0, 80);
      const email = String(data.email || "").trim().slice(0, 120);
      const message = String(data.message || "").trim().slice(0, 500);
      if (!name || !message) {
        return sendJson(res, 400, { ok: false, error: "Name and message are required." });
      }
      const list = readMessages();
      const entry = {
        id: Date.now().toString(36),
        name,
        email,
        message,
        createdAt: new Date().toISOString()
      };
      list.push(entry);
      writeMessages(list);
      return sendJson(res, 201, { ok: true, entry });
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err.message });
    }
  }

  serveStatic(req, res, pathname);
});

ensureDataFile();
server.listen(PORT, HOST, () => {
  console.log(`SEANGLY.EXE full-stack portfolio running at http://${HOST}:${PORT}`);
});
