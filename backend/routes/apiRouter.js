const { SECURITY_HEADERS, sendJson } = require("../middleware/security");
const { getHealth } = require("../controllers/healthController");
const { getCulture } = require("../controllers/cultureController");
const { listMessages, createMessage, deleteMessage } = require("../controllers/messageController");

async function handleApiRequest(req, res, pathname) {
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      ...SECURITY_HEADERS,
      Allow: "GET, HEAD, POST, DELETE, OPTIONS"
    });
    res.end();
    return;
  }

  if (pathname === "/api/health") {
    if (req.method === "GET" || req.method === "HEAD") return getHealth(req, res);
    return sendJson(res, 405, { ok: false, error: "Method not allowed." });
  }

  if (pathname === "/api/culture" || pathname === "/api/culture/daily") {
    if (req.method === "GET" || req.method === "HEAD") {
      return getCulture(req, res, pathname === "/api/culture/daily");
    }
    return sendJson(res, 405, { ok: false, error: "Method not allowed." });
  }

  if (pathname === "/api/messages") {
    if (req.method === "GET" || req.method === "HEAD") return listMessages(req, res);
    if (req.method === "POST") return createMessage(req, res);
    return sendJson(res, 405, { ok: false, error: "Method not allowed." });
  }

  if (pathname.startsWith("/api/messages/")) {
    const id = pathname.slice("/api/messages/".length).trim();
    if (req.method === "DELETE" && id) return deleteMessage(req, res, id);
    return sendJson(res, 405, { ok: false, error: "Method not allowed." });
  }

  return sendJson(res, 404, { ok: false, error: "API route not found." });
}

module.exports = { handleApiRequest };
