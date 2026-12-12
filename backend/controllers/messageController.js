const env = require("../config/env");
const store = require("../services/messageStore");
const { allowRequest } = require("../middleware/rateLimit");
const { sendJson, isAdmin, sanitizeText, isValidEmail, parseJsonBody } = require("../middleware/security");

function listMessages(req, res) {
  const list = store.readAll();
  const payload = isAdmin(req)
    ? { ok: true, count: list.length, messages: list }
    : { ok: true, count: list.length };
  return sendJson(res, 200, payload, null, req.method === "HEAD");
}

async function createMessage(req, res) {
  if (!allowRequest(req)) {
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
    const data = await parseJsonBody(req, env.MAX_BODY_BYTES);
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

    const entry = store.create({ name, email, message });
    return sendJson(res, 201, { ok: true, entry });
  } catch (err) {
    return sendJson(res, 400, { ok: false, error: err.message });
  }
}

function deleteMessage(req, res, id) {
  if (!isAdmin(req)) {
    return sendJson(res, 401, { ok: false, error: "Unauthorized. Set ADMIN_TOKEN to delete messages." });
  }
  const removed = store.removeById(id);
  if (!removed) {
    return sendJson(res, 404, { ok: false, error: "Message not found." });
  }
  return sendJson(res, 200, { ok: true, deletedId: id });
}

module.exports = {
  listMessages,
  createMessage,
  deleteMessage
};
