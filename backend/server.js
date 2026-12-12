/**
 * SEANGLY.EXE — Modular Full-Stack Node.js Entry Point (backend/server.js)
 * Clean separation: config -> middleware -> routes -> controllers -> services.
 */

const http = require("http");
const env = require("./config/env");
const { sendJson } = require("./middleware/security");
const { stopCleanup } = require("./middleware/rateLimit");
const { ensureStore } = require("./services/messageStore");
const { serveFrontend } = require("./services/staticService");
const { handleApiRequest } = require("./routes/apiRouter");

const server = http.createServer(async (req, res) => {
  let pathname = "/";
  try {
    const urlObj = new URL(req.url || "/", `http://${env.HOST}:${env.PORT}`);
    pathname = decodeURIComponent(urlObj.pathname);
  } catch (_) {
    return sendJson(res, 400, { ok: false, error: "Malformed request URI." });
  }

  if (pathname.startsWith("/api/")) {
    return handleApiRequest(req, res, pathname);
  }

  serveFrontend(req, res, pathname);
});

ensureStore();
server.listen(env.PORT, env.HOST, () => {
  console.log(`SEANGLY.EXE full-stack server running at http://${env.HOST}:${env.PORT}`);
});

function shutdown() {
  stopCleanup();
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 1500).unref();
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
