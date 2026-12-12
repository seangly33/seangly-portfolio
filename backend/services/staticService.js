const fs = require("fs");
const path = require("path");
const env = require("../config/env");
const { SECURITY_HEADERS } = require("../middleware/security");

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

function isForbidden(relPath, fullPath) {
  if (!fullPath.startsWith(env.FRONTEND_DIR + path.sep) && fullPath !== env.FRONTEND_DIR) return true;
  if (relPath.split(/[\\/]/).some((seg) => seg.startsWith("."))) return true;
  return false;
}

function serveFrontend(req, res, pathname) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, {
      ...SECURITY_HEADERS,
      Allow: "GET, HEAD",
      "Content-Type": "text/plain; charset=utf-8"
    });
    res.end("Method Not Allowed");
    return;
  }

  const normalized = pathname.replace(/^\/frontend(?=\/|$)/, "") || "/";
  const relPath = normalized === "/" ? "index.html" : normalized.replace(/^\/+/, "");
  const fullPath = path.resolve(env.FRONTEND_DIR, relPath);

  if (isForbidden(relPath, fullPath)) {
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

module.exports = { serveFrontend };
