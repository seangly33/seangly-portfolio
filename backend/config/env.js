const path = require("path");

const BACKEND_ROOT = path.resolve(__dirname, "..");
const PROJECT_ROOT = path.resolve(BACKEND_ROOT, "..");

module.exports = {
  HOST: process.env.HOST || "127.0.0.1",
  PORT: Number(process.env.PORT || 4173),
  ADMIN_TOKEN: process.env.ADMIN_TOKEN || "",
  FRONTEND_DIR: path.join(PROJECT_ROOT, "frontend"),
  DATA_DIR: path.join(BACKEND_ROOT, "data"),
  MESSAGES_FILE: path.join(BACKEND_ROOT, "data", "messages.json"),
  RATE_WINDOW_MS: 60 * 1000,
  RATE_MAX_REQUESTS: 5,
  MAX_BODY_BYTES: 8192
};
