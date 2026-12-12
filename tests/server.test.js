/**
 * SEANGLY.EXE — Full-Stack Server & Security Integration Tests
 * Run with: npm test
 */

const { spawn } = require("child_process");
const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = 4198;
const ADMIN_TOKEN = "test-admin-secret";
const SERVER_PATH = path.resolve(__dirname, "..", "backend", "server.js");
const MESSAGES_FILE = path.resolve(__dirname, "..", "backend", "data", "messages.json");

function request(method, urlPath, headers = {}, body = null) {
  return new Promise((resolve, reject) => {
    const req = http.request({ hostname: "127.0.0.1", port: PORT, path: urlPath, method, headers }, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, body: data }));
    });
    req.on("error", reject);
    if (body) req.write(body);
    req.end();
  });
}

async function run() {
  const srv = spawn(process.execPath, [SERVER_PATH], {
    env: { ...process.env, PORT: String(PORT), ADMIN_TOKEN }
  });

  await new Promise((r) => setTimeout(r, 650));

  const results = [];
  const check = (name, ok, detail) => results.push({ name, ok, detail });

  try {
    let r = await request("GET", "/");
    check("GET / serves frontend/index.html", r.status === 200 && r.headers["content-type"].includes("text/html"), r.status);
    check("CSP & security headers present", Boolean(r.headers["content-security-policy"] && r.headers["x-frame-options"] === "DENY" && r.headers["x-content-type-options"] === "nosniff"), r.status);

    r = await request("HEAD", "/");
    check("HEAD / -> 200 empty body", r.status === 200 && r.body === "", r.status);

    for (const asset of ["/src/css/game.css", "/config/portfolio.config.js", "/src/js/api.js", "/src/js/sfx.js", "/src/js/pixelWorld.js", "/src/js/game.js", "/assets/seangly-portrait.jpg"]) {
      const ar = await request("GET", asset);
      check("GET " + asset, ar.status === 200, ar.status);
    }

    for (const blocked of ["/.git/HEAD", "/.env", "/../backend/server.js", "/../package.json", "/../backend/data/messages.json"]) {
      const br = await request("GET", blocked);
      check("Block private path " + blocked, br.status === 403 || br.status === 404, br.status);
    }

    r = await request("OPTIONS", "/api/messages");
    check("OPTIONS /api/messages -> 204", r.status === 204, r.status);

    r = await request("GET", "/api/health");
    const health = JSON.parse(r.body);
    check("GET /api/health -> 200 hardened", r.status === 200 && health.ok === true && health.security === "hardened", r.body);

    r = await request("GET", "/api/culture");
    const culture = JSON.parse(r.body);
    check("GET /api/culture -> 200 instruments", r.status === 200 && culture.ok === true && culture.culture.instruments.length === 4, r.body);

    r = await request("GET", "/api/culture/daily");
    check("GET /api/culture/daily -> 200 proverb", r.status === 200 && Boolean(JSON.parse(r.body).proverb), r.body);

    r = await request("GET", "/api/messages");
    const pub = JSON.parse(r.body);
    check("GET /api/messages unauth hides emails", r.status === 200 && pub.messages === undefined && typeof pub.count === "number", r.body);

    r = await request("POST", "/api/messages", { "Content-Type": "text/plain" }, "hi");
    check("POST non-JSON -> 415", r.status === 415, r.status);

    r = await request("POST", "/api/messages", { "Content-Type": "application/json" }, JSON.stringify({ name: "Bot", message: "spam", _honey: "trap" }));
    check("POST honeypot -> 200 ignored", r.status === 200 && JSON.parse(r.body).ignored === true, r.body);

    r = await request("POST", "/api/messages", { "Content-Type": "application/json" }, JSON.stringify({ name: "Seangly", email: "bad", message: "hi" }));
    check("POST invalid email -> 400", r.status === 400, r.status);

    r = await request("POST", "/api/messages", { "Content-Type": "application/json" }, JSON.stringify({ name: "Tester", email: "tester@example.com", message: "Full-stack works!" }));
    const created = JSON.parse(r.body);
    check("POST valid message -> 201", r.status === 201 && created.ok === true, r.body);

    const id = created.entry && created.entry.id;
    r = await request("DELETE", "/api/messages/" + id);
    check("DELETE without token -> 401", r.status === 401, r.status);

    r = await request("DELETE", "/api/messages/" + id, { "X-Admin-Token": ADMIN_TOKEN });
    check("DELETE with valid token -> 200", r.status === 200, r.body);

    let hit429 = false;
    for (let i = 0; i < 4; i++) {
      const rr = await request("POST", "/api/messages", { "Content-Type": "application/json" }, JSON.stringify({ name: "RL", message: "burst" }));
      if (rr.status === 429) { hit429 = true; break; }
    }
    check("Rate limiter triggers 429", hit429, hit429);

    r = await request("GET", "/%E0%A4%A");
    check("Malformed URI -> 400 (no crash)", r.status === 400, r.status);

    r = await request("GET", "/api/unknown-route");
    check("Unknown /api/* -> 404", r.status === 404, r.status);

    // Clean test artifacts from backend/data/messages.json
    if (fs.existsSync(MESSAGES_FILE)) {
      const cleaned = JSON.parse(fs.readFileSync(MESSAGES_FILE, "utf8")).filter((m) => m.name !== "RL" && m.name !== "Tester");
      fs.writeFileSync(MESSAGES_FILE, JSON.stringify(cleaned, null, 2) + "\n");
    }

    const failed = results.filter((x) => !x.ok);
    console.log(`PASS ${results.length - failed.length}/${results.length} tests`);
    for (const f of failed) console.error(`FAIL: ${f.name} -> ${f.detail}`);
    srv.kill("SIGTERM");
    process.exit(failed.length ? 1 : 0);
  } catch (err) {
    console.error(err);
    srv.kill("SIGTERM");
    process.exit(1);
  }
}

run();
