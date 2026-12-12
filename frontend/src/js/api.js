/* ============================================================================
   SEANGLY.EXE — FRONTEND API CLIENT (frontend/src/js/api.js)
   Clean separation between UI controller and backend HTTP endpoints.
   ============================================================================ */

(function () {
  "use strict";

  function isLocalBackend() {
    var host = window.location.hostname;
    return host === "127.0.0.1" || host === "localhost";
  }

  function checkHealth() {
    if (!isLocalBackend()) return Promise.resolve({ ok: true, mode: "static" });
    return fetch("/api/health", { headers: { Accept: "application/json" } })
      .then(function (r) { return r.json(); })
      .catch(function () { return { ok: false }; });
  }

  function getDailyCulture() {
    if (!isLocalBackend()) return Promise.resolve(null);
    return fetch("/api/culture/daily", { headers: { Accept: "application/json" } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }

  function sendMessage(payload, contactEndpoint, ownerEmail) {
    var local = isLocalBackend();
    var endpoint = local
      ? "/api/messages"
      : contactEndpoint || "https://formsubmit.co/ajax/" + ownerEmail;

    var bodyData = local
      ? payload
      : {
          name: payload.name,
          email: payload.email,
          message: payload.message,
          _subject: "New Portfolio Message from " + payload.name,
          _captcha: "false",
          _template: "table"
        };

    return fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify(bodyData)
    })
      .then(function (r) {
        return r.json().catch(function () { return { ok: r.ok }; });
      })
      .then(function (res) {
        var ok = Boolean(res && (res.ok || res.success === "true" || res.success === true));
        return {
          ok: ok,
          isLocal: local,
          message: ok
            ? local
              ? "SENT! SAVED ON SERVER ✓"
              : "SENT TO SEANGLY'S GMAIL ✓"
            : (res && (res.error || res.message)) || "TRY EMAIL BUTTON"
        };
      });
  }

  window.SeanglyAPI = {
    isLocalBackend: isLocalBackend,
    checkHealth: checkHealth,
    getDailyCulture: getDailyCulture,
    sendMessage: sendMessage
  };
})();
