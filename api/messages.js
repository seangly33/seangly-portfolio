const recentMessages = [];
const rateBuckets = new Map();

function sanitize(str, maxLen) {
  return String(str || "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/[<>]/g, "")
    .trim()
    .slice(0, maxLen);
}

module.exports = function handler(req, res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "GET") {
    return res.status(200).json({ ok: true, count: recentMessages.length, messages: recentMessages });
  }

  if (req.method === "POST") {
    const ip =
      String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() ||
      (req.socket && req.socket.remoteAddress) ||
      "unknown";
    const now = Date.now();
    const bucket = (rateBuckets.get(ip) || []).filter((ts) => now - ts < 60000);
    if (bucket.length >= 5) {
      res.setHeader("Retry-After", "60");
      return res.status(429).json({ ok: false, error: "Too many requests. Please wait a minute." });
    }
    bucket.push(now);
    rateBuckets.set(ip, bucket);

    const body = req.body || {};
    if (body._honey && String(body._honey).trim().length > 0) {
      return res.status(200).json({ ok: true, ignored: true });
    }

    const name = sanitize(body.name, 80);
    const email = sanitize(body.email, 120);
    const message = sanitize(body.message, 500);

    if (!name || !message) {
      return res.status(400).json({ ok: false, error: "Name and message are required." });
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return res.status(400).json({ ok: false, error: "Invalid email format." });
    }

    const entry = { id: Date.now().toString(36), name, email, message, createdAt: new Date().toISOString() };
    recentMessages.push(entry);
    if (recentMessages.length > 50) recentMessages.shift();

    return res.status(201).json({ ok: true, entry });
  }

  return res.status(405).json({ ok: false, error: "Method not allowed" });
};
