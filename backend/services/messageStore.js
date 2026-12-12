const fs = require("fs");
const env = require("../config/env");

function ensureStore() {
  if (!fs.existsSync(env.DATA_DIR)) fs.mkdirSync(env.DATA_DIR, { recursive: true });
  if (!fs.existsSync(env.MESSAGES_FILE)) fs.writeFileSync(env.MESSAGES_FILE, "[]\n", "utf8");
}

function readAll() {
  try {
    ensureStore();
    const parsed = JSON.parse(fs.readFileSync(env.MESSAGES_FILE, "utf8"));
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}

function writeAll(list) {
  ensureStore();
  fs.writeFileSync(env.MESSAGES_FILE, JSON.stringify(list.slice(-50), null, 2) + "\n", "utf8");
}

function create({ name, email, message }) {
  const list = readAll();
  const entry = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
    name,
    email,
    message,
    createdAt: new Date().toISOString()
  };
  list.push(entry);
  writeAll(list);
  return entry;
}

function removeById(id) {
  const list = readAll();
  const next = list.filter((item) => item.id !== id);
  if (next.length === list.length) return false;
  writeAll(next);
  return true;
}

module.exports = {
  ensureStore,
  readAll,
  create,
  removeById
};
