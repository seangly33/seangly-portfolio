const { sendJson } = require("../middleware/security");

function getHealth(req, res) {
  return sendJson(
    res,
    200,
    {
      ok: true,
      service: "seangly-portfolio",
      architecture: "frontend + modular-backend",
      security: "hardened",
      features: ["messages", "khmer-culture"],
      uptimeSeconds: Math.round(process.uptime())
    },
    null,
    req.method === "HEAD"
  );
}

module.exports = { getHealth };
