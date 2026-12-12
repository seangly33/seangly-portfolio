const env = require("../config/env");

const buckets = new Map();

function getClientIp(req) {
  return (
    String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() ||
    (req.socket && req.socket.remoteAddress) ||
    "unknown"
  );
}

function pruneBuckets(now) {
  for (const [key, list] of buckets.entries()) {
    const fresh = list.filter((ts) => now - ts < env.RATE_WINDOW_MS);
    if (fresh.length === 0) buckets.delete(key);
    else buckets.set(key, fresh);
  }
}

function allowRequest(req) {
  const ip = getClientIp(req);
  const now = Date.now();
  if (buckets.size > 500) pruneBuckets(now);

  const fresh = (buckets.get(ip) || []).filter((ts) => now - ts < env.RATE_WINDOW_MS);
  if (fresh.length >= env.RATE_MAX_REQUESTS) {
    buckets.set(ip, fresh);
    return false;
  }
  fresh.push(now);
  buckets.set(ip, fresh);
  return true;
}

const cleanupTimer = setInterval(() => pruneBuckets(Date.now()), env.RATE_WINDOW_MS);
cleanupTimer.unref();

module.exports = {
  allowRequest,
  stopCleanup: () => clearInterval(cleanupTimer)
};
