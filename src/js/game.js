/* ============================================================================
   SEANGLY.EXE — INTERACTIVE BLAUGRANA × CAMBODIA GAME CONTROLLER
   - Boot screen sequence (0% -> 100% -> READY!)
   - Real-Face 16-bit Pixel-Art Portrait Converter
   - Typewriter narrative dialogue + Interactive Jump / Scoopy Wheelie
   - Milestone confetti bursts, screen-shake, exhaust/dust puffs & sky vibe toggle
   ============================================================================ */

(function () {
  "use strict";

  var DATA = window.SeanglyStoryData;
  if (!DATA) return;

  var targetX = 0;
  var cameraX = 0;
  var lastCameraX = 0;
  var walkPhase = 0;
  var facing = 1;
  var jumpTimer = 0;
  var shakeTimer = 0;
  var puffTick = 0;
  var activeZoneIdx = 0;
  var vibe = "auto";
  var latteLevel = 65;
  var collectedLattes = {};
  var triggeredAccidents = {};
  var accidentCooldowns = {};
  var celebratedZones = {};
  var lastFrameTime = 0;
  var driveDir = 0;
  var activeProject = null;
  var activeCaseTab = "overview";
  var modalOpen = false;
  var toastTimer = null;
  var typeTimer = null;

  var worldLayer = null;

  function qs(sel, parent) {
    return (parent || document).querySelector(sel);
  }

  function qsa(sel, parent) {
    return Array.prototype.slice.call((parent || document).querySelectorAll(sel));
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(msg) {
    var el = qs("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove("show");
    }, 2300);
  }

  function typeBubble(text) {
    var bText = qs("#bubble-text");
    if (!bText) return;
    if (typeTimer) clearInterval(typeTimer);
    bText.textContent = "";
    var idx = 0;
    typeTimer = setInterval(function () {
      idx += 3;
      bText.textContent = text.slice(0, idx);
      if (idx >= text.length) {
        bText.textContent = text;
        clearInterval(typeTimer);
        typeTimer = null;
      }
    }, 18);
  }

  function triggerJump(heroWorldX, onScoopy) {
    if (jumpTimer <= 0.1) {
      jumpTimer = 1;
      if (window.SeanglySFX) window.SeanglySFX.jump();
      if (window.SeanglyPixelWorld) {
        window.SeanglyPixelWorld.spawnBurst(
          heroWorldX,
          695,
          onScoopy ? "#ffffff" : "#39ff88"
        );
      }
    }
  }

  /* Convert uploaded photo into 16-bit transparent pixel art portrait */
  function initPixelPortrait() {
    var imgs = qsa("img[data-portrait-cutout]");
    if (!imgs.length) return;
    var src = imgs[0].getAttribute("src");
    if (!src) return;

    var loader = new Image();
    loader.onload = function () {
      try {
        var w = loader.naturalWidth;
        var h = loader.naturalHeight;
        if (!w || !h) return;

        var rawCanvas = document.createElement("canvas");
        rawCanvas.width = w;
        rawCanvas.height = h;
        var rawCtx = rawCanvas.getContext("2d");
        rawCtx.drawImage(loader, 0, 0, w, h);
        var imgData = rawCtx.getImageData(0, 0, w, h);
        var d = imgData.data;

        for (var i = 0; i < d.length; i += 4) {
          var r = d[i];
          var g = d[i + 1];
          var b = d[i + 2];
          var blueExcess = b - Math.max(r * 1.32, g * 1.08);
          if (b > 130 && blueExcess > 0) {
            var alphaScale = Math.max(0, 1 - blueExcess / 36);
            d[i + 3] = Math.round(d[i + 3] * alphaScale);
            if (d[i + 3] > 0 && d[i + 3] < 245) {
              d[i + 2] = Math.min(b, Math.round((r + g) * 0.58));
            }
          }
        }
        rawCtx.putImageData(imgData, 0, 0);

        var pw = 44;
        var ph = 50;
        var small = document.createElement("canvas");
        small.width = pw;
        small.height = ph;
        var sCtx = small.getContext("2d");
        sCtx.imageSmoothingEnabled = true;
        sCtx.drawImage(rawCanvas, 0, 0, pw, ph);

        var pData = sCtx.getImageData(0, 0, pw, ph);
        var pd = pData.data;
        for (var j = 0; j < pd.length; j += 4) {
          if (pd[j + 3] < 120) {
            pd[j + 3] = 0;
          } else {
            pd[j + 3] = 255;
            pd[j] = Math.min(255, Math.round(pd[j] / 24) * 24);
            pd[j + 1] = Math.min(255, Math.round(pd[j + 1] / 24) * 24);
            pd[j + 2] = Math.min(255, Math.round(pd[j + 2] / 24) * 24);
          }
        }
        sCtx.putImageData(pData, 0, 0);

        var out = document.createElement("canvas");
        out.width = pw * 5;
        out.height = ph * 5;
        var oCtx = out.getContext("2d");
        oCtx.imageSmoothingEnabled = false;
        oCtx.drawImage(small, 0, 0, out.width, out.height);

        var pixelUrl = out.toDataURL("image/png");
        imgs.forEach(function (el) {
          el.src = pixelUrl;
        });
      } catch (_) {}
    };
    loader.src = src;
  }

  /* Boot Screen Sequence */
  function runBoot() {
    var boot = qs("#boot");
    var fill = qs("#boot-fill");
    var pct = qs("#boot-pct");
    var stateEl = qs("#boot-state");
    if (!boot) return;

    var progress = 0;
    var finished = false;

    function finishBoot() {
      if (finished) return;
      finished = true;
      if (fill) fill.style.width = "100%";
      if (pct) pct.textContent = "100%";
      if (stateEl) {
        stateEl.textContent = "READY!";
        stateEl.className = "boot-ready";
      }
      boot.classList.add("ready");
      setTimeout(function () {
        boot.classList.add("done");
        setTimeout(function () {
          if (boot.parentNode) boot.parentNode.removeChild(boot);
        }, 340);
      }, 360);
    }

    var timer = setInterval(function () {
      progress += 14;
      if (progress >= 100) {
        clearInterval(timer);
        finishBoot();
      } else {
        if (fill) fill.style.width = progress + "%";
        if (pct) pct.textContent = progress + "%";
      }
    }, 95);

    boot.addEventListener("click", function () {
      clearInterval(timer);
      finishBoot();
    });
  }

  function buildHudNodes() {
    var container = qs("#level-nodes");
    if (!container) return;

    container.innerHTML = DATA.zones
      .map(function (z, idx) {
        return (
          '<button type="button" class="node' +
          (idx === 0 ? " current" : "") +
          '" data-zone-idx="' +
          idx +
          '" data-title="' +
          escapeHtml(z.title) +
          '">' +
          escapeHtml(z.code) +
          "</button>"
        );
      })
      .join("");

    qsa(".node", container).forEach(function (btn) {
      btn.addEventListener("click", function () {
        jumpToZone(Number(btn.getAttribute("data-zone-idx")));
      });
    });
  }

  function getScale() {
    var h = window.innerHeight;
    var w = window.innerWidth;
    var byH = h / DATA.VIRTUAL_H;
    var byW = w < 640 ? w / 720 : w / 1180;
    return Math.max(0.42, Math.min(1.12, Math.min(byH, byW)));
  }

  function getMaxCameraX(scale) {
    var viewWorldW = window.innerWidth / scale;
    return Math.max(14850, DATA.WORLD_WIDTH - viewWorldW);
  }

  function getStageMode(heroWorldX) {
    if (heroWorldX < 2650) return "baby";
    if (heroWorldX < 4620) return "kid";
    if (heroWorldX < 6250) return "scoopy-hs";
    if (heroWorldX < 9650) return "scoopy-ais";
    if (heroWorldX < 11650) return "scoopy-barca";
    if (heroWorldX < 14650) return "walk-barca";
    return "sleeping";
  }

  function getAgeLabel(mode) {
    if (mode === "baby") return "AGE 1-2 · CRAWLING";
    if (mode === "kid") return "AGE 3-11 · KOMRU & FOOTBALL";
    if (mode === "scoopy-hs") return "AGE 12-14 · SCOOPY RIGHT LANE";
    if (mode === "scoopy-ais") return "AGE 15-18 · TOUL KORK";
    if (mode === "scoopy-barca") return "AGE 19 · BARCA + ITC";
    if (mode === "walk-barca") return "AGE 19 · SOFT ENG";
    return "AGE 19 · SLEEPING (Z z Z)";
  }

  function jumpToZone(idx) {
    var z = DATA.zones[idx];
    if (!z) return;
    if (window.SeanglySFX) window.SeanglySFX.click();
    var scale = getScale();
    var desired = idx === DATA.zones.length - 1 ? 14600 : z.x;
    targetX = Math.min(getMaxCameraX(scale), desired);
  }

  /* Build Interactive World Elements inside #world-layer */
  function buildWorldElements() {
    worldLayer = qs("#world-layer");
    if (!worldLayer) return;

    var p = DATA.profile;

    // 1. Zone 00 Hero Card + Pixelated Portrait + Blaugrana Identity
    var heroHtml =
      '<div class="w hero-block interactive" style="left:60px;top:98px;">' +
      "<div>" +
      '<div class="eyebrow">PLAYER 1 · SEANGLY.EXE · BLAUGRANA EDITION</div>' +
      '<h1 class="hero-name">SOY SEANGLY</h1>' +
      '<div class="hero-sub">YEAR 2 COMPUTER SCIENCE (SOFTWARE ENGINEERING) · AT ITC</div>' +
      '<p class="hero-tag">Youngest sibling from Kampong Kdei -> Software Engineering at ITC. Football, friends, solo focus &amp; iced lattes.</p>' +
      '<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">' +
      '<button type="button" class="btn amber" data-open-skills>INSPECT SKILLS &amp; WORK ▶</button>' +
      '<a class="btn blue" href="' + escapeHtml(p.github) + '" target="_blank" rel="noopener noreferrer">GITHUB ↗</a>' +
      "</div>" +
      '<div class="hero-stats">' +
      '<div class="stat" style="--c:#39ff88;"><b>AGE 19</b><span>30 Aug 2007</span></div>' +
      '<div class="stat" style="--c:#ffc23d;"><b>AT ITC</b><span>First Code @ Uni</span></div>' +
      '<div class="stat" style="--c:#4fd6ff;"><b>ACE &amp; AIS</b><span>Graduated 2025</span></div>' +
      '<div class="stat" style="--c:#ff8bd8;"><b>SOFTWARE</b><span>Engineering Y2</span></div>' +
      "</div>" +
      "</div>" +
      '<div class="hero-portrait-card">' +
      '<div class="hero-portrait-box">' +
      '<img src="' +
      escapeHtml(p.portrait) +
      '" data-portrait-cutout alt="Pixelated Portrait of Soy Seangly" />' +
      "</div>" +
      '<div class="hero-portrait-cap">PIXEL PORTRAIT · LVL 19</div>' +
      '<div class="hero-portrait-kh" lang="km">' +
      escapeHtml(p.khmerName) +
      "</div>" +
      "</div>" +
      "</div>";

    // 2. Concise Landmark Signs (100% English)
    var signsHtml = [
      '<div class="w sign gold" style="left:1680px;top:350px;">CH.01 · FIRST STEPS<small>Kampong Kdei 2 · Youngest Sibling</small></div>',
      '<div class="w sign green" style="left:3200px;top:335px;">CH.02 · HUN SEN KOMRU<small>Age 3-11 Primary &amp; Football</small></div>',
      '<div class="w sign cyan" style="left:4800px;top:295px;">CH.03 · KAMPONG KDEI HS<small>Grades 7-9 · Right-Lane Scoopy</small></div>',
      '<div class="w sign pink" style="left:6440px;top:295px;">CH.04 · 10 JAN 1979 &amp; ACE<small>Grade 10 Siem Reap · Tourists</small></div>',
      '<div class="w sign gold" style="left:8140px;top:295px;">CH.05 · AIS &amp; ACE TOUL KORK<small>Phnom Penh · Class of 2025</small></div>',
      '<div class="w sign green" style="left:9920px;top:275px;">CH.06 · STUDYING AT ITC<small>First Code @ Uni · Software Eng Y2</small></div>',
      '<div class="w sign cyan" style="left:11700px;top:270px;">ENGINEERING WORKSHOP · CLICK ANY LAB</div>'
    ].join("");

    // 3. Floating Code Glyphs ONLY over ITC University
    var glyphs = [
      { txt: "hello_world.c", x: 10180, y: 495, d: "0s" },
      { txt: "def solve():", x: 10460, y: 470, d: "0.7s" },
      { txt: "SELECT * FROM", x: 10760, y: 500, d: "1.3s" }
    ];
    var glyphsHtml = glyphs
      .map(function (g) {
        return (
          '<div class="w" style="left:' +
          g.x +
          "px;top:" +
          g.y +
          'px;font-family:var(--pixel);font-size:11px;color:#39ff88;text-shadow:2px 2px 0 #0b0812;animation:float 1.8s steps(2) infinite;animation-delay:' +
          g.d +
          ';">' +
          escapeHtml(g.txt) +
          "</div>"
        );
      })
      .join("");

    // 4. Projects Street Shopfronts
    var shopsHtml = DATA.projects
      .map(function (proj) {
        return (
          '<article class="w shop-card interactive" data-shop-x="' +
          proj.x +
          '" style="left:' +
          proj.x +
          "px;top:370px;--c:" +
          proj.color +
          ';">' +
          '<div class="shop-badge">' +
          escapeHtml(proj.badge) +
          "</div>" +
          '<div class="shop-title">' +
          escapeHtml(proj.shortTitle) +
          "</div>" +
          '<p class="shop-blurb">' +
          escapeHtml(proj.blurb) +
          "</p>" +
          '<button type="button" class="shop-btn" data-open-proj="' +
          escapeHtml(proj.id) +
          '">INSPECT CODE ▶</button>' +
          "</article>"
        );
      })
      .join("");

    // 7. The Arsenal Panel
    var arsenalCatsHtml = DATA.arsenal
      .map(function (cat) {
        var chips = cat.items
          .map(function (item) {
            return '<span class="chip" style="--c:' + cat.color + ';">' + escapeHtml(item) + "</span>";
          })
          .join("");
        return (
          '<div><div class="ars-cat-name" style="--c:' +
          cat.color +
          ';">' +
          escapeHtml(cat.name) +
          '</div><div class="ars-items">' +
          chips +
          "</div></div>"
        );
      })
      .join("");

    var arsenalHtml =
      '<section class="w arsenal-panel interactive" id="arsenal-panel" style="left:13340px;top:155px;">' +
      '<div class="ars-head"><span>ARSENAL // SOFTWARE ENGINEERING LOADOUT</span><span class="ars-count" id="ars-count">EQUIPPING...</span></div>' +
      '<div class="ars-grid">' +
      arsenalCatsHtml +
      "</div></section>";

    // 6. Zone 08: Connect + Quick Message Card beside the Phnom Penh Rental Room
    var finalHtml =
      '<div class="w connect-stage interactive" style="left:15115px;top:248px;">' +
      '<section class="press-start">' +
      '<div class="ps-eyebrow">FINAL CHAPTER · PHNOM PENH RENTAL ROOM</div>' +
      '<div class="ps-title">CONNECT WITH<br/>SOY SEANGLY</div>' +
      '<p class="ps-body">Open-minded Software Engineering student at ITC. Leave a message or reach out directly.</p>' +
      '<div class="contact-info-list">' +
      '<div>EMAIL: <a href="mailto:' +
      escapeHtml(p.email) +
      '">' +
      escapeHtml(p.email) +
      "</a></div>" +
      '<div>PHONE: <a href="tel:0888937379">0888937379</a> / <a href="tel:081813484">081813484</a></div>' +
      '<div>GITHUB: <a href="' +
      escapeHtml(p.github) +
      '" target="_blank" rel="noopener noreferrer">github.com/seangly33</a></div>' +
      "</div>" +
      '<form class="msg-form" id="contact-form">' +
      '<input type="text" name="_honey" tabindex="-1" autocomplete="off" style="display:none;" aria-hidden="true" />' +
      '<div class="msg-row">' +
      '<input class="msg-input" name="name" type="text" placeholder="Your name" required maxlength="80" />' +
      '<input class="msg-input" name="email" type="email" placeholder="Email (optional)" maxlength="120" />' +
      "</div>" +
      '<input class="msg-input" name="message" type="text" placeholder="Say hi or pitch a project..." required maxlength="500" />' +
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">' +
      '<button type="submit" class="btn green">SEND MESSAGE ▶</button>' +
      '<span class="msg-status" id="msg-status"></span>' +
      "</div>" +
      "</form>" +
      '<div class="ps-buttons">' +
      '<button type="button" class="btn amber" id="btn-copy-email">COPY EMAIL</button>' +
      '<a class="btn blue" href="' +
      escapeHtml(p.github) +
      '" target="_blank" rel="noopener noreferrer">GITHUB ↗</a>' +
      '<button type="button" class="btn dark" id="btn-replay">↻ REPLAY</button>' +
      "</div></section></div>";

    worldLayer.innerHTML =
      heroHtml + signsHtml + glyphsHtml + shopsHtml + arsenalHtml + finalHtml;

    var lastSubmitAt = 0;
    var contactForm = qs("#contact-form", worldLayer);
    if (contactForm) {
      contactForm.addEventListener("submit", function (e) {
        e.preventDefault();
        var statusEl = qs("#msg-status", contactForm);
        var submitBtn = qs('button[type="submit"]', contactForm);
        var fd = new FormData(contactForm);

        // Anti-spam honeypot check
        if (String(fd.get("_honey") || "").trim().length > 0) {
          contactForm.reset();
          return;
        }
        // Client-side 15-second rate-limit cooldown
        var nowMs = Date.now();
        if (nowMs - lastSubmitAt < 15000) {
          if (statusEl) statusEl.textContent = "WAIT 15s BEFORE SENDING AGAIN";
          return;
        }
        lastSubmitAt = nowMs;

        var payload = {
          name: String(fd.get("name") || "").replace(/[<>]/g, "").trim(),
          email: String(fd.get("email") || "").replace(/[<>]/g, "").trim() || "visitor@seangly.portfolio",
          message: String(fd.get("message") || "").replace(/[<>]/g, "").trim()
        };
        if (statusEl) statusEl.textContent = "SENDING...";
        if (submitBtn) submitBtn.disabled = true;

        var isLocal =
          window.location.hostname === "127.0.0.1" || window.location.hostname === "localhost";
        var endpoint = isLocal
          ? "/api/messages"
          : p.contactEndpoint || "https://formsubmit.co/ajax/" + p.email;
        var bodyData = isLocal
          ? payload
          : {
              name: payload.name,
              email: payload.email,
              message: payload.message,
              _subject: "New Portfolio Message from " + payload.name,
              _captcha: "false",
              _template: "table"
            };

        fetch(endpoint, {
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
            if (ok) {
              if (statusEl) {
                statusEl.textContent = isLocal
                  ? "SENT! SAVED ON SERVER ✓"
                  : "SENT TO SEANGLY'S GMAIL ✓";
              }
              contactForm.reset();
              if (window.SeanglySFX) window.SeanglySFX.coin();
              showToast("MESSAGE SENT TO SEANGLY!");
            } else {
              if (statusEl) statusEl.textContent = (res && res.message) || "TRY EMAIL BUTTON";
            }
          })
          .catch(function () {
            if (statusEl) statusEl.textContent = "NETWORK ERROR — USE EMAIL";
          })
          .finally(function () {
            if (submitBtn) submitBtn.disabled = false;
          });
      });
    }

    qsa("[data-open-skills]", worldLayer).forEach(function (btn) {
      btn.addEventListener("click", openSkillsModal);
    });

    qsa("[data-open-proj]", worldLayer).forEach(function (btn) {
      btn.addEventListener("click", function () {
        openCaseModal(btn.getAttribute("data-open-proj"));
      });
    });

    var copyBtn = qs("#btn-copy-email", worldLayer);
    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        if (window.SeanglySFX) window.SeanglySFX.click();
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(p.email).then(
            function () { showToast("COPIED: " + p.email); },
            function () { showToast("EMAIL: " + p.email); }
          );
        } else {
          showToast("EMAIL: " + p.email);
        }
      });
    }

    var replayBtn = qs("#btn-replay", worldLayer);
    if (replayBtn) {
      replayBtn.addEventListener("click", function () {
        if (window.SeanglySFX) window.SeanglySFX.levelUp();
        targetX = 0;
      });
    }
  }

  /* Case Study Modal */
  function renderCaseContent() {
    var content = qs("#case-content");
    if (!content || !activeProject) return;

    qsa(".case-tab").forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === activeCaseTab);
    });

    if (activeCaseTab === "overview") {
      var stats = activeProject.metrics
        .map(function (m) {
          return (
            '<div class="stat" style="--c:' +
            activeProject.color +
            ';"><b>' +
            escapeHtml(m.value) +
            "</b><span>" +
            escapeHtml(m.label) +
            "</span></div>"
          );
        })
        .join("");
      content.innerHTML =
        '<p class="case-text">' +
        escapeHtml(activeProject.summary) +
        "</p>" +
        '<div class="hero-stats" style="grid-template-columns:repeat(3,1fr);margin-top:4px;">' +
        stats +
        "</div>";
    } else if (activeCaseTab === "architecture") {
      content.innerHTML =
        '<p class="case-text">' +
        escapeHtml(activeProject.architecture) +
        "</p>" +
        '<pre class="case-code"><code>' +
        escapeHtml(activeProject.snippet) +
        "</code></pre>";
    } else {
      content.innerHTML =
        '<p class="case-text">' +
        escapeHtml(activeProject.engineering) +
        "</p>";
    }
  }

  function openCaseModal(id) {
    var proj = null;
    for (var i = 0; i < DATA.projects.length; i++) {
      if (DATA.projects[i].id === id) {
        proj = DATA.projects[i];
        break;
      }
    }
    if (!proj) return;
    if (window.SeanglySFX) window.SeanglySFX.click();

    activeProject = proj;
    activeCaseTab = "overview";
    qs("#case-sub").textContent = proj.role + " · " + proj.year + " · " + proj.category;
    qs("#case-title").textContent = proj.title;
    renderCaseContent();

    modalOpen = true;
    qs("#case-modal").classList.add("open");
  }

  function closeCaseModal() {
    modalOpen = false;
    qs("#case-modal").classList.remove("open");
  }

  function updateLatteUI() {
    var val = Math.max(5, Math.min(100, Math.round(latteLevel)));
    var fill = qs("#latte-fill");
    var pct = qs("#latte-pct");
    if (fill) fill.style.width = val + "%";
    if (pct) pct.textContent = val + "%";
  }

  function openSkillsModal() {
    var body = qs("#skills-modal-body");
    var modal = qs("#skills-modal");
    if (!body || !modal || !DATA.skillShowcase) return;
    if (window.SeanglySFX) window.SeanglySFX.click();

    var pillsHtml = DATA.skillShowcase.highlights
      .map(function (h) {
        return '<span class="skills-pill">' + escapeHtml(h) + "</span>";
      })
      .join("");

    var tracksHtml = DATA.skillShowcase.tracks
      .map(function (tr) {
        return (
          '<div class="skill-card" style="--c:' +
          tr.color +
          ';">' +
          '<div class="skill-card-head"><span>' +
          escapeHtml(tr.name) +
          '</span><span style="color:' +
          tr.color +
          ';">' +
          tr.pct +
          "%</span></div>" +
          '<div class="skill-bar-track"><div class="skill-bar-fill" style="width:' +
          tr.pct +
          '%;"></div></div>' +
          '<div class="skill-tags">' +
          escapeHtml(tr.tags.join(" · ")) +
          "</div></div>"
        );
      })
      .join("");

    var projsHtml = DATA.projects
      .map(function (pr) {
        return (
          '<button type="button" class="mini-proj-card" style="--c:' +
          pr.color +
          ';" data-modal-proj="' +
          escapeHtml(pr.id) +
          '">' +
          '<span style="font-family:var(--pixel);font-size:7.5px;color:' +
          pr.color +
          ';">' +
          escapeHtml(pr.badge) +
          "</span>" +
          "<b>" +
          escapeHtml(pr.shortTitle) +
          " ▶</b>" +
          "<span>" +
          escapeHtml(pr.blurb) +
          "</span></button>"
        );
      })
      .join("");

    var p = DATA.profile;
    body.innerHTML =
      '<div class="skills-pills">' +
      pillsHtml +
      "</div>" +
      '<div class="skills-grid">' +
      tracksHtml +
      "</div>" +
      '<div style="font-family:var(--pixel);font-size:9px;color:var(--cyan);margin-top:4px;">SHIPPED ENGINEERING WORK (CLICK TO INSPECT CODE)</div>' +
      '<div class="mini-proj-grid">' +
      projsHtml +
      "</div>" +
      '<div id="culture-banner" style="padding:10px 12px;background:#17103a;border:3px solid #f59e0b;font-family:var(--body);font-size:13px;color:#fef3c7;">' +
      '<div style="font-family:var(--pixel);font-size:8px;color:#fbbf24;margin-bottom:5px;">KHMER CULTURAL HERITAGE · RONEAT EK &amp; CHAPEI</div>' +
      '<div id="culture-proverb">“Slowly, slowly, you reach the destination — patience builds mastery.”</div>' +
      "</div>" +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;padding-top:8px;border-top:3px dashed #3a3470;">' +
      '<span style="font-family:var(--mono);font-size:12px;color:#cbd5e1;">' +
      escapeHtml(p.email) +
      " · 0888937379 / 081813484</span>" +
      '<div style="display:flex;gap:8px;">' +
      '<a class="btn blue" href="' +
      escapeHtml(p.github) +
      '" target="_blank" rel="noopener noreferrer">GITHUB ↗</a>' +
      '<a class="btn green" href="mailto:' +
      escapeHtml(p.email) +
      '">HIRE / CONTACT</a>' +
      "</div></div>";

    qsa("[data-modal-proj]", body).forEach(function (btn) {
      btn.addEventListener("click", function () {
        var pid = btn.getAttribute("data-modal-proj");
        closeSkillsModal();
        openCaseModal(pid);
      });
    });

    // Live-fetch Khmer cultural proverb from server /api/culture (graceful fallback on static hosts)
    if (window.location.hostname === "127.0.0.1" || window.location.hostname === "localhost") {
      fetch("/api/culture/daily")
        .then(function (r) { return r.json(); })
        .then(function (res) {
          var provEl = qs("#culture-proverb", body);
          if (provEl && res && res.ok && res.proverb) {
            var inst = res.instrument ? " · Instrument: " + res.instrument.name : "";
            provEl.textContent = "“" + res.proverb + "”" + inst;
          }
        })
        .catch(function () {});
    }

    modalOpen = true;
    modal.classList.add("open");
  }

  function closeSkillsModal() {
    var modal = qs("#skills-modal");
    if (modal) modal.classList.remove("open");
    modalOpen = false;
  }

  function initControls() {
    window.addEventListener(
      "wheel",
      function (e) {
        if (modalOpen) return;
        e.preventDefault();
        var delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
        var scale = getScale();
        targetX = Math.max(0, Math.min(getMaxCameraX(scale), targetX + delta * 1.45));
      },
      { passive: false }
    );

    var touchStartX = 0;
    var touchStartY = 0;
    window.addEventListener(
      "touchstart",
      function (e) {
        if (modalOpen || !e.touches.length) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      },
      { passive: true }
    );

    window.addEventListener(
      "touchmove",
      function (e) {
        if (modalOpen || !e.touches.length) return;
        var dx = touchStartX - e.touches[0].clientX;
        var dy = touchStartY - e.touches[0].clientY;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
        var delta = Math.abs(dy) >= Math.abs(dx) ? dy : dx;
        var scale = getScale();
        targetX = Math.max(0, Math.min(getMaxCameraX(scale), targetX + delta * 2.1));
      },
      { passive: true }
    );

    window.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        closeCaseModal();
        closeSkillsModal();
        return;
      }
      if (modalOpen) return;
      var scale = getScale();
      var maxCam = getMaxCameraX(scale);
      var heroScreenX = Math.round(window.innerWidth * (window.innerWidth < 720 ? 0.16 : 0.2));
      var heroWorldX = cameraX + heroScreenX / scale;
      var onScoopy = getStageMode(heroWorldX).indexOf("scoopy") === 0;

      if (e.key === " ") {
        e.preventDefault();
        triggerJump(heroWorldX, onScoopy);
      } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        targetX = Math.min(maxCam, targetX + 340);
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        targetX = Math.max(0, targetX - 340);
      } else if (e.key === "Home") {
        e.preventDefault();
        targetX = 0;
      } else if (e.key === "End") {
        e.preventDefault();
        targetX = maxCam;
      }
    });

    // Click empty stage to trigger jump / Scoopy wheelie
    var stageEl = qs("#stage");
    if (stageEl) {
      stageEl.addEventListener("click", function (e) {
        if (modalOpen) return;
        if (e.target.closest("button, a, .interactive")) return;
        var scale = getScale();
        var heroScreenX = Math.round(window.innerWidth * (window.innerWidth < 720 ? 0.16 : 0.2));
        var heroWorldX = cameraX + heroScreenX / scale;
        var onScoopy = heroWorldX >= 4750 && heroWorldX < 11550;
        triggerJump(heroWorldX, onScoopy);
      });
    }

    var skipBtn = qs("#btn-skip-end");
    if (skipBtn) {
      skipBtn.addEventListener("click", function () {
        jumpToZone(DATA.zones.length - 1);
      });
    }

    // On-screen mobile touch controls (◀, JUMP, ▶)
    function bindHold(btn, dir) {
      if (!btn) return;
      var start = function (e) { e.preventDefault(); driveDir = dir; };
      var stop = function () { if (driveDir === dir) driveDir = 0; };
      btn.addEventListener("touchstart", start, { passive: false });
      btn.addEventListener("touchend", stop);
      btn.addEventListener("touchcancel", stop);
      btn.addEventListener("mousedown", start);
      window.addEventListener("mouseup", stop);
    }
    bindHold(qs("#btn-drive-left"), -1);
    bindHold(qs("#btn-drive-right"), 1);
    var mJump = qs("#btn-drive-jump");
    if (mJump) {
      mJump.addEventListener("click", function () {
        var scale = getScale();
        var heroScreenX = Math.round(window.innerWidth * (window.innerWidth < 720 ? 0.16 : 0.2));
        var heroWorldX = cameraX + heroScreenX / scale;
        triggerJump(heroWorldX, heroWorldX >= 4620 && heroWorldX < 11650);
      });
    }

    var vibeBtn = qs("#btn-vibe");
    if (vibeBtn) {
      vibeBtn.addEventListener("click", function () {
        if (window.SeanglySFX) window.SeanglySFX.click();
        vibe = vibe === "auto" ? "day" : vibe === "day" ? "night" : "auto";
        vibeBtn.textContent = vibe === "auto" ? "AUTO SKY" : vibe === "day" ? "DAY" : "NIGHT";
        vibeBtn.classList.toggle("on", vibe !== "night");
        var label =
          vibe === "auto"
            ? "AUTO (SUNRISE -> NIGHT)"
            : vibe === "day"
              ? "CAMBODIA DAYLIGHT"
              : "PHNOM PENH NIGHT";
        showToast("SKY MODE: " + label);
      });
    }

    var musicBtn = qs("#btn-music");
    if (musicBtn) {
      musicBtn.addEventListener("click", function () {
        if (!window.SeanglySFX || !window.SeanglySFX.toggleMusic) return;
        var playing = window.SeanglySFX.toggleMusic();
        musicBtn.textContent = playing ? "♪ KHMER ON" : "♪ KHMER";
        musicBtn.classList.toggle("on", playing);
        musicBtn.setAttribute("aria-pressed", String(playing));
        showToast(playing ? "KHMER PINPEAT MUSIC: ON" : "KHMER MUSIC: MUTED");
      });
    }

    var sfxBtn = qs("#btn-sfx");
    if (sfxBtn) {
      sfxBtn.addEventListener("click", function () {
        if (!window.SeanglySFX) return;
        var on = window.SeanglySFX.toggle();
        sfxBtn.textContent = "SFX: " + (on ? "ON" : "OFF");
        sfxBtn.classList.toggle("on", on);
        sfxBtn.setAttribute("aria-pressed", String(on));
        showToast("8-BIT SFX: " + (on ? "ON" : "MUTED"));
      });
    }

    var skillsBtn = qs("#btn-skills");
    if (skillsBtn) {
      skillsBtn.addEventListener("click", openSkillsModal);
    }

    var skillsClose = qs("#skills-close");
    var skillsModalEl = qs("#skills-modal");
    if (skillsClose) skillsClose.addEventListener("click", closeSkillsModal);
    if (skillsModalEl) {
      skillsModalEl.addEventListener("click", function (e) {
        if (e.target === skillsModalEl) closeSkillsModal();
      });
    }

    var closeBtn = qs("#case-close");
    var modalEl = qs("#case-modal");
    if (closeBtn) closeBtn.addEventListener("click", closeCaseModal);
    if (modalEl) {
      modalEl.addEventListener("click", function (e) {
        if (e.target === modalEl) closeCaseModal();
      });
    }
    qsa(".case-tab").forEach(function (tab) {
      tab.addEventListener("click", function () {
        if (window.SeanglySFX) window.SeanglySFX.click();
        activeCaseTab = tab.getAttribute("data-tab");
        renderCaseContent();
      });
    });
  }

  /* True 120fps Delta-Time Normalized Loop */
  function tick(now) {
    var dt = lastFrameTime ? Math.min(0.05, Math.max(0.004, (now - lastFrameTime) / 1000)) : 0.0167;
    lastFrameTime = now;
    var step60 = dt * 60;

    var scale = getScale();
    var maxCam = getMaxCameraX(scale);
    if (driveDir !== 0 && !modalOpen) {
      targetX += driveDir * 560 * dt;
    }
    targetX = Math.max(0, Math.min(maxCam, targetX));

    // Frame-rate independent exponential smoothing (silky at 120Hz & 60Hz)
    var follow = 1 - Math.exp(-9.5 * dt);
    cameraX += (targetX - cameraX) * follow;
    if (Math.abs(targetX - cameraX) < 0.2) cameraX = targetX;

    var vx = (cameraX - lastCameraX) / Math.max(0.25, step60);
    lastCameraX = cameraX;

    var heroScreenX = Math.round(window.innerWidth * (window.innerWidth < 720 ? 0.16 : 0.2));
    var heroWorldX = cameraX + heroScreenX / scale;
    var stageMode = getStageMode(heroWorldX);
    var onScoopy = stageMode.indexOf("scoopy") === 0;

    if (Math.abs(vx) > 0.25) {
      facing = vx >= 0 ? 1 : -1;
      walkPhase += Math.abs(vx) * 0.045 * step60;
      puffTick += step60;
      if (puffTick >= 6 && stageMode !== "sleeping" && window.SeanglyPixelWorld) {
        puffTick = 0;
        var puffCol = onScoopy
          ? "rgba(255,255,255,0.75)"
          : heroWorldX < 3820
            ? "rgba(196,114,72,0.75)"
            : "rgba(203,213,225,0.6)";
        window.SeanglyPixelWorld.spawnPuff(
          heroWorldX - facing * (onScoopy ? 44 : 10),
          onScoopy ? 748 : 732,
          puffCol
        );
      }
    } else {
      walkPhase = 0;
    }

    var ageBadge = qs("#age-badge");
    if (ageBadge) {
      var expectedBadge = getAgeLabel(stageMode);
      if (ageBadge.textContent !== expectedBadge) ageBadge.textContent = expectedBadge;
    }

    if (jumpTimer > 0) jumpTimer = Math.max(0, jumpTimer - 0.052 * step60);
    var jumpOffset = Math.sin(jumpTimer * Math.PI) * 38;

    if (shakeTimer > 0) {
      shakeTimer = Math.max(0, shakeTimer - 0.08 * step60);
      var jx = (Math.random() - 0.5) * 9 * shakeTimer;
      var jy = (Math.random() - 0.5) * 9 * shakeTimer;
      document.documentElement.style.setProperty("--jx", jx.toFixed(1) + "px");
      document.documentElement.style.setProperty("--jy", jy.toFixed(1) + "px");
    } else {
      document.documentElement.style.setProperty("--jx", "0px");
      document.documentElement.style.setProperty("--jy", "0px");
    }

    var groundScreenY = Math.round(window.innerHeight * 0.78);
    var worldTop = groundScreenY - DATA.GROUND_Y * scale;

    document.documentElement.style.setProperty("--s", scale.toFixed(4));
    document.documentElement.style.setProperty("--wt", worldTop.toFixed(1) + "px");

    var heroOpacity = Math.max(0, 1 - cameraX / 480);
    document.documentElement.style.setProperty("--hero", heroOpacity.toFixed(3));

    if (worldLayer) {
      worldLayer.style.transform =
        "translate3d(" + (-cameraX * scale).toFixed(1) + "px, 0, 0) scale(" + scale.toFixed(4) + ")";
    }

    if (window.SeanglyPixelWorld) {
      window.SeanglyPixelWorld.render({
        cameraX: cameraX,
        scale: scale,
        groundScreenY: groundScreenY,
        zones: DATA.zones,
        npcs: DATA.npcs,
        lattePickups: DATA.lattePickups,
        collectedLattes: collectedLattes,
        accidents: DATA.accidents,
        triggeredAccidents: triggeredAccidents,
        heroScreenX: heroScreenX,
        heroWorldX: heroWorldX,
        stageMode: stageMode,
        walkPhase: walkPhase,
        facing: facing,
        jumpOffset: jumpOffset,
        onScoopy: onScoopy,
        speed: vx,
        vibe: vibe,
        dt: dt,
        now: now
      });
    }

    var pct = Math.round((cameraX / Math.max(1, maxCam)) * 100);
    var fillEl = qs("#scroll-fill");
    var pctEl = qs("#scroll-pct");
    if (fillEl) fillEl.style.width = pct + "%";
    if (pctEl) pctEl.textContent = "SCROLL " + pct + "%";

    var newZone = 0;
    for (var z = 0; z < DATA.zones.length; z++) {
      if (heroWorldX >= DATA.zones[z].x - 160) {
        newZone = z;
      }
    }

    if (newZone !== activeZoneIdx) {
      activeZoneIdx = newZone;
      jumpTimer = 1;

      var zone = DATA.zones[newZone];
      document.documentElement.style.setProperty("--accent", zone.accent);

      var ccLevel = qs("#cc-level");
      var ccTitle = qs("#cc-title");
      if (ccLevel) ccLevel.textContent = zone.era + " · " + zone.shortName;
      if (ccTitle) ccTitle.textContent = zone.title;

      var bubble = qs("#story-bubble");
      var bEra = qs("#bubble-era");
      var bMood = qs("#bubble-mood");
      if (bubble && bEra && bMood) {
        if (zone.bubble) {
          bubble.style.setProperty("--neon", zone.accent);
          bEra.textContent = zone.era;
          bMood.textContent = zone.mood;
          typeBubble(zone.bubble);
          bubble.classList.add("show");
        } else {
          bubble.classList.remove("show");
        }
      }

      qsa("#level-nodes .node").forEach(function (btn, idx) {
        btn.classList.toggle("current", idx === newZone);
        btn.classList.toggle("passed", idx < newZone);
      });

      // Milestone Celebration Effects!
      if ((newZone === 3 || newZone === 5 || newZone === 6 || newZone === 8) && !celebratedZones[newZone]) {
        celebratedZones[newZone] = true;
        shakeTimer = 1;
        if (window.SeanglySFX) window.SeanglySFX.celebrate();
        if (window.SeanglyPixelWorld) {
          window.SeanglyPixelWorld.spawnConfetti(heroWorldX, 620);
          var popLabel =
            newZone === 3
              ? "WHITE SCOOPY UNLOCKED!"
              : newZone === 5
                ? "AIS & ACE TOUL KORK 2025!"
                : newZone === 6
                  ? "FIRST CODE AT ITC!"
                  : "SWEET DREAMS IN PHNOM PENH!";
          window.SeanglyPixelWorld.spawnTextPopup(heroWorldX, 535, popLabel, zone.accent);
        }
      } else if (window.SeanglySFX && newZone > 0) {
        window.SeanglySFX.levelUp();
      }
    }

    // Gentle Iced Latte sip drain while riding (dt-normalized for 120fps)
    if (Math.abs(vx) > 0.45 && latteLevel > 18) {
      latteLevel = Math.max(18, latteLevel - 0.012 * step60);
      updateLatteUI();
    }

    // Collectible Iced Latte Pickups
    if (DATA.lattePickups) {
      for (var c = 0; c < DATA.lattePickups.length; c++) {
        var cup = DATA.lattePickups[c];
        if (!collectedLattes[cup.id] && Math.abs(heroWorldX - cup.x) < 120) {
          collectedLattes[cup.id] = true;
          latteLevel = Math.min(100, latteLevel + cup.boost);
          updateLatteUI();
          if (window.SeanglyPixelWorld) {
            window.SeanglyPixelWorld.spawnBurst(cup.x, cup.y, "#fbbf24");
            window.SeanglyPixelWorld.spawnTextPopup(cup.x, cup.y - 32, "ICED LATTE +" + cup.boost + "%!", "#ffc23d");
          }
          if (window.SeanglySFX) window.SeanglySFX.sip();
          showToast("ICED LATTE BOOST! +" + cup.boost + "%");
        }
      }
    }

    // Playful Street Accidents & Road Hazards
    if (DATA.accidents) {
      for (var a = 0; a < DATA.accidents.length; a++) {
        var acc = DATA.accidents[a];
        if (Math.abs(heroWorldX - acc.x) < 75 && (!accidentCooldowns[acc.id] || now > accidentCooldowns[acc.id])) {
          accidentCooldowns[acc.id] = now + 2800;
          triggeredAccidents[acc.id] = true;
          if (jumpTimer >= 0.25 && acc.type !== "bug") {
            latteLevel = Math.min(100, latteLevel + 5);
            updateLatteUI();
            if (window.SeanglySFX) window.SeanglySFX.coin();
            if (window.SeanglyPixelWorld) {
              window.SeanglyPixelWorld.spawnBurst(acc.x, 680, "#39ff88");
              window.SeanglyPixelWorld.spawnTextPopup(acc.x, 610, "NICE DODGE! +5%", "#39ff88");
            }
          } else {
            shakeTimer = 0.85;
            jumpTimer = Math.max(jumpTimer, 0.62);
            if (acc.spill) {
              latteLevel = Math.max(12, latteLevel - acc.spill);
              updateLatteUI();
            }
            if (window.SeanglySFX) {
              if (acc.type === "bug") window.SeanglySFX.coin();
              else window.SeanglySFX.bump();
            }
            if (window.SeanglyPixelWorld) {
              window.SeanglyPixelWorld.spawnBurst(acc.x, 695, acc.color);
              window.SeanglyPixelWorld.spawnTextPopup(acc.x, 600, acc.label, acc.color);
            }
            showToast(acc.label);
          }
        }
      }
    }

    qsa(".shop-card", worldLayer).forEach(function (card) {
      var sx = Number(card.getAttribute("data-shop-x"));
      card.classList.toggle("lit", Math.abs(heroWorldX - (sx + 160)) < 360);
    });

    var arsChips = qsa("#arsenal-panel .chip", worldLayer);
    var arsCount = qs("#ars-count", worldLayer);
    if (arsChips.length) {
      var arsProgress = Math.max(0, Math.min(1, (heroWorldX - 13150) / 850));
      var litTotal = Math.round(arsProgress * arsChips.length);
      arsChips.forEach(function (ch, idx) {
        ch.classList.toggle("on", idx < litTotal);
      });
      if (arsCount) {
        if (litTotal >= arsChips.length) {
          arsCount.textContent = arsChips.length + "/" + arsChips.length + " EQUIPPED!";
          arsCount.classList.add("done");
        } else {
          arsCount.textContent = litTotal + "/" + arsChips.length + " TECHS";
          arsCount.classList.remove("done");
        }
      }
    }

    requestAnimationFrame(tick);
  }

  document.addEventListener("DOMContentLoaded", function () {
    buildHudNodes();
    buildWorldElements();
    initPixelPortrait();
    initControls();
    if (window.SeanglyPixelWorld) window.SeanglyPixelWorld.init();
    runBoot();
    requestAnimationFrame(tick);
  });
})();
