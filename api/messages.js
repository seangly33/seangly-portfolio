const recentMessages = [];

module.exports = function handler(req, res) {
  if (req.method === "GET") {
    return res.status(200).json({ ok: true, messages: recentMessages });
  }

  if (req.method === "POST") {
    const body = req.body || {};
    const name = String(body.name || "").trim().slice(0, 80);
    const email = String(body.email || "").trim().slice(0, 120);
    const message = String(body.message || "").trim().slice(0, 500);

    if (!name || !message) {
      return res.status(400).json({ ok: false, error: "Name and message are required." });
    }

    const entry = {
      id: Date.now().toString(36),
      name,
      email,
      message,
      createdAt: new Date().toISOString()
    };
    recentMessages.push(entry);
    if (recentMessages.length > 50) recentMessages.shift();

    return res.status(201).json({ ok: true, entry });
  }

  return res.status(405).json({ ok: false, error: "Method not allowed" });
};
