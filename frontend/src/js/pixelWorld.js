/* ============================================================================
   SEANGLY.EXE — SUNRISE-TO-NIGHT 16-BIT PIXEL WORLD CANVAS ENGINE
   - Sunrise -> Daylight -> Sunset -> Twilight -> Starry Night + Moon & Stars
   - Red Dirt Road (0-3820) + Village Pond & Bridge (3780-4640) + Highway
   - RIGHT-HAND LANE Scoopy & Vehicles (Cambodia Right-Hand Traffic)
   - Diverse Buildings (Stilt Houses, Colonial, Cafes, Glass Towers), Monuments
     (Angkor Wat, Wat Phnom, Independence Monument) & Tourist Plaza w/ Tuk-Tuk
   - Animals (Cow Rider on Red Dirt Road, Grazing Cow, Chickens, Dog, Ducks)
   - 5 Pixelated Real Campus Photos, Airplane + Contrail, Birds & Big/Small Trees
   - 14 Waving Family/Friends/Tourists NPCs + Phnom Penh Rental Room Sleep Finale
   ============================================================================ */

(function () {
  "use strict";

  var canvas = null;
  var ctx = null;
  var particles = [];
  var textPopups = [];
  var campusImgs = {};

  var CAMPUS_SPOTS = [
    { key: "kampongkdei", src: "assets/school-kampongkdei.jpg", x: 4920, title: "KAMPONG KDEI HS", sub: "SECONDARY · GR 7-9", accent: "#4fd6ff" },
    { key: "tenjan", src: "assets/school-10jan.jpg", x: 6500, title: "10 JAN 1979 HS", sub: "GRADE 10 + ACE", accent: "#ff8bd8" },
    { key: "ais", src: "assets/school-ais.jpg", x: 8140, title: "AIS TOUL KORK", sub: "GR 11-12 · 2025", accent: "#ffc23d" },
    { key: "ace", src: "assets/school-ace.jpg", x: 8660, title: "ACE TOUL KORK", sub: "GEP GRADUATE", accent: "#39ff88" },
    { key: "itc", src: "assets/school-itc.jpg", x: 10040, title: "ITC PHNOM PENH", sub: "COMPUTER SCIENCE Y2", accent: "#39ff88" }
  ];

  var stars = [];
  for (var s = 0; s < 110; s++) {
    stars.push({ x: (s * 173 + 47) % 1920, y: (s * 97 + 19) % 440, size: s % 5 === 0 ? 3 : 2, phase: s * 0.7 });
  }

  var clouds = [
    { x: 140, y: 110, w: 120, speed: 0.14 },
    { x: 520, y: 74, w: 154, speed: 0.1 },
    { x: 930, y: 132, w: 112, speed: 0.18 },
    { x: 1360, y: 86, w: 138, speed: 0.12 },
    { x: 1740, y: 120, w: 96, speed: 0.16 }
  ];

  var fireflies = [];
  for (var f = 0; f < 34; f++) {
    fireflies.push({ x: (f * 317 + 80) % 1900, y: 360 + ((f * 73) % 240), phase: f * 1.3 });
  }

  var birds = [
    { offsetX: 0, offsetY: 0, speed: 0.95, wingOff: 0 },
    { offsetX: -34, offsetY: 16, speed: 0.95, wingOff: 1.1 },
    { offsetX: -62, offsetY: -12, speed: 0.95, wingOff: 2.2 },
    { offsetX: -102, offsetY: 22, speed: 0.95, wingOff: 0.6 },
    { offsetX: 520, offsetY: 42, speed: 0.72, wingOff: 1.8 },
    { offsetX: 486, offsetY: 58, speed: 0.72, wingOff: 2.7 }
  ];

  function hexToRgb(hex) {
    var clean = String(hex || "#1e5bb8").replace("#", "");
    if (clean.length === 3) clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    var n = parseInt(clean, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function lerpColor(hexA, hexB, t) {
    var a = hexToRgb(hexA);
    var b = hexToRgb(hexB);
    var k = Math.max(0, Math.min(1, t));
    return (
      "rgb(" +
      Math.round(a[0] + (b[0] - a[0]) * k) +
      "," +
      Math.round(a[1] + (b[1] - a[1]) * k) +
      "," +
      Math.round(a[2] + (b[2] - a[2]) * k) +
      ")"
    );
  }

  function loadPixelCampus() {
    CAMPUS_SPOTS.forEach(function (spot) {
      var img = new Image();
      img.onload = function () {
        var pw = 76;
        var ph = 48;
        var off = document.createElement("canvas");
        off.width = pw;
        off.height = ph;
        var octx = off.getContext("2d");
        octx.imageSmoothingEnabled = false;
        octx.drawImage(img, 0, 0, pw, ph);
        try {
          var idata = octx.getImageData(0, 0, pw, ph);
          var d = idata.data;
          for (var i = 0; i < d.length; i += 4) {
            d[i] = Math.round(d[i] / 24) * 24;
            d[i + 1] = Math.round(d[i + 1] / 24) * 24;
            d[i + 2] = Math.round(d[i + 2] / 24) * 24;
          }
          octx.putImageData(idata, 0, 0);
          campusImgs[spot.key] = off;
        } catch (err) {
          campusImgs[spot.key] = img;
        }
      };
      img.src = spot.src;
    });
  }

  function resize() {
    if (!canvas) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    canvas.style.width = window.innerWidth + "px";
    canvas.style.height = window.innerHeight + "px";
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;
    }
  }

  function init() {
    canvas = document.getElementById("canvas-back") || document.getElementById("world-canvas");
    if (!canvas) return;
    ctx = canvas.getContext("2d");
    resize();
    loadPixelCampus();
    window.addEventListener("resize", resize);
  }

  function spawnBurst(worldX, worldY, color) {
    for (var i = 0; i < 16; i++) {
      var ang = (Math.PI * 2 * i) / 16 + Math.random() * 0.3;
      var spd = 1.8 + Math.random() * 3.8;
      particles.push({
        x: worldX,
        y: worldY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 2.3,
        life: 1,
        decay: 0.032,
        size: 5,
        color: color || "#39ff88"
      });
    }
  }

  function spawnConfetti(worldX, worldY) {
    var cols = ["#39ff88", "#ffc23d", "#4fd6ff", "#ff8bd8", "#a50044", "#004d98"];
    for (var i = 0; i < 28; i++) {
      var ang = -Math.PI / 2 + (Math.random() - 0.5) * 2.1;
      var spd = 2.6 + Math.random() * 5.2;
      particles.push({
        x: worldX + (Math.random() - 0.5) * 32,
        y: worldY - 24,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.5,
        life: 1,
        decay: 0.017,
        size: 6,
        color: cols[i % cols.length]
      });
    }
  }

  function spawnPuff(worldX, worldY, color) {
    particles.push({
      x: worldX,
      y: worldY,
      vx: -0.6 - Math.random() * 0.9,
      vy: -0.35 - Math.random() * 0.7,
      life: 0.85,
      decay: 0.04,
      size: 4,
      color: color || "rgba(255,255,255,0.75)"
    });
  }

  function spawnTextPopup(worldX, worldY, text, color) {
    textPopups.push({ x: worldX, y: worldY, text: text, color: color || "#ffc23d", life: 1 });
  }

  function computeSkyState(heroWorldX, zones, vibe) {
    if (vibe === "day") return { top: "#1e7ae0", bottom: "#9ed9ff", nightMix: 0, sunsetMix: 0.05 };
    if (vibe === "night") return { top: "#05071b", bottom: "#171d4d", nightMix: 1, sunsetMix: 0.15 };

    var idx = 0;
    for (var i = 0; i < zones.length - 1; i++) {
      if (heroWorldX >= zones[i].x) idx = i;
    }
    var a = zones[idx];
    var b = zones[Math.min(zones.length - 1, idx + 1)];
    var span = Math.max(1, b.x - a.x);
    var t = Math.max(0, Math.min(1, (heroWorldX - a.x) / span));

    return {
      top: lerpColor(a.skyTop, b.skyTop, t),
      bottom: lerpColor(a.skyBottom, b.skyBottom, t),
      nightMix: (a.nightMix || 0) + ((b.nightMix || 0) - (a.nightMix || 0)) * t,
      sunsetMix: Math.max(0, 1 - Math.abs(heroWorldX - 8400) / 2600)
    };
  }

  function drawSky(w, groundScreenY, heroWorldX, zones, vibe, now) {
    var sky = computeSkyState(heroWorldX, zones, vibe);
    var nightMix = sky.nightMix;

    var grad = ctx.createLinearGradient(0, 0, 0, groundScreenY);
    grad.addColorStop(0, sky.top);
    grad.addColorStop(1, sky.bottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, groundScreenY);

    if (heroWorldX < 2400 || sky.sunsetMix > 0.15) {
      var warmAlpha = heroWorldX < 2400 ? Math.max(0, 0.25 * (1 - heroWorldX / 2400)) : 0.35 * sky.sunsetMix;
      var hGrad = ctx.createLinearGradient(0, groundScreenY - 220, 0, groundScreenY);
      hGrad.addColorStop(0, "rgba(255,140,80,0)");
      hGrad.addColorStop(1, "rgba(255,130,70," + warmAlpha.toFixed(2) + ")");
      ctx.fillStyle = hGrad;
      ctx.fillRect(0, groundScreenY - 220, w, 220);
    }

    if (nightMix > 0.18) {
      var starOpacity = Math.min(1, (nightMix - 0.18) / 0.6);
      for (var i = 0; i < stars.length; i++) {
        var st = stars[i];
        var sx = st.x % w;
        if (st.y > groundScreenY - 60) continue;
        var tw = 0.45 + 0.55 * Math.sin(now * 0.003 + st.phase);
        ctx.fillStyle = "rgba(255, 252, 232, " + (tw * starOpacity).toFixed(2) + ")";
        ctx.fillRect(sx, st.y, st.size, st.size);
      }
    }

    var dayProg = vibe === "day" ? 0.35 : vibe === "night" ? 0.92 : Math.max(0, Math.min(1, heroWorldX / 15200));
    if (dayProg < 0.78) {
      var sunX = w * (0.2 + dayProg * 0.65);
      var sunArcY = 230 - Math.sin((dayProg / 0.78) * Math.PI) * 145;
      var sunColor = dayProg < 0.16 || dayProg > 0.52 ? "#ff9f43" : "#ffe26a";
      ctx.save();
      ctx.fillStyle = dayProg > 0.5 ? "rgba(255,150,90,0.08)" : "rgba(255,245,190,0.07)";
      for (var b = -2; b <= 2; b++) {
        ctx.beginPath();
        ctx.moveTo(sunX, sunArcY);
        ctx.lineTo(sunX + b * 140 - 45, groundScreenY);
        ctx.lineTo(sunX + b * 140 + 45, groundScreenY);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      // 16-bit pixel sun halo & inner core
      ctx.fillStyle = "rgba(255,220,120,0.18)";
      ctx.fillRect(sunX - 46, sunArcY - 46, 92, 92);
      ctx.fillStyle = "rgba(255,230,150,0.28)";
      ctx.fillRect(sunX - 36, sunArcY - 36, 72, 72);
      ctx.fillStyle = sunColor;
      ctx.fillRect(sunX - 26, sunArcY - 26, 52, 52);
      ctx.fillStyle = "#fffbeb";
      ctx.fillRect(sunX - 18, sunArcY - 18, 16, 16);
    }

    // 16-bit Horizon Pixel-Dither Checkerboard Band
    var dithY = Math.round(groundScreenY - 44);
    ctx.fillStyle = nightMix > 0.5 ? "rgba(20, 28, 72, 0.25)" : "rgba(255, 255, 255, 0.09)";
    for (var dx = 0; dx < w; dx += 12) {
      ctx.fillRect(dx, dithY, 6, 6);
      ctx.fillRect(dx + 6, dithY + 6, 6, 6);
      ctx.fillRect(dx, dithY + 12, 6, 6);
    }

    if (nightMix > 0.25) {
      var moonAlpha = Math.min(1, (nightMix - 0.25) / 0.5);
      var moonX = Math.max(580, w - 115);
      var moonY = 196;
      ctx.save();
      ctx.globalAlpha = moonAlpha;
      ctx.fillStyle = "rgba(255,248,195,0.16)";
      ctx.fillRect(moonX - 38, moonY - 38, 76, 76);
      ctx.fillStyle = "#fff5b8";
      ctx.fillRect(moonX - 24, moonY - 24, 48, 48);
      ctx.fillStyle = "#fef9c3";
      ctx.fillRect(moonX - 18, moonY - 18, 10, 10); // pixel crater shine
      ctx.fillStyle = sky.top;
      ctx.fillRect(moonX - 6, moonY - 22, 30, 32);
      ctx.restore();

      // Occasional Shooting Star streaking across night sky
      var shootCyc = (now * 0.00045) % 4;
      if (shootCyc < 0.55) {
        var sp = shootCyc / 0.55;
        var stX = w * 0.72 - sp * 320;
        var stY = 48 + sp * 110;
        ctx.fillStyle = "rgba(255,255,255," + ((1 - sp) * moonAlpha).toFixed(2) + ")";
        ctx.fillRect(stX, stY, 8, 4);
        ctx.fillRect(stX + 10, stY - 4, 10, 3);
        ctx.fillRect(stX + 22, stY - 8, 10, 2);
      }
    }

    // 3-Tone Stepped 16-Bit Pixel Clouds
    var cloudHi = nightMix > 0.65 ? "rgba(96, 114, 178, 0.35)" : "#ffffff";
    var cloudCol =
      nightMix > 0.65 ? "rgba(62, 76, 130, 0.35)" : sky.sunsetMix > 0.35 ? "rgba(255, 198, 168, 0.78)" : "rgba(241, 248, 255, 0.9)";
    var cloudShadow =
      nightMix > 0.65 ? "rgba(40, 50, 96, 0.35)" : sky.sunsetMix > 0.35 ? "rgba(210, 128, 124, 0.5)" : "rgba(186, 218, 252, 0.65)";
    for (var c = 0; c < clouds.length; c++) {
      var cl = clouds[c];
      var cx = ((cl.x - heroWorldX * 0.06 + now * 0.015 * cl.speed) % (w + 260)) - 130;
      if (cx < -160) cx += w + 260;
      ctx.fillStyle = cloudCol;
      ctx.fillRect(cx, cl.y, cl.w, 20);
      ctx.fillRect(cx + 16, cl.y - 12, cl.w - 32, 12);
      ctx.fillRect(cx + 30, cl.y - 20, cl.w - 64, 8);
      ctx.fillStyle = cloudHi;
      ctx.fillRect(cx + 20, cl.y - 12, cl.w - 48, 4);
      ctx.fillRect(cx + 34, cl.y - 20, cl.w - 76, 4);
      ctx.fillStyle = cloudShadow;
      ctx.fillRect(cx + 8, cl.y + 16, cl.w - 16, 6);
      ctx.fillRect(cx + 20, cl.y + 22, cl.w - 40, 4);
    }

    // Animated Airplane + Contrail
    var planeSpan = w + 420;
    var planeX = ((now * 0.085) % planeSpan) - 200;
    var planeY = 165 + Math.sin(now * 0.0014) * 8;
    for (var tr = 1; tr <= 10; tr++) {
      ctx.fillStyle = "rgba(255,255,255," + Math.max(0, 0.5 - tr * 0.048).toFixed(2) + ")";
      ctx.fillRect(planeX - 10 - tr * 14, planeY + 8, 9, 4);
    }
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(planeX, planeY + 4, 42, 10);
    ctx.fillRect(planeX + 42, planeY + 7, 8, 6);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(planeX + 2, planeY - 6, 10, 10);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(planeX + 28, planeY + 5, 10, 4);
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(planeX + 14, planeY + 11, 16, 5);
    if (Math.floor(now / 300) % 2 === 0) {
      ctx.fillStyle = "#ff4466";
      ctx.fillRect(planeX + 4, planeY - 8, 4, 4);
    }

    // Flocking Birds
    ctx.fillStyle = nightMix > 0.65 ? "#94a3b8" : "#1e293b";
    for (var bi = 0; bi < birds.length; bi++) {
      var br = birds[bi];
      var bx = w - ((now * 0.06 * br.speed + bi * 90) % (w + 300)) + 150 + br.offsetX * 0.3;
      var by = 188 + br.offsetY + Math.sin(now * 0.004 + br.wingOff) * 5;
      if (by > groundScreenY - 120) continue;
      var flap = Math.sin(now * 0.012 + br.wingOff) > 0;
      ctx.fillRect(bx, by, 6, 3);
      if (flap) {
        ctx.fillRect(bx - 5, by - 4, 5, 3);
        ctx.fillRect(bx + 6, by - 4, 5, 3);
      } else {
        ctx.fillRect(bx - 5, by + 2, 5, 3);
        ctx.fillRect(bx + 6, by + 2, 5, 3);
      }
    }
  }

  /* Layered Mountain Peaks, Rolling Jungle Treeline, Angkor Wat & Rich Phnom Penh Skyline */
  function drawDistantSilhouettes(w, groundScreenY, cameraX, scale, nightMix, now) {
    var farScroll = cameraX * 0.14;
    var mtnCol = lerpColor("#4287c8", "#11183c", nightMix);
    var mtnShadow = lerpColor("#2e66a3", "#0b1029", nightMix);
    var mtnHi = lerpColor("#7cc0f0", "#1f2e63", nightMix);
    var step = 260;
    var first = Math.floor((farScroll - 220) / step) * step;
    for (var mx = first; mx < farScroll + w + 320; mx += step) {
      var sx = mx - farScroll;
      var h = 115 + ((Math.abs(mx) * 37) % 85);
      // Stepped pixel mountain peak with lit left face & shaded right slope
      ctx.fillStyle = mtnCol;
      ctx.fillRect(sx, groundScreenY - h, step - 10, h);
      ctx.fillRect(sx + 32, groundScreenY - h - 28, step - 74, 28);
      ctx.fillRect(sx + 68, groundScreenY - h - 52, step - 146, 24);
      ctx.fillStyle = mtnShadow;
      ctx.fillRect(sx + step * 0.52, groundScreenY - h, step * 0.44, h);
      ctx.fillRect(sx + step * 0.52, groundScreenY - h - 28, step * 0.3, 28);
      ctx.fillStyle = mtnHi;
      ctx.fillRect(sx + 70, groundScreenY - h - 52, 34, 10);
      ctx.fillRect(sx + 36, groundScreenY - h - 28, 36, 8);
    }

    // Rolling distant jungle treeline along the horizon
    var treeScroll = cameraX * 0.24;
    var tStep = 92;
    var tFirst = Math.floor((treeScroll - 100) / tStep) * tStep;
    ctx.fillStyle = lerpColor("#1f6b47", "#0b1d2e", nightMix);
    for (var jx = tFirst; jx < treeScroll + w + 120; jx += tStep) {
      var jsx = jx - treeScroll;
      var jh = 34 + ((Math.abs(jx) * 19) % 28);
      ctx.fillRect(jsx, groundScreenY - jh, tStep + 4, jh);
      ctx.fillRect(jsx + 14, groundScreenY - jh - 14, tStep - 28, 14);
    }

    // Angkor Wat monumental silhouette
    var angkorX = (4300 - cameraX * 0.36) * scale;
    if (angkorX > -420 && angkorX < w + 320) {
      var tCol = lerpColor("#36598f", "#141d46", nightMix);
      var tEdge = lerpColor("#5c83bd", "#253166", nightMix);
      ctx.fillStyle = tCol;
      ctx.fillRect(angkorX, groundScreenY - 76, 300, 76);
      ctx.fillRect(angkorX + 34, groundScreenY - 122, 232, 46);
      var towers = [26, 78, 134, 190, 244];
      var heights = [52, 74, 118, 74, 52];
      for (var ti = 0; ti < towers.length; ti++) {
        var tx = angkorX + towers[ti];
        var th = heights[ti];
        ctx.fillStyle = tCol;
        ctx.fillRect(tx, groundScreenY - 112 - th, 28, th);
        ctx.fillRect(tx + 6, groundScreenY - 128 - th, 16, 16);
        ctx.fillRect(tx + 11, groundScreenY - 140 - th, 6, 12);
        ctx.fillStyle = tEdge;
        ctx.fillRect(tx + 4, groundScreenY - 108 - th, 4, th - 8);
      }
    }

    // Varied Phnom Penh Modern Skyline (Vattanac Dragon-Back Tower, Glass Towers, Spires, Beacons & Neon Rooftops)
    var ppScroll = cameraX * 0.42;
    var cityFirst = Math.max(3200, Math.floor((ppScroll - 200) / 185) * 185);
    var beaconBlink = Math.floor((now || 0) / 480) % 2 === 0;
    for (var cx = cityFirst; cx < ppScroll + w + 240; cx += 185) {
      var bx = cx - ppScroll;
      var style = Math.abs(Math.floor(cx / 185)) % 4;
      var bh = 135 + ((cx * 17) % 155);
      var bw = 82 + ((cx * 7) % 44);
      if (style === 0) {
        // Glass Tower with Blinking Aviation Beacon Spire
        ctx.fillStyle = lerpColor("#28557c", "#0f2042", nightMix);
        ctx.fillRect(bx, groundScreenY - bh, bw, bh);
        ctx.fillStyle = lerpColor("#38bdf8", "#1d4ed8", nightMix);
        ctx.fillRect(bx + 6, groundScreenY - bh, bw - 12, 8);
        ctx.fillRect(bx + bw / 2 - 2, groundScreenY - bh - 30, 4, 30);
        if (beaconBlink) {
          ctx.fillStyle = "#ef4444";
          ctx.fillRect(bx + bw / 2 - 3, groundScreenY - bh - 34, 6, 6);
        }
      } else if (style === 1) {
        // Vattanac-Inspired Curved Dragon-Back Tower Silhouette
        ctx.fillStyle = lerpColor("#1f4d78", "#0c1b3a", nightMix);
        ctx.fillRect(bx, groundScreenY - bh, bw, bh);
        ctx.fillRect(bx - 12, groundScreenY - bh - 26, bw + 4, 26);
        ctx.fillRect(bx - 22, groundScreenY - bh - 44, bw - 14, 18);
        ctx.fillStyle = lerpColor("#60a5fa", "#38bdf8", nightMix);
        ctx.fillRect(bx - 22, groundScreenY - bh - 44, bw - 14, 4);
      } else if (style === 2) {
        // Stepped Penthouse Condo with Glowing Neon Rooftop Trim
        ctx.fillStyle = lerpColor("#3a4b7a", "#171d42", nightMix);
        ctx.fillRect(bx, groundScreenY - bh, bw, bh);
        ctx.fillRect(bx + 14, groundScreenY - bh - 22, bw - 28, 22);
        if (nightMix > 0.3) {
          ctx.fillStyle = "#ff8bd8";
          ctx.fillRect(bx + 16, groundScreenY - bh - 24, bw - 32, 4);
        }
      } else {
        // Warm Terrace High-Rise with Cyan Rooftop Sign
        ctx.fillStyle = lerpColor("#4a426e", "#1e1a3d", nightMix);
        ctx.fillRect(bx, groundScreenY - bh, bw, bh);
        if (nightMix > 0.3) {
          ctx.fillStyle = "#39ff88";
          ctx.fillRect(bx + 10, groundScreenY - bh - 12, bw - 20, 6);
        }
      }
      ctx.fillStyle = nightMix > 0.5 ? "#ffe07d" : nightMix > 0.2 ? "#ffc266" : "rgba(186,230,253,0.45)";
      for (var wy = groundScreenY - bh + 20; wy < groundScreenY - 22; wy += 24) {
        for (var wx = bx + 12; wx < bx + bw - 16; wx += 18) {
          if ((wx + wy) % 3 !== 0 || nightMix > 0.6) ctx.fillRect(wx, wy, 9, 10);
        }
      }
    }
  }

  /* Diverse Architectural Buildings, Cambodian Monuments & Tourist Plaza */
  function drawArchitectureAndMonuments(w, groundScreenY, cameraX, scale, nightMix, now) {
    var worldLeft = cameraX - 380;
    var worldRight = cameraX + w / scale + 380;

    // 1. Traditional Khmer Wooden Stilt Houses (Kampong Kdei Village)
    var stiltXs = [1320, 2500];
    for (var si = 0; si < stiltXs.length; si++) {
      var sx0 = stiltXs[si];
      if (sx0 < worldLeft || sx0 > worldRight) continue;
      var sx = (sx0 - cameraX) * scale;
      var sy = groundScreenY;
      // Timber stilts
      ctx.fillStyle = "#4a2c18";
      ctx.fillRect(sx + 16 * scale, sy - 44 * scale, 10 * scale, 44 * scale);
      ctx.fillRect(sx + 68 * scale, sy - 44 * scale, 10 * scale, 44 * scale);
      ctx.fillRect(sx + 122 * scale, sy - 44 * scale, 10 * scale, 44 * scale);
      // Wooden wall body
      ctx.fillStyle = "#855231";
      ctx.fillRect(sx + 8 * scale, sy - 104 * scale, 134 * scale, 62 * scale);
      // Stairs
      ctx.fillStyle = "#9a633c";
      ctx.fillRect(sx + 140 * scale, sy - 42 * scale, 22 * scale, 10 * scale);
      ctx.fillRect(sx + 148 * scale, sy - 32 * scale, 22 * scale, 10 * scale);
      ctx.fillRect(sx + 156 * scale, sy - 22 * scale, 22 * scale, 22 * scale);
      // Pitched terracotta Khmer roof
      ctx.fillStyle = "#b84025";
      ctx.fillRect(sx, sy - 122 * scale, 152 * scale, 20 * scale);
      ctx.fillRect(sx + 18 * scale, sy - 138 * scale, 116 * scale, 16 * scale);
      // Warm window glow
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(sx + 28 * scale, sy - 86 * scale, 22 * scale, 22 * scale);
      ctx.fillRect(sx + 92 * scale, sy - 86 * scale, 22 * scale, 22 * scale);
    }

    // 2. Mini Football Pitch + Bouncing Football near Hun Sen Komru
    if (3120 >= worldLeft && 3520 <= worldRight) {
      var fx = (3240 - cameraX) * scale;
      // White goalposts & net
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(fx, groundScreenY - 46 * scale, 5 * scale, 46 * scale);
      ctx.fillRect(fx, groundScreenY - 46 * scale, 42 * scale, 5 * scale);
      ctx.fillStyle = "rgba(226,232,240,0.4)";
      ctx.fillRect(fx - 14 * scale, groundScreenY - 42 * scale, 14 * scale, 42 * scale);
      // Animated bouncing pixel football!
      var ballBounce = Math.abs(Math.sin(now * 0.005)) * 18 * scale;
      var bbx = fx + 64 * scale + Math.sin(now * 0.002) * 20 * scale;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(bbx, groundScreenY - 12 * scale - ballBounce, 12 * scale, 12 * scale);
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(bbx + 3 * scale, groundScreenY - 9 * scale - ballBounce, 6 * scale, 6 * scale);
    }

    // 3. Cozy Iced Latte Corner Cafes (Grades 7-9 hangout & Phnom Penh)
    var cafeXs = [5440, 9120];
    for (var ci = 0; ci < cafeXs.length; ci++) {
      var cx0 = cafeXs[ci];
      if (cx0 < worldLeft || cx0 > worldRight) continue;
      var cx = (cx0 - cameraX) * scale;
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(cx, groundScreenY - 108 * scale, 150 * scale, 108 * scale);
      ctx.fillStyle = "#334155";
      ctx.fillRect(cx + 8 * scale, groundScreenY - 100 * scale, 134 * scale, 92 * scale);
      // Striped red/cream awning
      for (var st = 0; st < 6; st++) {
        ctx.fillStyle = st % 2 === 0 ? "#ef4444" : "#fef3c7";
        ctx.fillRect(cx + st * 25 * scale, groundScreenY - 82 * scale, 25 * scale, 14 * scale);
      }
      // Glowing cafe window + iced latte sign
      ctx.fillStyle = "#fde68a";
      ctx.fillRect(cx + 20 * scale, groundScreenY - 58 * scale, 52 * scale, 36 * scale);
      ctx.fillStyle = "#92400e";
      ctx.fillRect(cx + 96 * scale, groundScreenY - 26 * scale, 36 * scale, 6 * scale); // table
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(cx + 110 * scale, groundScreenY - 38 * scale, 8 * scale, 12 * scale); // iced cup
      ctx.fillStyle = "#0b0f26";
      ctx.fillRect(cx + 18 * scale, groundScreenY - 128 * scale, 114 * scale, 18 * scale);
      ctx.fillStyle = "#ff8bd8";
      ctx.font = "bold " + Math.max(7, Math.round(8.5 * scale)) + 'px "Press Start 2P", monospace';
      ctx.textAlign = "center";
      ctx.fillText("ICED LATTE CAFE", cx + 75 * scale, groundScreenY - 115 * scale);
    }

    // 4. French Colonial Ochre Shophouses + Siem Reap Tourist Heritage Plaza & Tuk-Tuk
    var colXs = [5980, 7220];
    for (var coi = 0; coi < colXs.length; coi++) {
      var col0 = colXs[coi];
      if (col0 < worldLeft || col0 > worldRight) continue;
      var colx = (col0 - cameraX) * scale;
      ctx.fillStyle = lerpColor("#eab308", "#715214", nightMix);
      ctx.fillRect(colx, groundScreenY - 156 * scale, 168 * scale, 156 * scale);
      ctx.fillStyle = "#991b1b";
      ctx.fillRect(colx - 8 * scale, groundScreenY - 172 * scale, 184 * scale, 18 * scale); // clay tile roof
      // Arched green wooden shutters + upper balcony
      for (var wCol = 0; wCol < 3; wCol++) {
        ctx.fillStyle = "#166534";
        ctx.fillRect(colx + (18 + wCol * 50) * scale, groundScreenY - 134 * scale, 28 * scale, 34 * scale);
        ctx.fillStyle = nightMix > 0.25 ? "#fef08a" : "#0f172a";
        ctx.fillRect(colx + (24 + wCol * 50) * scale, groundScreenY - 128 * scale, 16 * scale, 24 * scale);
      }
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(colx + 8 * scale, groundScreenY - 94 * scale, 152 * scale, 8 * scale);
    }

    // Tourist Plaza Sign, Overhead Lanterns & Parked Cambodian Tuk-Tuk (~6940..7460)
    if (6900 >= worldLeft - 300 && 7500 <= worldRight + 300) {
      var px0 = (6960 - cameraX) * scale;
      // Overhead festival lantern wire
      ctx.fillStyle = "#475569";
      ctx.fillRect(px0, groundScreenY - 150 * scale, 6 * scale, 150 * scale);
      ctx.fillRect(px0 + 420 * scale, groundScreenY - 150 * scale, 6 * scale, 150 * scale);
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(px0, groundScreenY - 144 * scale, 420 * scale, 3 * scale);
      for (var l = 0; l < 8; l++) {
        ctx.fillStyle = l % 2 === 0 ? "#fbbf24" : "#fb7185";
        ctx.fillRect(px0 + (32 + l * 50) * scale, groundScreenY - 140 * scale, 12 * scale, 14 * scale);
      }
      // Plaza banner
      ctx.fillStyle = "#0b0f26";
      ctx.fillRect(px0 + 90 * scale, groundScreenY - 178 * scale, 240 * scale, 22 * scale);
      ctx.fillStyle = "#ffc23d";
      ctx.font = "bold " + Math.max(7, Math.round(8.5 * scale)) + 'px "Press Start 2P", monospace';
      ctx.textAlign = "center";
      ctx.fillText("CAMBODIA HERITAGE · TOURISTS", px0 + 210 * scale, groundScreenY - 163 * scale);

      // Parked Pixel Cambodian Tuk-Tuk
      var tkx = px0 + 170 * scale;
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(tkx + 8 * scale, groundScreenY - 12 * scale, 14 * scale, 12 * scale);
      ctx.fillRect(tkx + 62 * scale, groundScreenY - 12 * scale, 14 * scale, 12 * scale);
      ctx.fillStyle = "#16a34a";
      ctx.fillRect(tkx + 6 * scale, groundScreenY - 36 * scale, 74 * scale, 26 * scale);
      ctx.fillStyle = "#facc15";
      ctx.fillRect(tkx + 12 * scale, groundScreenY - 62 * scale, 62 * scale, 12 * scale); // canopy
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(tkx + 18 * scale, groundScreenY - 50 * scale, 4 * scale, 16 * scale);
      ctx.fillRect(tkx + 62 * scale, groundScreenY - 50 * scale, 4 * scale, 16 * scale);
    }

    // 5. Monument: Wat Phnom Golden Pagoda on Lush Green Hill (worldX = 7680)
    if (7680 >= worldLeft - 300 && 7680 <= worldRight + 300) {
      var wpx = (7680 - cameraX) * scale;
      ctx.fillStyle = lerpColor("#228b22", "#123c24", nightMix);
      ctx.fillRect(wpx, groundScreenY - 68 * scale, 240 * scale, 68 * scale);
      ctx.fillRect(wpx + 28 * scale, groundScreenY - 98 * scale, 184 * scale, 30 * scale);
      // Golden multi-tiered Chedi stupa
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(wpx + 86 * scale, groundScreenY - 146 * scale, 68 * scale, 48 * scale);
      ctx.fillStyle = "#fbbf24";
      ctx.fillRect(wpx + 98 * scale, groundScreenY - 182 * scale, 44 * scale, 36 * scale);
      ctx.fillRect(wpx + 110 * scale, groundScreenY - 218 * scale, 20 * scale, 36 * scale);
      ctx.fillRect(wpx + 117 * scale, groundScreenY - 242 * scale, 6 * scale, 24 * scale);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(wpx + 60 * scale, groundScreenY - 24 * scale, 120 * scale, 14 * scale);
      ctx.fillStyle = "#0b0f26";
      ctx.fillRect(wpx + 54 * scale, groundScreenY - 266 * scale, 132 * scale, 18 * scale);
      ctx.fillStyle = "#ffc23d";
      ctx.font = "bold " + Math.max(7, Math.round(8.5 * scale)) + 'px "Press Start 2P", monospace';
      ctx.textAlign = "center";
      ctx.fillText("WAT PHNOM", wpx + 120 * scale, groundScreenY - 253 * scale);
    }

    // 6. Monument: Phnom Penh Independence Monument (Vimean Ekareach) (worldX = 9440)
    if (9440 >= worldLeft - 300 && 9440 <= worldRight + 300) {
      var imx = (9440 - cameraX) * scale;
      // Fountain pool base
      ctx.fillStyle = "#475569";
      ctx.fillRect(imx, groundScreenY - 20 * scale, 200 * scale, 20 * scale);
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(imx + 16 * scale, groundScreenY - 16 * scale, 168 * scale, 8 * scale);
      // Iconic Cambodian lotus-tower terracotta-red & gold tiers
      var imRed = lerpColor("#9f1239", "#5c0f24", nightMix);
      var imGold = "#fbbf24";
      ctx.fillStyle = imRed;
      ctx.fillRect(imx + 54 * scale, groundScreenY - 82 * scale, 92 * scale, 62 * scale);
      ctx.fillRect(imx + 64 * scale, groundScreenY - 130 * scale, 72 * scale, 48 * scale);
      ctx.fillRect(imx + 74 * scale, groundScreenY - 170 * scale, 52 * scale, 40 * scale);
      ctx.fillRect(imx + 84 * scale, groundScreenY - 202 * scale, 32 * scale, 32 * scale);
      ctx.fillStyle = imGold;
      ctx.fillRect(imx + 96 * scale, groundScreenY - 226 * scale, 8 * scale, 24 * scale);
      ctx.fillRect(imx + 52 * scale, groundScreenY - 84 * scale, 96 * scale, 4 * scale);
      ctx.fillRect(imx + 62 * scale, groundScreenY - 132 * scale, 76 * scale, 4 * scale);
      ctx.fillRect(imx + 72 * scale, groundScreenY - 172 * scale, 56 * scale, 4 * scale);
      // Uplighting glow at night
      if (nightMix > 0.3) {
        ctx.fillStyle = "rgba(251, 191, 36, " + (0.22 * nightMix).toFixed(2) + ")";
        ctx.fillRect(imx + 48 * scale, groundScreenY - 210 * scale, 104 * scale, 190 * scale);
      }
      ctx.fillStyle = "#0b0f26";
      ctx.fillRect(imx + 10 * scale, groundScreenY - 252 * scale, 180 * scale, 18 * scale);
      ctx.fillStyle = "#39ff88";
      ctx.font = "bold " + Math.max(7, Math.round(8 * scale)) + 'px "Press Start 2P", monospace';
      ctx.textAlign = "center";
      ctx.fillText("INDEPENDENCE MONUMENT", imx + 100 * scale, groundScreenY - 239 * scale);
    }
  }

  /* Rich Nature: Rice Paddies, Big & Small Trees, Bushes, Streetlamps */
  function drawNatureAndRoadside(w, groundScreenY, cameraX, scale, nightMix, now) {
    var worldLeft = cameraX - 240;
    var worldRight = cameraX + w / scale + 280;

    // Rice paddies & grazing rural meadow (avoid pond span 3750..4680)
    if (worldLeft < 3750) {
      var padStart = Math.max(200, Math.floor(worldLeft / 240) * 240);
      for (var px = padStart; px < Math.min(3700, worldRight); px += 240) {
        var sx = (px - cameraX) * scale;
        ctx.fillStyle = lerpColor("#3fb858", "#18472e", nightMix);
        ctx.fillRect(sx, groundScreenY - 12 * scale, 210 * scale, 12 * scale);
        ctx.fillStyle = lerpColor("#6ee777", "#236b43", nightMix);
        for (var st = 0; st < 7; st++) {
          var sway = Math.sin(now * 0.003 + px + st) * 2 * scale;
          ctx.fillRect(sx + (16 + st * 28) * scale + sway, groundScreenY - 22 * scale, 5 * scale, 12 * scale);
        }
      }
    }

    // Grazing brown/white cow in rice paddy around x=2820
    if (2820 >= worldLeft && 2820 <= worldRight) {
      var gcx = (2820 - cameraX) * scale;
      ctx.fillStyle = "#78350f";
      ctx.fillRect(gcx, groundScreenY - 24 * scale, 34 * scale, 16 * scale);
      ctx.fillRect(gcx + 4 * scale, groundScreenY - 10 * scale, 5 * scale, 10 * scale);
      ctx.fillRect(gcx + 24 * scale, groundScreenY - 10 * scale, 5 * scale, 10 * scale);
      ctx.fillRect(gcx - 10 * scale, groundScreenY - 20 * scale, 12 * scale, 10 * scale); // grazing head down
      ctx.fillStyle = "#fef3c7";
      ctx.fillRect(gcx + 12 * scale, groundScreenY - 22 * scale, 10 * scale, 8 * scale);
    }

    // More Trees (BIG & SMALL) + Flowering Bushes every 210px
    var treeFirst = Math.floor(worldLeft / 210) * 210;
    for (var tx = treeFirst; tx < worldRight; tx += 210) {
      if (tx < 200 || tx > 14450) continue;
      // Leave bridge center clean of tall trunks
      if (tx > 3840 && tx < 4600) continue;
      var tsx = (tx - cameraX) * scale;
      var kind = Math.abs(Math.floor(tx / 210)) % 5;

      if (kind === 0) {
        // BIG Sugar Palm with bark ridges & hanging golden coconuts
        var swayP = Math.sin(now * 0.002 + tx * 0.01) * 4 * scale;
        ctx.fillStyle = lerpColor("#6d462b", "#2d1f24", nightMix);
        ctx.fillRect(tsx, groundScreenY - 170 * scale, 14 * scale, 170 * scale);
        ctx.fillStyle = lerpColor("#8f5d38", "#3d2a30", nightMix);
        for (var br2 = 20; br2 < 160; br2 += 18) {
          ctx.fillRect(tsx + 2 * scale, groundScreenY - br2 * scale, 10 * scale, 4 * scale);
        }
        ctx.fillStyle = lerpColor("#28a745", "#144b2f", nightMix);
        ctx.fillRect(tsx - 42 * scale + swayP, groundScreenY - 198 * scale, 98 * scale, 24 * scale);
        ctx.fillStyle = lerpColor("#42cc5d", "#1e6640", nightMix);
        ctx.fillRect(tsx - 22 * scale + swayP, groundScreenY - 220 * scale, 58 * scale, 22 * scale);
        ctx.fillStyle = lerpColor("#86efac", "#2a8552", nightMix);
        ctx.fillRect(tsx - 12 * scale + swayP, groundScreenY - 220 * scale, 24 * scale, 6 * scale);
        // Hanging coconuts cluster
        ctx.fillStyle = "#b45309";
        ctx.fillRect(tsx - 4 * scale + swayP, groundScreenY - 176 * scale, 8 * scale, 8 * scale);
        ctx.fillRect(tsx + 6 * scale + swayP, groundScreenY - 174 * scale, 8 * scale, 8 * scale);
      } else if (kind === 1) {
        // BIG Wide Banyan / Rain Tree
        ctx.fillStyle = lerpColor("#5c3a24", "#261a20", nightMix);
        ctx.fillRect(tsx + 10 * scale, groundScreenY - 122 * scale, 22 * scale, 122 * scale);
        ctx.fillStyle = lerpColor("#15803d", "#0c3d22", nightMix);
        ctx.fillRect(tsx - 48 * scale, groundScreenY - 188 * scale, 138 * scale, 74 * scale);
        ctx.fillStyle = lerpColor("#22c55e", "#166534", nightMix);
        ctx.fillRect(tsx - 26 * scale, groundScreenY - 210 * scale, 94 * scale, 32 * scale);
      } else if (kind === 2) {
        // SMALL Sapling / Banana Cluster + Wildflowers
        ctx.fillStyle = lerpColor("#65a30d", "#2c4c0a", nightMix);
        ctx.fillRect(tsx, groundScreenY - 46 * scale, 8 * scale, 46 * scale);
        ctx.fillStyle = lerpColor("#4ade80", "#1c6642", nightMix);
        ctx.fillRect(tsx - 20 * scale, groundScreenY - 62 * scale, 48 * scale, 20 * scale);
        ctx.fillRect(tsx - 28 * scale, groundScreenY - 48 * scale, 18 * scale, 10 * scale);
        ctx.fillStyle = "#f472b6";
        ctx.fillRect(tsx - 12 * scale, groundScreenY - 10 * scale, 6 * scale, 6 * scale);
        ctx.fillStyle = "#facc15";
        ctx.fillRect(tsx + 18 * scale, groundScreenY - 10 * scale, 6 * scale, 6 * scale);
      } else if (kind === 3) {
        // Red-Orange Royal Flame Tree
        ctx.fillStyle = lerpColor("#593a28", "#241920", nightMix);
        ctx.fillRect(tsx, groundScreenY - 106 * scale, 12 * scale, 106 * scale);
        ctx.fillStyle = lerpColor("#e84b2c", "#632229", nightMix);
        ctx.fillRect(tsx - 40 * scale, groundScreenY - 158 * scale, 92 * scale, 50 * scale);
        ctx.fillStyle = lerpColor("#ff8e3c", "#8a3c2f", nightMix);
        ctx.fillRect(tsx - 24 * scale, groundScreenY - 174 * scale, 60 * scale, 22 * scale);
      } else {
        // SMALL Mango Bush & Shrubs
        ctx.fillStyle = lerpColor("#16a34a", "#0f4228", nightMix);
        ctx.fillRect(tsx - 22 * scale, groundScreenY - 34 * scale, 52 * scale, 34 * scale);
        ctx.fillStyle = lerpColor("#4ade80", "#226842", nightMix);
        ctx.fillRect(tsx - 12 * scale, groundScreenY - 46 * scale, 32 * scale, 16 * scale);
      }
    }

    // Wooden Village Fences along Kampong Kdei red dirt road (1050..3650)
    if (worldLeft < 3700) {
      var fStart = Math.max(1050, Math.floor(worldLeft / 180) * 180);
      for (var fx = fStart; fx < Math.min(3650, worldRight); fx += 180) {
        var fsx = (fx - cameraX) * scale;
        ctx.fillStyle = lerpColor("#78492a", "#2b1b14", nightMix);
        ctx.fillRect(fsx, groundScreenY - 22 * scale, 6 * scale, 22 * scale);
        ctx.fillRect(fsx + 60 * scale, groundScreenY - 22 * scale, 6 * scale, 22 * scale);
        ctx.fillRect(fsx, groundScreenY - 16 * scale, 66 * scale, 4 * scale);
        ctx.fillRect(fsx, groundScreenY - 8 * scale, 66 * scale, 4 * scale);
      }
    }

    // Classic Cambodian Red & White Highway Kilometer Milestones
    var kmSpots = [
      { x: 4720, label: "KM 12" },
      { x: 6320, label: "SR 08" },
      { x: 7940, label: "PP 15" },
      { x: 9740, label: "PP 02" }
    ];
    for (var ki = 0; ki < kmSpots.length; ki++) {
      var km = kmSpots[ki];
      if (km.x < worldLeft || km.x > worldRight) continue;
      var ksx = (km.x - cameraX) * scale;
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(ksx, groundScreenY - 28 * scale, 26 * scale, 28 * scale);
      ctx.fillStyle = "#dc2626";
      ctx.fillRect(ksx, groundScreenY - 28 * scale, 26 * scale, 10 * scale);
      ctx.fillStyle = "#0f172a";
      ctx.font = "bold " + Math.max(6, Math.round(6.5 * scale)) + 'px "Press Start 2P", monospace';
      ctx.textAlign = "center";
      ctx.fillText(km.label, ksx + 13 * scale, groundScreenY - 8 * scale);
    }

    // Phnom Penh Streetlamps along the Highway
    var lampStart = Math.max(6400, Math.floor(worldLeft / 460) * 460);
    for (var lx2 = lampStart; lx2 < Math.min(14400, worldRight); lx2 += 460) {
      var lpx = (lx2 - cameraX) * scale;
      ctx.fillStyle = "#334155";
      ctx.fillRect(lpx, groundScreenY - 168 * scale, 6 * scale, 168 * scale);
      ctx.fillRect(lpx, groundScreenY - 168 * scale, 24 * scale, 6 * scale);
      ctx.fillStyle = nightMix > 0.25 ? "#ffe57f" : "#cbd5e1";
      ctx.fillRect(lpx + 16 * scale, groundScreenY - 162 * scale, 12 * scale, 8 * scale);
      if (nightMix > 0.25) {
        ctx.save();
        ctx.fillStyle = "rgba(255, 226, 120, " + (0.14 * nightMix).toFixed(2) + ")";
        ctx.beginPath();
        ctx.moveTo(lpx + 22 * scale, groundScreenY - 154 * scale);
        ctx.lineTo(lpx - 36 * scale, groundScreenY);
        ctx.lineTo(lpx + 78 * scale, groundScreenY);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
  }

  /* 5 Pixelated School/University Photo Landmarks */
  function drawCampusLandmarks(w, groundScreenY, cameraX, scale) {
    for (var i = 0; i < CAMPUS_SPOTS.length; i++) {
      var spot = CAMPUS_SPOTS[i];
      var sx = (spot.x - cameraX) * scale;
      if (sx < -340 || sx > w + 120) continue;

      var fw = 224 * scale;
      var fh = 148 * scale;
      var topY = groundScreenY - fh - 38 * scale;

      ctx.fillStyle = "#475569";
      ctx.fillRect(sx + 24 * scale, groundScreenY - 40 * scale, 14 * scale, 40 * scale);
      ctx.fillRect(sx + fw - 38 * scale, groundScreenY - 40 * scale, 14 * scale, 40 * scale);

      ctx.fillStyle = "rgba(0,0,0,0.45)";
      ctx.fillRect(sx + 6 * scale, topY + 6 * scale, fw, fh);

      ctx.fillStyle = "#0b0f26";
      ctx.fillRect(sx, topY, fw, fh);
      ctx.fillStyle = spot.accent;
      ctx.fillRect(sx + 4 * scale, topY + 4 * scale, fw - 8 * scale, fh - 8 * scale);
      ctx.fillStyle = "#0b0f26";
      ctx.fillRect(sx + 8 * scale, topY + 8 * scale, fw - 16 * scale, fh - 16 * scale);

      var pic = campusImgs[spot.key];
      if (pic) {
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(pic, sx + 12 * scale, topY + 12 * scale, fw - 24 * scale, fh - 46 * scale);
        ctx.restore();
      } else {
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(sx + 12 * scale, topY + 12 * scale, fw - 24 * scale, fh - 46 * scale);
      }

      ctx.fillStyle = "#10173a";
      ctx.fillRect(sx + 12 * scale, topY + fh - 34 * scale, fw - 24 * scale, 22 * scale);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold " + Math.max(8, Math.round(10 * scale)) + 'px "Press Start 2P", monospace';
      ctx.textAlign = "center";
      ctx.fillText(spot.title, sx + fw / 2, topY + fh - 19 * scale);

      ctx.fillStyle = spot.accent;
      ctx.fillRect(sx + 26 * scale, topY - 12 * scale, fw - 52 * scale, 18 * scale);
      ctx.fillStyle = "#0b0f26";
      ctx.font = "bold " + Math.max(7, Math.round(8 * scale)) + 'px "Press Start 2P", monospace';
      ctx.fillText(spot.sub, sx + fw / 2, topY + 1 * scale);
    }
  }

  /* Cozy Cambodian Village Lotus Pond (3780-4640) + Village Pond Bridge Crossing */
  function drawPondAndBridge(w, groundScreenY, cameraX, scale, nightMix, now) {
    var pondStartScreen = (3780 - cameraX) * scale;
    var pondEndScreen = (4640 - cameraX) * scale;
    if (pondEndScreen < 0 || pondStartScreen > w) return;

    var lx = pondStartScreen;
    var lw = pondEndScreen - pondStartScreen;
    // Calm village pond basin with earthy bank edge
    ctx.fillStyle = lerpColor("#785233", "#2b1d17", nightMix);
    ctx.fillRect(lx - 8 * scale, groundScreenY + 6 * scale, lw + 16 * scale, 84 * scale);
    ctx.fillStyle = lerpColor("#0e7490", "#0c2d48", nightMix);
    ctx.fillRect(lx, groundScreenY + 12 * scale, lw, 74 * scale);
    ctx.fillStyle = lerpColor("#38bdf8", "#1e40af", nightMix);
    for (var rx = lx + 20 * scale; rx < lx + lw - 40 * scale; rx += 56 * scale) {
      var shim = Math.sin(now * 0.004 + rx) * 7 * scale;
      ctx.fillRect(rx + shim, groundScreenY + 46 * scale, 26 * scale, 4 * scale);
      ctx.fillRect(rx - shim + 14 * scale, groundScreenY + 66 * scale, 20 * scale, 4 * scale);
    }
    // Swaying tall green pond reeds on both banks
    ctx.fillStyle = lerpColor("#16a34a", "#114025", nightMix);
    for (var rd = 0; rd < 5; rd++) {
      var rSway = Math.sin(now * 0.003 + rd) * 3 * scale;
      ctx.fillRect(lx + (12 + rd * 12) * scale + rSway, groundScreenY - 18 * scale, 4 * scale, 30 * scale);
      ctx.fillRect(lx + lw - (64 - rd * 12) * scale + rSway, groundScreenY - 18 * scale, 4 * scale, 30 * scale);
    }
    // Lotus pads & pink blossoms on the pond
    for (var lp = 0; lp < 7; lp++) {
      var px = lx + (48 + lp * 116) * scale;
      ctx.fillStyle = "#22c55e";
      ctx.fillRect(px, groundScreenY + 54 * scale, 22 * scale, 6 * scale);
      ctx.fillStyle = "#ff77b8";
      ctx.fillRect(px + 6 * scale, groundScreenY + 46 * scale, 10 * scale, 8 * scale);
    }
    // Swimming white pond duck
    var duckX = lx + (260 + Math.sin(now * 0.001) * 65) * scale;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(duckX, groundScreenY + 38 * scale, 18 * scale, 9 * scale);
    ctx.fillRect(duckX + 14 * scale, groundScreenY + 30 * scale, 8 * scale, 9 * scale);
    ctx.fillStyle = "#f97316";
    ctx.fillRect(duckX + 22 * scale, groundScreenY + 33 * scale, 5 * scale, 4 * scale);
    // Small traditional Bon Om Touk red/gold racing boat with paddlers on the pond
    var boatX = lx + (520 + Math.cos(now * 0.0012) * 45) * scale;
    ctx.fillStyle = "#b91c1c";
    ctx.fillRect(boatX, groundScreenY + 42 * scale, 92 * scale, 10 * scale);
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(boatX - 8 * scale, groundScreenY + 34 * scale, 10 * scale, 10 * scale); // curved prow
    ctx.fillRect(boatX + 88 * scale, groundScreenY + 34 * scale, 10 * scale, 10 * scale); // curved stern
    var paddle = Math.sin(now * 0.01) * 5 * scale;
    for (var pr = 0; pr < 4; pr++) {
      ctx.fillStyle = "#fef3c7";
      ctx.fillRect(boatX + (14 + pr * 19) * scale, groundScreenY + 30 * scale, 7 * scale, 12 * scale);
      ctx.fillStyle = "#78350f";
      ctx.fillRect(boatX + (16 + pr * 19) * scale + paddle * 0.4, groundScreenY + 40 * scale, 3 * scale, 14 * scale);
    }

    // Jumping Silver Fish & Ripple in the pond
    var jumpPhase = (now * 0.0016) % (Math.PI * 2);
    if (jumpPhase < Math.PI) {
      var fishX = lx + (420 + jumpPhase * 18) * scale;
      var fishY = groundScreenY + 48 * scale - Math.sin(jumpPhase) * 34 * scale;
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(fishX, fishY, 12 * scale, 6 * scale);
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(fishX - 5 * scale, fishY + 1 * scale, 5 * scale, 4 * scale);
    } else {
      ctx.fillStyle = "rgba(224,242,254,0.6)";
      ctx.fillRect(lx + 426 * scale, groundScreenY + 48 * scale, 24 * scale, 3 * scale);
    }

    // Elevated Wooden/Stone Village Pond Bridge spanning 3820 -> 4620
    var bx = (3820 - cameraX) * scale;
    var bw = (4620 - 3820) * scale;
    ctx.fillStyle = "#78716c";
    for (var pi = 60; pi < 760; pi += 170) {
      ctx.fillRect(bx + pi * scale, groundScreenY + 18 * scale, 22 * scale, 68 * scale);
    }
    ctx.fillStyle = "#475569";
    ctx.fillRect(bx, groundScreenY, bw, 28 * scale);
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(bx, groundScreenY - 22 * scale, bw, 6 * scale);
    for (var post = 0; post <= 800; post += 50) {
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(bx + post * scale, groundScreenY - 22 * scale, 6 * scale, 22 * scale);
    }
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(bx - 6 * scale, groundScreenY - 38 * scale, 18 * scale, 18 * scale);
    ctx.fillRect(bx + bw - 12 * scale, groundScreenY - 38 * scale, 18 * scale, 18 * scale);
    ctx.fillStyle = "#0b0f26";
    ctx.fillRect(bx + bw / 2 - 110 * scale, groundScreenY - 56 * scale, 220 * scale, 20 * scale);
    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold " + Math.max(7, Math.round(8.5 * scale)) + 'px "Press Start 2P", monospace';
    ctx.textAlign = "center";
    ctx.fillText("VILLAGE POND BRIDGE", bx + bw / 2, groundScreenY - 42 * scale);
  }

  /* Red Dirt Road (0-3820), Pond Span (3780-4640), Two-Lane National Highway (4620-14650) */
  function drawGround(w, h, groundScreenY, cameraX, scale, nightMix) {
    var dirtEndScreen = (3820 - cameraX) * scale;
    var hwyStartScreen = (4620 - cameraX) * scale;
    var roomFloorStart = (14660 - cameraX) * scale;

    // Lush verge strip at top
    ctx.fillStyle = lerpColor("#2aa84a", "#134025", nightMix);
    ctx.fillRect(0, groundScreenY - 8 * scale, w, 12 * scale);

    // 1. Rural Cambodian RED DIRT ROAD (0 -> 3820)
    if (dirtEndScreen > 0) {
      var dw = Math.min(w, dirtEndScreen);
      ctx.fillStyle = lerpColor("#b3522a", "#4a241a", nightMix);
      ctx.fillRect(0, groundScreenY, dw, 62 * scale);
      ctx.fillStyle = lerpColor("#993f1d", "#381a12", nightMix);
      var rutOff = (cameraX * scale) % (96 * scale);
      for (var rx = -rutOff; rx < dw; rx += 96 * scale) {
        ctx.fillRect(rx, groundScreenY + 18 * scale, 48 * scale, 5 * scale);
        ctx.fillRect(rx + 28 * scale, groundScreenY + 42 * scale, 34 * scale, 4 * scale);
      }
    }

    // 2. Two-Lane Paved National Highway (4620 -> Phnom Penh Rental Room)
    if (hwyStartScreen < w) {
      var rx2 = Math.max(0, hwyStartScreen);
      var rw2 = Math.min(w, roomFloorStart > 0 ? roomFloorStart : w) - rx2;
      if (rw2 > 0) {
        ctx.fillStyle = lerpColor("#334155", "#171e2e", nightMix);
        ctx.fillRect(rx2, groundScreenY, rw2, 62 * scale);
        // White road shoulder curbs
        ctx.fillStyle = lerpColor("#94a3b8", "#334155", nightMix);
        ctx.fillRect(rx2, groundScreenY, rw2, 4 * scale);
        ctx.fillRect(rx2, groundScreenY + 59 * scale, rw2, 3 * scale);
        // Dashed yellow CENTER DIVIDER separating Left (oncoming) vs Right-Hand Driving Lane
        var dashStep = 76 * scale;
        var dashOffset = (cameraX * scale) % dashStep;
        ctx.fillStyle = lerpColor("#facc15", "#b89020", nightMix);
        for (var dx = rx2 - dashOffset; dx < rx2 + rw2; dx += dashStep) {
          if (dx + 38 * scale > rx2) {
            ctx.fillRect(dx, groundScreenY + 29 * scale, 38 * scale, 4 * scale);
          }
        }
        // Pixel asphalt texture pebbles & Phnom Penh red-white curb bricks
        var curbStep = 40 * scale;
        var curbOff = (cameraX * scale) % curbStep;
        for (var cx3 = rx2 - curbOff; cx3 < rx2 + rw2; cx3 += curbStep) {
          if (cx3 > rx2) {
            ctx.fillStyle = "rgba(148,163,184,0.22)";
            ctx.fillRect(cx3 + 8 * scale, groundScreenY + 14 * scale, 4 * scale, 3 * scale);
            ctx.fillRect(cx3 + 22 * scale, groundScreenY + 46 * scale, 4 * scale, 3 * scale);
            if (cameraX + cx3 / scale > 7600) {
              ctx.fillStyle = Math.floor((cameraX * scale + cx3) / curbStep) % 2 === 0 ? "#dc2626" : "#f8fafc";
              ctx.fillRect(cx3, groundScreenY - 2 * scale, 20 * scale, 4 * scale);
            }
          }
        }
      }
    }

    // Multi-Layer 16-bit Pixel Soil Strata + Embedded Pebbles & Stones below road
    var soilOffset = (cameraX * scale) % 48;
    ctx.fillStyle = lerpColor("#6d462b", "#1c1622", nightMix);
    ctx.fillRect(0, groundScreenY + 62 * scale, w, h - groundScreenY);
    ctx.fillStyle = lerpColor("#52331f", "#140f19", nightMix);
    for (var gx = -soilOffset; gx < w + 48; gx += 48) {
      ctx.fillRect(gx, groundScreenY + 62 * scale, 24, 24);
      ctx.fillRect(gx + 24, groundScreenY + 86 * scale, 24, 24);
      // Embedded pixel stones & terracotta bricks
      ctx.fillStyle = lerpColor("#8c5e3c", "#2a2236", nightMix);
      ctx.fillRect(gx + 6, groundScreenY + 68 * scale, 8, 5);
      ctx.fillRect(gx + 30, groundScreenY + 94 * scale, 10, 6);
      ctx.fillStyle = lerpColor("#52331f", "#140f19", nightMix);
    }
  }

  /* Animals, Cow Rider on Red Dirt Road, Bicycle, Car & Left-Lane Oncoming Moto */
  function drawAnimalsAndVehicles(w, groundScreenY, cameraX, scale, now, nightMix) {
    // 1. Farmer riding a White Cambodian Cow ON THE RED DIRT ROAD (~1920..3050)
    var cowX = (2050 + ((now * 0.032) % 1050) - cameraX) * scale;
    if (cowX > -140 && cowX < w + 140) {
      var cy = groundScreenY + 26 * scale;
      var step = Math.sin(now * 0.01) * 3 * scale;
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.fillRect(cowX - 4 * scale, cy, 52 * scale, 4 * scale);
      // Cow legs
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(cowX + 4 * scale + step * 0.4, cy - 14 * scale, 6 * scale, 14 * scale);
      ctx.fillRect(cowX + 14 * scale - step * 0.4, cy - 14 * scale, 6 * scale, 14 * scale);
      ctx.fillRect(cowX + 30 * scale + step * 0.4, cy - 14 * scale, 6 * scale, 14 * scale);
      ctx.fillRect(cowX + 40 * scale - step * 0.4, cy - 14 * scale, 6 * scale, 14 * scale);
      // White cow torso + hump + head + horns
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(cowX, cy - 30 * scale, 48 * scale, 18 * scale);
      ctx.fillRect(cowX + 32 * scale, cy - 35 * scale, 12 * scale, 6 * scale);
      ctx.fillRect(cowX + 44 * scale, cy - 34 * scale, 14 * scale, 14 * scale);
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(cowX + 46 * scale, cy - 40 * scale, 4 * scale, 6 * scale);
      // Villager riding atop the cow with Khmer straw hat
      ctx.fillStyle = "#1d4ed8";
      ctx.fillRect(cowX + 16 * scale, cy - 44 * scale, 12 * scale, 14 * scale);
      ctx.fillStyle = "#f2be96";
      ctx.fillRect(cowX + 18 * scale, cy - 54 * scale, 10 * scale, 10 * scale);
      ctx.fillStyle = "#eab308";
      ctx.fillRect(cowX + 12 * scale, cy - 58 * scale, 22 * scale, 5 * scale); // straw hat
    }

    // 2. Friendly Village Dog + Chickens near Kampong Kdei stilt houses
    var chickenX = (1500 - cameraX) * scale;
    if (chickenX > -80 && chickenX < w + 80) {
      for (var ch = 0; ch < 3; ch++) {
        var peck = Math.abs(Math.sin(now * 0.008 + ch)) > 0.7 ? 2 * scale : 0;
        var chx = chickenX + ch * 26 * scale;
        ctx.fillStyle = ch === 0 ? "#f8fafc" : "#fbbf24";
        ctx.fillRect(chx, groundScreenY - 8 * scale + peck, 10 * scale, 8 * scale);
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(chx + 8 * scale, groundScreenY - 12 * scale + peck, 4 * scale, 4 * scale);
      }
      // Wagging brown village dog
      var dx = (2460 - cameraX) * scale;
      ctx.fillStyle = "#b45309";
      ctx.fillRect(dx, groundScreenY - 14 * scale, 22 * scale, 10 * scale);
      ctx.fillRect(dx + 16 * scale, groundScreenY - 22 * scale, 10 * scale, 10 * scale);
      ctx.fillRect(dx + 2 * scale, groundScreenY - 4 * scale, 4 * scale, 4 * scale);
      ctx.fillRect(dx + 14 * scale, groundScreenY - 4 * scale, 4 * scale, 4 * scale);
    }

    // 3. Countryside Bicycle near Hun Sen Komru on Red Dirt Road
    var bikeX = (3480 + Math.sin(now * 0.00045) * 200 - cameraX) * scale;
    if (bikeX > -120 && bikeX < w + 120) {
      var by = groundScreenY + 28 * scale;
      ctx.fillStyle = "#111827";
      ctx.fillRect(bikeX - 18 * scale, by - 4 * scale, 14 * scale, 14 * scale);
      ctx.fillRect(bikeX + 10 * scale, by - 4 * scale, 14 * scale, 14 * scale);
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(bikeX - 10 * scale, by - 14 * scale, 24 * scale, 5 * scale);
      ctx.fillStyle = "#f2be96";
      ctx.fillRect(bikeX - 2 * scale, by - 36 * scale, 10 * scale, 10 * scale);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(bikeX - 4 * scale, by - 26 * scale, 12 * scale, 14 * scale);
    }

    // 4. Right-Hand Lane Car (matches Cambodia right-hand traffic)
    var carLoop = 7400 + ((now * 0.065) % 4400);
    var carX = (carLoop - cameraX) * scale;
    if (carX > -180 && carX < w + 180) {
      var cy2 = groundScreenY + 48 * scale;
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(carX + 12 * scale, cy2 - 10 * scale, 18 * scale, 14 * scale);
      ctx.fillRect(carX + 74 * scale, cy2 - 10 * scale, 18 * scale, 14 * scale);
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(carX, cy2 - 26 * scale, 104 * scale, 18 * scale);
      ctx.fillRect(carX + 18 * scale, cy2 - 42 * scale, 64 * scale, 16 * scale);
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(carX + 24 * scale, cy2 - 38 * scale, 22 * scale, 10 * scale);
      ctx.fillRect(carX + 52 * scale, cy2 - 38 * scale, 22 * scale, 10 * scale);
      if (nightMix > 0.25) {
        ctx.fillStyle = "rgba(255,240,150,0.22)";
        ctx.beginPath();
        ctx.moveTo(carX + 104 * scale, cy2 - 18 * scale);
        ctx.lineTo(carX + 180 * scale, cy2 - 28 * scale);
        ctx.lineTo(carX + 180 * scale, cy2 + 4 * scale);
        ctx.closePath();
        ctx.fill();
      }
    }

    // 5. Oncoming Left-Bound Moto in the UPPER (oncoming) lane
    var motoLoop = 6850 - ((now * 0.05) % 2100);
    var mx = (motoLoop - cameraX) * scale;
    if (mx > -140 && mx < w + 140) {
      var my = groundScreenY + 20 * scale;
      ctx.fillStyle = "#111827";
      ctx.fillRect(mx - 14 * scale, my - 8 * scale, 12 * scale, 12 * scale);
      ctx.fillRect(mx + 14 * scale, my - 8 * scale, 12 * scale, 12 * scale);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(mx - 12 * scale, my - 20 * scale, 34 * scale, 12 * scale);
      ctx.fillStyle = "#facc15";
      ctx.fillRect(mx, my - 38 * scale, 12 * scale, 10 * scale);
    }
  }

  /* Rental Room Finale */
  function drawRentalRoom(w, groundScreenY, cameraX, scale, now, isSleeping) {
    var roomWorldX = 14660;
    var sx = (roomWorldX - cameraX) * scale;
    if (sx > w + 100 || sx + 420 * scale < -100) return;

    var rw = 370 * scale;
    var rh = 246 * scale;
    var topY = groundScreenY - rh;

    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(sx + 10 * scale, topY + 10 * scale, rw, rh);
    ctx.fillStyle = "#334155";
    ctx.fillRect(sx - 12 * scale, topY - 22 * scale, rw + 24 * scale, 22 * scale);
    ctx.fillStyle = "#475569";
    ctx.fillRect(sx, topY - 14 * scale, rw, 10 * scale);

    ctx.fillStyle = "#0b0f26";
    ctx.fillRect(sx + 40 * scale, topY - 48 * scale, rw - 80 * scale, 24 * scale);
    ctx.fillStyle = "#39ff88";
    ctx.font = "bold " + Math.max(8, Math.round(9 * scale)) + 'px "Press Start 2P", monospace';
    ctx.textAlign = "center";
    ctx.fillText("PHNOM PENH RENTAL ROOM", sx + rw / 2, topY - 32 * scale);

    ctx.fillStyle = "#1b2038";
    ctx.fillRect(sx, topY, rw, rh);
    ctx.fillStyle = "#2b3254";
    ctx.fillRect(sx + 10 * scale, topY + 10 * scale, rw - 20 * scale, rh - 24 * scale);
    ctx.fillStyle = "#6e472b";
    ctx.fillRect(sx + 8 * scale, groundScreenY - 18 * scale, rw - 16 * scale, 18 * scale);

    var winX = sx + 220 * scale;
    var winY = topY + 34 * scale;
    ctx.fillStyle = "#06081d";
    ctx.fillRect(winX, winY, 96 * scale, 68 * scale);
    // Diagonal soft moonlight beam streaming onto floor
    ctx.fillStyle = "rgba(186, 230, 253, 0.08)";
    ctx.beginPath();
    ctx.moveTo(winX, winY + 68 * scale);
    ctx.lineTo(winX + 96 * scale, winY + 68 * scale);
    ctx.lineTo(winX + 40 * scale, groundScreenY - 18 * scale);
    ctx.lineTo(winX - 42 * scale, groundScreenY - 18 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(winX + 46 * scale, winY, 4 * scale, 68 * scale);
    ctx.fillRect(winX, winY + 32 * scale, 96 * scale, 4 * scale);
    ctx.fillStyle = "#fff5b8";
    ctx.fillRect(winX + 18 * scale, winY + 14 * scale, 4 * scale, 4 * scale);
    ctx.fillRect(winX + 74 * scale, winY + 18 * scale, 6 * scale, 6 * scale);
    ctx.fillRect(winX + 24 * scale, winY + 48 * scale, 4 * scale, 4 * scale);

    // Ticking Pixel Wall Clock & Colorful Mini Bookshelf
    var clkX = sx + 110 * scale;
    var clkY = topY + 42 * scale;
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(clkX, clkY, 20 * scale, 20 * scale);
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(clkX + 9 * scale, clkY + 4 * scale, 2 * scale, 7 * scale);
    ctx.fillRect(clkX + 9 * scale, clkY + 9 * scale, Math.floor(now / 500) % 2 === 0 ? 6 * scale : 4 * scale, 2 * scale);

    // Mini Bookshelf with colorful CS books
    var shX = sx + 96 * scale;
    var shY = topY + 84 * scale;
    ctx.fillStyle = "#78492a";
    ctx.fillRect(shX, shY + 14 * scale, 64 * scale, 5 * scale);
    var bookCols = ["#ef4444", "#38bdf8", "#39ff88", "#fbbf24", "#a855f7"];
    for (var bk = 0; bk < 5; bk++) {
      ctx.fillStyle = bookCols[bk];
      ctx.fillRect(shX + (6 + bk * 11) * scale, shY + (bk % 2) * 2 * scale, 8 * scale, (14 - (bk % 2) * 2) * scale);
    }

    // Cozy Pixel Floor Rug
    ctx.fillStyle = "#991b1b";
    ctx.fillRect(sx + 132 * scale, groundScreenY - 14 * scale, 82 * scale, 10 * scale);
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(sx + 138 * scale, groundScreenY - 12 * scale, 70 * scale, 6 * scale);

    var postX = sx + 32 * scale;
    var postY = topY + 38 * scale;
    ctx.fillStyle = "#004d98";
    ctx.fillRect(postX, postY, 44 * scale, 56 * scale);
    ctx.fillStyle = "#a50044";
    ctx.fillRect(postX + 8 * scale, postY, 10 * scale, 56 * scale);
    ctx.fillRect(postX + 26 * scale, postY, 10 * scale, 56 * scale);
    ctx.fillStyle = "#edbb00";
    ctx.fillRect(postX + 15 * scale, postY + 20 * scale, 14 * scale, 14 * scale);

    var fanX = sx + rw / 2;
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(fanX - 3 * scale, topY + 10 * scale, 6 * scale, 14 * scale);
    var bladeW = Math.abs(Math.cos(now * 0.012)) * 42 * scale + 8 * scale;
    ctx.fillRect(fanX - bladeW, topY + 22 * scale, bladeW * 2, 5 * scale);

    var deskX = sx + 228 * scale;
    var deskY = groundScreenY - 72 * scale;
    ctx.fillStyle = "#8c5b37";
    ctx.fillRect(deskX, deskY, 114 * scale, 10 * scale);
    ctx.fillRect(deskX + 8 * scale, deskY + 10 * scale, 8 * scale, 44 * scale);
    ctx.fillRect(deskX + 98 * scale, deskY + 10 * scale, 8 * scale, 44 * scale);
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(deskX + 18 * scale, deskY - 26 * scale, 38 * scale, 24 * scale);
    ctx.fillStyle = "#39ff88";
    ctx.fillRect(deskX + 21 * scale, deskY - 23 * scale, 32 * scale, 16 * scale);
    ctx.fillStyle = "#ffc23d";
    ctx.fillRect(deskX + 82 * scale, deskY - 34 * scale, 16 * scale, 10 * scale);
    ctx.fillStyle = "rgba(255, 210, 110, 0.16)";
    ctx.beginPath();
    ctx.moveTo(deskX + 90 * scale, deskY - 24 * scale);
    ctx.lineTo(deskX + 55 * scale, deskY);
    ctx.lineTo(deskX + 112 * scale, deskY);
    ctx.closePath();
    ctx.fill();

    var bedX = sx + 28 * scale;
    var bedY = groundScreenY - 58 * scale;
    ctx.fillStyle = "#5c3620";
    ctx.fillRect(bedX, bedY - 18 * scale, 12 * scale, 58 * scale);
    ctx.fillRect(bedX + 140 * scale, bedY, 12 * scale, 40 * scale);
    ctx.fillRect(bedX, bedY + 26 * scale, 152 * scale, 14 * scale);
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(bedX + 12 * scale, bedY + 2 * scale, 32 * scale, 14 * scale);
    ctx.fillRect(bedX + 12 * scale, bedY + 14 * scale, 128 * scale, 12 * scale);

    if (isSleeping) {
      ctx.fillStyle = "#171722";
      ctx.fillRect(bedX + 16 * scale, bedY - 4 * scale, 22 * scale, 16 * scale);
      ctx.fillStyle = "#f2be96";
      ctx.fillRect(bedX + 20 * scale, bedY + 2 * scale, 18 * scale, 12 * scale);
      ctx.fillStyle = "#171722";
      ctx.fillRect(bedX + 26 * scale, bedY + 7 * scale, 6 * scale, 2 * scale);
      ctx.fillStyle = "#004d98";
      ctx.fillRect(bedX + 38 * scale, bedY + 4 * scale, 96 * scale, 22 * scale);
      ctx.fillStyle = "#a50044";
      ctx.fillRect(bedX + 52 * scale, bedY + 4 * scale, 16 * scale, 22 * scale);
      ctx.fillRect(bedX + 84 * scale, bedY + 4 * scale, 16 * scale, 22 * scale);
      ctx.fillRect(bedX + 114 * scale, bedY + 4 * scale, 14 * scale, 22 * scale);

      var zz = ["Z", "z", "Z"];
      ctx.font = "bold " + Math.max(10, Math.round(13 * scale)) + 'px "Press Start 2P", monospace';
      for (var zi = 0; zi < 3; zi++) {
        var cyc = (now * 0.001 + zi * 0.33) % 1;
        var zx = bedX + (36 + zi * 18 + Math.sin(now * 0.004 + zi) * 6) * scale;
        var zy = bedY - (18 + cyc * 68) * scale;
        ctx.fillStyle = "rgba(186, 230, 253, " + (1 - cyc).toFixed(2) + ")";
        ctx.fillText(zz[zi], zx, zy);
      }
    } else {
      ctx.fillStyle = "#004d98";
      ctx.fillRect(bedX + 68 * scale, bedY + 8 * scale, 66 * scale, 16 * scale);
      ctx.fillStyle = "#a50044";
      ctx.fillRect(bedX + 84 * scale, bedY + 8 * scale, 16 * scale, 16 * scale);
    }
  }

  /* Traditional Khmer Culture Landmarks: Festival Arch & Chapei Musician, Apsara Pavilion & Sky Lanterns */
  function drawKhmerCulture(w, groundScreenY, cameraX, scale, nightMix, now) {
    var worldLeft = cameraX - 360;
    var worldRight = cameraX + w / scale + 360;

    // 1. Kampong Kdei Village Khmer New Year Festival Arch + Checkered Krama Flag + Chapei Elder (x ~ 2700)
    if (2700 >= worldLeft && 2700 <= worldRight) {
      var fx = (2700 - cameraX) * scale;
      // Twin golden temple poles with colorful Khmer festival bunting
      ctx.fillStyle = "#b45309";
      ctx.fillRect(fx, groundScreenY - 148 * scale, 8 * scale, 148 * scale);
      ctx.fillRect(fx + 230 * scale, groundScreenY - 148 * scale, 8 * scale, 148 * scale);
      var fCols = ["#ef4444", "#2563eb", "#facc15", "#ffffff"];
      for (var fi = 0; fi < 10; fi++) {
        ctx.fillStyle = fCols[fi % fCols.length];
        var sag = Math.sin((fi / 9) * Math.PI) * 14 * scale;
        ctx.fillRect(fx + (12 + fi * 22) * scale, groundScreenY - 142 * scale + sag, 14 * scale, 12 * scale);
      }
      // Red & white checkered Khmer Krama banner fluttering on left pole
      var kWave = Math.sin(now * 0.008) * 3 * scale;
      for (var kr = 0; kr < 4; kr++) {
        for (var kc = 0; kc < 3; kc++) {
          ctx.fillStyle = (kr + kc) % 2 === 0 ? "#dc2626" : "#f8fafc";
          ctx.fillRect(fx + (8 + kc * 8) * scale + kWave * 0.3, groundScreenY - (124 - kr * 8) * scale, 8 * scale, 8 * scale);
        }
      }
      // Seated Chapei Dang Veng Elder Musician plucking traditional Khmer lute
      var mx = fx + 120 * scale;
      var pluck = Math.sin(now * 0.014) * 2 * scale;
      ctx.fillStyle = "#92400e";
      ctx.fillRect(mx - 22 * scale, groundScreenY - 12 * scale, 48 * scale, 12 * scale); // wooden mat
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(mx - 8 * scale, groundScreenY - 34 * scale, 16 * scale, 22 * scale); // white shirt
      ctx.fillStyle = "#f2be96";
      ctx.fillRect(mx - 7 * scale, groundScreenY - 48 * scale, 14 * scale, 14 * scale);
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(mx - 7 * scale, groundScreenY - 52 * scale, 14 * scale, 5 * scale); // elder silver hair
      // Long-neck Chapei lute
      ctx.fillStyle = "#b45309";
      ctx.fillRect(mx - 12 * scale, groundScreenY - 26 * scale + pluck, 14 * scale, 12 * scale);
      ctx.fillRect(mx + 2 * scale, groundScreenY - 24 * scale + pluck, 30 * scale, 4 * scale);
      // Floating pentatonic notes
      var noteY = groundScreenY - (56 + ((now * 0.025) % 28)) * scale;
      ctx.fillStyle = "#fbbf24";
      ctx.font = "bold " + Math.max(9, Math.round(10 * scale)) + 'px "Press Start 2P", monospace';
      ctx.textAlign = "center";
      ctx.fillText("♪", mx + 24 * scale, noteY);

      ctx.fillStyle = "#0b0f26";
      ctx.fillRect(fx + 35 * scale, groundScreenY - 174 * scale, 168 * scale, 18 * scale);
      ctx.fillStyle = "#ffc23d";
      ctx.font = "bold " + Math.max(7, Math.round(8 * scale)) + 'px "Press Start 2P", monospace';
      ctx.fillText("KHMER FESTIVAL · CHAPEI", fx + 119 * scale, groundScreenY - 161 * scale);
    }

    // 2. Apsara Celestial Dance Pavilion in Siem Reap Heritage Zone (x = 6180)
    if (6180 >= worldLeft && 6180 <= worldRight) {
      var ax = (6180 - cameraX) * scale;
      // Sandstone stage + twin red/gold columns
      ctx.fillStyle = "#92400e";
      ctx.fillRect(ax, groundScreenY - 20 * scale, 168 * scale, 20 * scale);
      ctx.fillStyle = "#b91c1c";
      ctx.fillRect(ax + 12 * scale, groundScreenY - 116 * scale, 10 * scale, 96 * scale);
      ctx.fillRect(ax + 146 * scale, groundScreenY - 116 * scale, 10 * scale, 96 * scale);
      // Curved Golden Khmer Multi-Tiered Roof
      ctx.fillStyle = "#d97706";
      ctx.fillRect(ax - 8 * scale, groundScreenY - 134 * scale, 184 * scale, 18 * scale);
      ctx.fillStyle = "#fbbf24";
      ctx.fillRect(ax + 18 * scale, groundScreenY - 152 * scale, 132 * scale, 18 * scale);
      ctx.fillRect(ax + 54 * scale, groundScreenY - 168 * scale, 60 * scale, 16 * scale);
      ctx.fillRect(ax + 80 * scale, groundScreenY - 186 * scale, 8 * scale, 18 * scale); // golden spire

      // Animated Pixel Apsara Dancer swaying gracefully!
      var dx = ax + 84 * scale;
      var dy = groundScreenY - 20 * scale;
      var sway = Math.sin(now * 0.004) * 5 * scale;
      var handL = Math.sin(now * 0.006) * 7 * scale;
      var handR = Math.cos(now * 0.006) * 7 * scale;
      // Crimson & gold silk Sampot skirt
      ctx.fillStyle = "#dc2626";
      ctx.fillRect(dx - 10 * scale + sway * 0.3, dy - 30 * scale, 20 * scale, 28 * scale);
      ctx.fillStyle = "#fbbf24";
      ctx.fillRect(dx - 8 * scale + sway * 0.3, dy - 10 * scale, 16 * scale, 5 * scale);
      // Golden bodice
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(dx - 8 * scale + sway * 0.5, dy - 48 * scale, 16 * scale, 18 * scale);
      // Graceful curved Apsara arms & mudra hands
      ctx.fillStyle = "#f2be96";
      ctx.fillRect(dx - 24 * scale + sway * 0.4, dy - 52 * scale + handL, 16 * scale, 5 * scale);
      ctx.fillRect(dx + 8 * scale + sway * 0.4, dy - 52 * scale + handR, 16 * scale, 5 * scale);
      // Face & Tiered Golden Mokot Crown
      ctx.fillRect(dx - 7 * scale + sway * 0.6, dy - 62 * scale, 14 * scale, 14 * scale);
      ctx.fillStyle = "#fbbf24";
      ctx.fillRect(dx - 9 * scale + sway * 0.6, dy - 70 * scale, 18 * scale, 8 * scale);
      ctx.fillRect(dx - 5 * scale + sway * 0.6, dy - 80 * scale, 10 * scale, 10 * scale);
      ctx.fillRect(dx - 2 * scale + sway * 0.6, dy - 88 * scale, 4 * scale, 8 * scale);

      ctx.fillStyle = "#0b0f26";
      ctx.fillRect(ax + 16 * scale, groundScreenY - 208 * scale, 136 * scale, 18 * scale);
      ctx.fillStyle = "#fbbf24";
      ctx.font = "bold " + Math.max(7, Math.round(8 * scale)) + 'px "Press Start 2P", monospace';
      ctx.textAlign = "center";
      ctx.fillText("APSARA PAVILION", ax + 84 * scale, groundScreenY - 195 * scale);
    }

    // 3. Floating Golden Khmer Sky Lanterns (Khom Loy) during Twilight & Starry Night
    if (nightMix > 0.35) {
      for (var li = 0; li < 6; li++) {
        var lCyc = (now * 0.00018 + li * 0.17) % 1;
        var lx = ((li * 210 + 90 + Math.sin(now * 0.001 + li) * 28) % Math.max(300, w - 60)) + 30;
        var ly = groundScreenY - 90 - lCyc * Math.max(220, groundScreenY - 180);
        var lAlpha = Math.min(1, nightMix) * Math.sin(lCyc * Math.PI);
        ctx.save();
        ctx.globalAlpha = Math.max(0, lAlpha * 0.9);
        ctx.fillStyle = "rgba(251, 191, 36, 0.25)";
        ctx.fillRect(lx - 10, ly - 10, 26, 30);
        ctx.fillStyle = "#f59e0b";
        ctx.fillRect(lx - 4, ly - 4, 14, 18);
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(lx - 1, ly + 4, 8, 8);
        ctx.restore();
      }
    }
  }

  /* Liveable Ambient Life: Butterflies, Drifting Petals/Leaves, Warm Cafe/Home Steam */
  function drawAmbientLife(w, groundScreenY, cameraX, scale, nightMix, now) {
    // 1. Fluttering butterflies over countryside flowers & pond (worldX 400..4700)
    if (cameraX < 4900 && nightMix < 0.7) {
      var bCols = ["#ff8bd8", "#facc15", "#38bdf8", "#39ff88"];
      for (var bi = 0; bi < 6; bi++) {
        var bwX = 1100 + bi * 580 + Math.sin(now * 0.002 + bi * 1.4) * 55;
        var bsx = (bwX - cameraX) * scale;
        if (bsx < -40 || bsx > w + 40) continue;
        var bsy = groundScreenY - (42 + Math.abs(Math.cos(now * 0.003 + bi)) * 38) * scale;
        var wing = Math.sin(now * 0.02 + bi) > 0 ? 5 * scale : 2 * scale;
        ctx.fillStyle = bCols[bi % bCols.length];
        ctx.fillRect(bsx - wing, bsy, wing, 5 * scale);
        ctx.fillRect(bsx + 2 * scale, bsy, wing, 5 * scale);
      }
    }

    // 2. Drifting breeze petals / golden leaves across screen
    var leafCol = nightMix > 0.55 ? "rgba(147,197,253,0.4)" : "rgba(253,224,71,0.55)";
    ctx.fillStyle = leafCol;
    for (var li = 0; li < 9; li++) {
      var lx = ((li * 240 + now * (0.045 + (li % 3) * 0.01)) % (w + 100)) - 50;
      var ly = ((li * 95 + now * 0.025 + Math.sin(now * 0.003 + li) * 18) % Math.max(200, groundScreenY - 30));
      ctx.fillRect(lx, ly, 5, 4);
    }

    // 3. Rising warm steam wisps above Stilt Houses (1390, 2570) & Cafes (5550, 9230)
    var steamSpots = [1390, 2570, 5550, 9230];
    for (var si = 0; si < steamSpots.length; si++) {
      var ssx = (steamSpots[si] - cameraX) * scale;
      if (ssx < -60 || ssx > w + 60) continue;
      for (var p = 0; p < 3; p++) {
        var cyc = (now * 0.0009 + p * 0.33 + si * 0.2) % 1;
        var wx = ssx + Math.sin(cyc * 6 + p) * 7 * scale;
        var wy = groundScreenY - (52 + cyc * 42) * scale;
        ctx.fillStyle = "rgba(255,255,255," + ((1 - cyc) * 0.45).toFixed(2) + ")";
        ctx.fillRect(wx, wy, 6 * scale, 6 * scale);
      }
    }
  }

  /* Collectible Bobbing Iced Latte Cups */
  function drawLattePickups(w, groundScreenY, cameraX, scale, pickups, collectedMap, now) {
    if (!pickups || !pickups.length) return;
    for (var i = 0; i < pickups.length; i++) {
      var item = pickups[i];
      if (collectedMap && collectedMap[item.id]) continue;
      var sx = (item.x - cameraX) * scale;
      if (sx < -60 || sx > w + 60) continue;

      var bob = Math.sin(now * 0.005 + i) * 7 * scale;
      var baseY = groundScreenY + (item.y - 710) * scale + bob;
      var ps = Math.max(2, Math.round(3.2 * scale));

      // Warm caramel glow
      ctx.fillStyle = "rgba(251, 191, 36, 0.24)";
      ctx.fillRect(sx - 5 * ps, baseY - 12 * ps, 10 * ps, 13 * ps);
      // Green/amber straw
      ctx.fillStyle = "#39ff88";
      ctx.fillRect(sx + ps, baseY - 14 * ps, ps, 5 * ps);
      // Cup dome lid
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(sx - 3 * ps, baseY - 10 * ps, 6 * ps, 2 * ps);
      // Creamy milk swirl top + iced espresso body
      ctx.fillStyle = "#fef3c7";
      ctx.fillRect(sx - 3 * ps, baseY - 8 * ps, 6 * ps, 3 * ps);
      ctx.fillStyle = "#92400e";
      ctx.fillRect(sx - 2.5 * ps, baseY - 5 * ps, 5 * ps, 5 * ps);
      // Ice cube highlight
      ctx.fillStyle = "#bae6fd";
      ctx.fillRect(sx - ps, baseY - 7 * ps, 2 * ps, 2 * ps);

      ctx.font = "bold " + Math.max(6, Math.round(7.5 * scale)) + 'px "Press Start 2P", monospace';
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffc23d";
      ctx.fillText("LATTE+", sx, baseY + 6 * scale);
    }
  }

  /* Funny Street Accidents & Road Hazards */
  function drawAccidents(w, groundScreenY, cameraX, scale, accidents, triggeredMap, now) {
    if (!accidents || !accidents.length) return;
    for (var i = 0; i < accidents.length; i++) {
      var acc = accidents[i];
      var sx = (acc.x - cameraX) * scale;
      if (sx < -120 || sx > w + 120) continue;

      var hit = triggeredMap && triggeredMap[acc.id];
      var blink = Math.floor(now / 260) % 2 === 0;

      if (acc.type === "cow") {
        var cy = groundScreenY + 26 * scale;
        ctx.fillStyle = "rgba(0,0,0,0.35)";
        ctx.fillRect(sx - 18 * scale, cy, 44 * scale, 4 * scale);
        ctx.fillStyle = "#78350f";
        ctx.fillRect(sx - 16 * scale, cy - 26 * scale, 38 * scale, 18 * scale);
        ctx.fillRect(sx - 14 * scale, cy - 10 * scale, 5 * scale, 10 * scale);
        ctx.fillRect(sx + 14 * scale, cy - 10 * scale, 5 * scale, 10 * scale);
        ctx.fillStyle = "#fef3c7";
        ctx.fillRect(sx - 4 * scale, cy - 24 * scale, 14 * scale, 10 * scale);
        ctx.fillStyle = "#78350f";
        ctx.fillRect(sx - 24 * scale, cy - 30 * scale, 12 * scale, 12 * scale); // stubborn cow facing rider
        ctx.fillStyle = blink ? "#ffc23d" : "#ef4444";
        ctx.font = "bold " + Math.max(8, Math.round(10 * scale)) + 'px "Press Start 2P", monospace';
        ctx.textAlign = "center";
        ctx.fillText(hit ? "MOO!" : "! COW !", sx, cy - 38 * scale);
      } else if (acc.type === "pothole") {
        var py = groundScreenY + 44 * scale;
        // Blue rippling road puddle in right lane
        ctx.fillStyle = "#0284c7";
        ctx.fillRect(sx - 26 * scale, py - 4 * scale, 54 * scale, 12 * scale);
        ctx.fillStyle = "#7dd3fc";
        ctx.fillRect(sx - 16 * scale + Math.sin(now * 0.008) * 4 * scale, py, 20 * scale, 4 * scale);
        // Striped orange cone behind puddle
        ctx.fillStyle = "#f97316";
        ctx.fillRect(sx + 26 * scale, py - 24 * scale, 14 * scale, 18 * scale);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(sx + 28 * scale, py - 18 * scale, 10 * scale, 5 * scale);
      } else if (acc.type === "honk") {
        var hy = groundScreenY + 42 * scale;
        ctx.fillStyle = "#facc15";
        ctx.fillRect(sx - 10 * scale, hy - 22 * scale, 18 * scale, 22 * scale);
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(sx - 6 * scale, hy - 16 * scale, 10 * scale, 5 * scale);
        ctx.fillStyle = blink ? "#fb923c" : "#fef08a";
        ctx.font = "bold " + Math.max(7, Math.round(9 * scale)) + 'px "Press Start 2P", monospace';
        ctx.textAlign = "center";
        ctx.fillText("BEEP!)))", sx, hy - 30 * scale);
      } else if (acc.type === "banana") {
        var by = groundScreenY + 50 * scale;
        // Bright yellow pixel banana peel on right lane
        ctx.fillStyle = "#facc15";
        ctx.fillRect(sx - 12 * scale, by - 6 * scale, 22 * scale, 6 * scale);
        ctx.fillRect(sx - 6 * scale, by - 14 * scale, 8 * scale, 8 * scale);
        ctx.fillStyle = "#854d0e";
        ctx.fillRect(sx - 4 * scale, by - 16 * scale, 4 * scale, 3 * scale);
        // Wet sign cone
        ctx.fillStyle = "#eab308";
        ctx.fillRect(sx + 20 * scale, by - 26 * scale, 14 * scale, 18 * scale);
      } else if (acc.type === "bug") {
        var bugY = groundScreenY + 42 * scale;
        var skitter = hit ? 0 : Math.sin(now * 0.014) * 14 * scale;
        var bx = sx + skitter;
        if (hit) {
          ctx.fillStyle = "#39ff88";
          ctx.font = "bold " + Math.max(8, Math.round(9 * scale)) + 'px "Press Start 2P", monospace';
          ctx.textAlign = "center";
          ctx.fillText("BUG FIXED!", bx, bugY - 22 * scale);
        } else {
          ctx.fillStyle = blink ? "#ef4444" : "#f43f5e";
          ctx.fillRect(bx - 12 * scale, bugY - 14 * scale, 24 * scale, 14 * scale);
          ctx.fillRect(bx - 18 * scale, bugY - 10 * scale, 6 * scale, 4 * scale);
          ctx.fillRect(bx + 12 * scale, bugY - 10 * scale, 6 * scale, 4 * scale);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(bx - 6 * scale, bugY - 10 * scale, 4 * scale, 4 * scale);
          ctx.fillRect(bx + 2 * scale, bugY - 10 * scale, 4 * scale, 4 * scale);
          ctx.font = "bold " + Math.max(7, Math.round(8.5 * scale)) + 'px "Press Start 2P", monospace';
          ctx.textAlign = "center";
          ctx.fillStyle = "#ef4444";
          ctx.fillText("BUG!", bx, bugY - 22 * scale);
        }
      }
    }
  }

  /* Family, Friends & Tourist NPCs with Rich Role-Specific Pixel Animations */
  function drawNPCs(w, groundScreenY, cameraX, scale, heroWorldX, npcs, now) {
    if (!npcs || !npcs.length) return;
    for (var i = 0; i < npcs.length; i++) {
      var npc = npcs[i];
      var sx = (npc.x - cameraX) * scale;
      if (sx < -120 || sx > w + 120) continue;

      var near = Math.abs(heroWorldX - npc.x) < 430;
      var anim = npc.anim || "music";
      var dir = heroWorldX >= npc.x ? 1 : -1;
      var ps = Math.max(2, Math.round(4 * scale));
      var feetY = groundScreenY;

      // Continuous idle breathing + lively excited hop when near!
      var idleBreath = Math.round(Math.sin(now * 0.004 + i) * 0.5 * ps);
      var hopAmp = anim === "cheer" || anim === "camera" ? 2.2 : 1.1;
      var bob = near ? Math.round(Math.abs(Math.sin(now * 0.01 + i)) * ps * hopAmp) : idleBreath;
      var isBlinking = Math.floor(now * 0.001 + i * 0.7) % 4 === 0 && (now % 2800) < 160;

      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.fillRect(sx - 6 * ps, feetY - ps, 12 * ps, 2 * ps);

      // Animated Legs (kicking ball if football!)
      ctx.fillStyle = "#1e293b";
      if (anim === "football") {
        var kick = Math.max(0, Math.sin(now * 0.011 + i)) * 3 * ps;
        ctx.fillRect(sx - 3 * ps, feetY - 6 * ps, 2 * ps, 6 * ps);
        ctx.fillRect(sx + (1 + kick * 0.4) * ps, feetY - 6 * ps - kick * 0.5, 2 * ps, 6 * ps);
        // Juggling bouncing football right by their feet!
        var fbx = sx + dir * 8 * ps;
        var fby = feetY - (3 + Math.abs(Math.sin(now * 0.011 + i)) * 7) * ps;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(fbx, fby, 3 * ps, 3 * ps);
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(fbx + ps, fby + ps, ps, ps);
      } else {
        ctx.fillRect(sx - 3 * ps, feetY - 6 * ps, 2 * ps, 6 * ps);
        ctx.fillRect(sx + 1 * ps, feetY - 6 * ps, 2 * ps, 6 * ps);
      }

      // Shirt
      ctx.fillStyle = npc.shirt;
      ctx.fillRect(sx - 4 * ps, feetY - 14 * ps - bob, 8 * ps, 8 * ps);

      // Animated Arms by Role
      var wave = Math.sin(now * 0.015 + i) * ps * (near ? 2.4 : 1.1);
      ctx.fillStyle = "#f2be96";
      if (anim === "heart" || anim === "cheer") {
        // Double joyful arms waving!
        ctx.fillRect(sx - 6 * ps, feetY - 18 * ps - bob + wave, 2 * ps, 5 * ps);
        ctx.fillRect(sx + 4 * ps, feetY - 18 * ps - bob - wave, 2 * ps, 5 * ps);
      } else if (anim === "barista") {
        // Shaking iced latte shaker cup!
        var shake = Math.sin(now * 0.022) * 2 * ps;
        ctx.fillRect(sx + 4 * ps, feetY - 16 * ps - bob + shake, 2 * ps, 5 * ps);
        ctx.fillRect(sx - 6 * ps, feetY - 13 * ps - bob, 2 * ps, 5 * ps);
        ctx.fillStyle = "#fef3c7";
        ctx.fillRect(sx + 6 * ps, feetY - 19 * ps - bob + shake, 3 * ps, 5 * ps);
        ctx.fillStyle = "#39ff88";
        ctx.fillRect(sx + 7 * ps, baseStrawY(feetY, bob, shake, ps), ps, 2 * ps);
      } else if (anim === "code") {
        // Holding mini glowing laptop & typing!
        var typeWig = Math.floor(now / 90) % 2;
        ctx.fillRect(sx - 6 * ps, feetY - 13 * ps - bob + typeWig, 2 * ps, 4 * ps);
        ctx.fillRect(sx + 4 * ps, feetY - 13 * ps - bob - typeWig, 2 * ps, 4 * ps);
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(sx + 3 * ps, feetY - 15 * ps - bob, 5 * ps, 4 * ps);
        ctx.fillStyle = "#39ff88";
        ctx.fillRect(sx + 4 * ps, feetY - 14 * ps - bob, 3 * ps, 2 * ps);
      } else if (anim === "lantern") {
        // Warm glowing golden lantern held out at night
        var swayL = Math.sin(now * 0.005) * ps;
        ctx.fillRect(sx - 6 * ps, feetY - 15 * ps - bob, 2 * ps, 5 * ps);
        ctx.fillRect(sx + 4 * ps, feetY - 15 * ps - bob, 2 * ps, 5 * ps);
        ctx.fillStyle = "#fbbf24";
        ctx.fillRect(sx - 7 * ps + swayL, feetY - 10 * ps - bob, 3 * ps, 4 * ps);
        ctx.fillStyle = "rgba(251,191,36,0.28)";
        ctx.fillRect(sx - 9 * ps + swayL, feetY - 12 * ps - bob, 7 * ps, 8 * ps);
      } else {
        ctx.fillRect(sx - 6 * ps, feetY - (near ? 18 : 15) * ps - bob + wave, 2 * ps, 5 * ps);
        ctx.fillRect(sx + 4 * ps, feetY - 13 * ps - bob, 2 * ps, 5 * ps);
      }

      // Camera flash for tourists!
      if (npc.role === "tourist") {
        ctx.fillStyle = "#111827";
        ctx.fillRect(sx + dir * 3 * ps, feetY - 15 * ps - bob, 4 * ps, 3 * ps);
        if (Math.floor(now / 420 + i) % 3 === 0) {
          ctx.fillStyle = "#fef08a";
          ctx.fillRect(sx + dir * 6 * ps, feetY - 17 * ps - bob, 5 * ps, 5 * ps);
        }
      }

      // Head + blinking eyes facing Soy Seangly
      ctx.fillStyle = "#f2be96";
      ctx.fillRect(sx - 4 * ps, feetY - 21 * ps - bob, 8 * ps, 7 * ps);
      ctx.fillStyle = npc.hair || "#171722";
      ctx.fillRect(sx - 4 * ps, feetY - 23 * ps - bob, 8 * ps, 3 * ps);
      ctx.fillStyle = "#111827";
      if (!isBlinking) {
        var eyeOff = dir > 0 ? 0 : -1 * ps;
        ctx.fillRect(sx - 2 * ps + eyeOff, feetY - 19 * ps - bob, ps, ps);
        ctx.fillRect(sx + 1 * ps + eyeOff, feetY - 19 * ps - bob, ps, ps);
      } else {
        ctx.fillRect(sx - 2 * ps, feetY - 18.5 * ps - bob, 4 * ps, 1);
      }

      // Floating animated role icon above head (♥, ♪, { }) when active!
      if (near && (anim === "heart" || anim === "music" || anim === "code")) {
        var iconCyc = (now * 0.0014 + i * 0.3) % 1;
        var iy = feetY - (25 + iconCyc * 12) * ps - bob;
        ctx.font = "bold " + Math.max(8, Math.round(9 * scale)) + 'px "Press Start 2P", monospace';
        ctx.textAlign = "center";
        ctx.fillStyle = anim === "heart" ? "#ff6b9d" : anim === "code" ? "#39ff88" : "#38bdf8";
        ctx.fillText(anim === "heart" ? "♥" : anim === "code" ? "{}" : "♪", sx + 7 * ps, iy);
      }

      ctx.font = "bold " + Math.max(7, Math.round(8 * scale)) + 'px "Press Start 2P", monospace';
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(11,15,38,0.85)";
      var nameW = Math.max(66, npc.name.length * 8.5) * scale;
      ctx.fillRect(sx - nameW / 2, feetY - 3 * ps, nameW, 11 * scale);
      ctx.fillStyle = npc.shirt;
      ctx.fillText(npc.name, sx, feetY + 5 * scale);

      if (near) {
        var fontPx = Math.max(8, Math.round(10 * scale));
        ctx.font = "bold " + fontPx + 'px "Press Start 2P", monospace';
        var tw = ctx.measureText(npc.say).width + 20 * scale;
        var bh = 26 * scale;
        var bbx = sx - tw / 2;
        var bby = feetY - 32 * ps - bob - bh;
        ctx.fillStyle = "#0b0f26";
        ctx.fillRect(bbx + 3, bby + 3, tw, bh);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(bbx, bby, tw, bh);
        ctx.strokeStyle = "#0b0f26";
        ctx.lineWidth = Math.max(2, Math.round(2 * scale));
        ctx.strokeRect(bbx, bby, tw, bh);
        ctx.fillStyle = "#0b0f26";
        ctx.fillText(npc.say, sx, bby + bh * 0.68);
      }
    }
  }

  function baseStrawY(feetY, bob, shake, ps) {
    return feetY - 21 * ps - bob + shake;
  }

  /* Age-Progression Character Sprites */
  function drawBabySprite(heroScreenX, groundScreenY, scale, walkPhase, facing, jumpOffset) {
    var ps = Math.max(2, Math.round(4 * scale));
    var y = groundScreenY + 26 * scale - jumpOffset;
    ctx.save();
    ctx.translate(heroScreenX, y);
    ctx.scale(facing, 1);

    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.fillRect(-8 * ps, -ps, 16 * ps, 2 * ps);

    var crawl = Math.sin(walkPhase) * 2 * ps;
    ctx.fillStyle = "#ffc23d";
    ctx.fillRect(-7 * ps, -7 * ps, 11 * ps, 5 * ps);
    ctx.fillStyle = "#f2be96";
    ctx.fillRect(2 * ps + crawl * 0.5, -4 * ps, 3 * ps, 4 * ps);
    ctx.fillRect(-7 * ps - crawl * 0.5, -3 * ps, 3 * ps, 3 * ps);
    ctx.fillStyle = "#f2be96";
    ctx.fillRect(2 * ps, -14 * ps, 8 * ps, 8 * ps);
    ctx.fillStyle = "#171722";
    ctx.fillRect(3 * ps, -15 * ps, 5 * ps, 2 * ps);
    ctx.fillRect(7 * ps, -11 * ps, 2 * ps, 2 * ps);
    ctx.fillStyle = "#ff85a1";
    ctx.fillRect(7 * ps, -8 * ps, 2 * ps, ps);
    ctx.restore();
  }

  function drawKidSprite(heroScreenX, groundScreenY, scale, walkPhase, facing, jumpOffset, heroWorldX) {
    var ps = Math.max(2, Math.round(4.4 * scale));
    var laneOffset = heroWorldX >= 3820 ? 16 * scale : 28 * scale;
    var y = groundScreenY + laneOffset - jumpOffset;
    var swing = Math.sin(walkPhase) * 2.4;
    ctx.save();
    ctx.translate(heroScreenX, y);
    ctx.scale(facing, 1);

    ctx.fillStyle = "rgba(0,0,0,0.38)";
    ctx.fillRect(-6 * ps, -ps, 12 * ps, 2 * ps);

    ctx.fillStyle = "#1e3a8a";
    ctx.fillRect((-3 + swing * 0.5) * ps, -7 * ps, 2.5 * ps, 5 * ps);
    ctx.fillRect((1 - swing * 0.5) * ps, -7 * ps, 2.5 * ps, 5 * ps);
    ctx.fillStyle = "#f2be96";
    ctx.fillRect((-3 + swing * 0.5) * ps, -2 * ps, 2.5 * ps, 2 * ps);
    ctx.fillRect((1 - swing * 0.5) * ps, -2 * ps, 2.5 * ps, 2 * ps);

    ctx.fillStyle = "#ef4444";
    ctx.fillRect(-6 * ps, -14 * ps, 3 * ps, 7 * ps);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-3.5 * ps, -14 * ps, 7 * ps, 7 * ps);
    ctx.fillStyle = "#2563eb";
    ctx.fillRect(ps, -13 * ps, 1.5 * ps, 4 * ps);

    ctx.fillStyle = "#f2be96";
    ctx.fillRect(-3 * ps, -21 * ps, 7 * ps, 7 * ps);
    ctx.fillStyle = "#171722";
    ctx.fillRect(-3.5 * ps, -23 * ps, 8 * ps, 3 * ps);
    ctx.fillRect(2 * ps, -19 * ps, 1.5 * ps, 1.5 * ps);
    ctx.restore();
  }

  /* Cambodian Monsoon Rain Shower for Hard-Life Grit Stretches */
  function drawMonsoonRain(w, groundScreenY, heroWorldX, now) {
    var inRain = (heroWorldX >= 6200 && heroWorldX <= 7900) || (heroWorldX >= 9100 && heroWorldX <= 10150);
    if (!inRain) return;
    ctx.save();
    ctx.fillStyle = "rgba(186, 230, 253, 0.42)";
    for (var r = 0; r < 58; r++) {
      var rx = ((r * 137 - now * 0.35) % (w + 160) + (w + 160)) % (w + 160) - 80;
      var ry = ((r * 89 + now * 0.68) % (groundScreenY + 40));
      ctx.fillRect(rx, ry, 2, 13);
      ctx.fillRect(rx - 2, ry + 11, 2, 5);
    }
    ctx.restore();
  }

  /* White Honda Scoopy riding clearly on the RIGHT-HAND (lower/near) lane below center dashes! */
  function drawScoopyHero(heroScreenX, roadSurfaceY, scale, walkPhase, facing, jumpOffset, speed, outfitMode, nightMix, now) {
    // Center divider is at +30*scale; Right-hand driving lane is +34..+62*scale
    var vib = Math.sin((now || 0) * 0.045) * 0.9 * scale;
    var rideY = roadSurfaceY + 52 * scale - jumpOffset + vib;
    var wheelie = jumpOffset > 6 ? -0.14 : Math.max(-0.08, Math.min(0.06, -speed * 0.002));
    var ps = Math.max(2.6, Math.round(4.6 * scale));

    ctx.save();
    ctx.translate(heroScreenX, rideY);
    ctx.scale(facing, 1);
    ctx.rotate(wheelie);

    // High-speed pixel wind streaks when cruising
    if (Math.abs(speed) > 2.2) {
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.fillRect(-24 * ps, -22 * ps, 9 * ps, ps);
      ctx.fillRect(-28 * ps, -14 * ps, 11 * ps, ps);
      ctx.fillRect(-20 * ps, -6 * ps, 7 * ps, ps);
    }

    ctx.fillStyle = "rgba(0,0,0,0.48)";
    ctx.fillRect(-13 * ps, -ps, 26 * ps, 2.5 * ps);

    if (nightMix > 0.25) {
      ctx.fillStyle = "rgba(255, 245, 175, " + (0.28 * nightMix).toFixed(2) + ")";
      ctx.beginPath();
      ctx.moveTo(11 * ps, -11 * ps);
      ctx.lineTo(42 * ps, -20 * ps);
      ctx.lineTo(42 * ps, 2 * ps);
      ctx.closePath();
      ctx.fill();
    }

    // Blinking red taillight
    ctx.fillStyle = Math.floor((now || 0) / 280) % 2 === 0 ? "#ef4444" : "#991b1b";
    ctx.fillRect(-12 * ps, -11 * ps, 2 * ps, 3 * ps);

    ctx.fillStyle = "#0f172a";
    ctx.fillRect(-11 * ps, -6 * ps, 6 * ps, 6 * ps);
    ctx.fillRect(5 * ps, -6 * ps, 6 * ps, 6 * ps);
    ctx.fillStyle = Math.floor(walkPhase) % 2 === 0 ? "#cbd5e1" : "#94a3b8";
    ctx.fillRect(-9 * ps, -4 * ps, 2 * ps, 2 * ps);
    ctx.fillRect(7 * ps, -4 * ps, 2 * ps, 2 * ps);

    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(-12 * ps, -5 * ps, 5 * ps, 2 * ps);

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-11 * ps, -11 * ps, 14 * ps, 6 * ps);
    ctx.fillRect(2 * ps, -13 * ps, 7 * ps, 8 * ps);
    ctx.fillRect(6 * ps, -16 * ps, 4 * ps, 4 * ps);
    // Chrome rearview mirror & glossy fairing highlight
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(7 * ps, -20 * ps, 1.5 * ps, 4 * ps);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(6 * ps, -22 * ps, 3 * ps, 2 * ps);
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(5 * ps, -7 * ps, 7 * ps, 2 * ps); // front fender
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(-9 * ps, -8 * ps, 10 * ps, 2 * ps);
    ctx.fillStyle = "#78350f";
    ctx.fillRect(-9 * ps, -13 * ps, 9 * ps, 2.5 * ps);
    ctx.fillStyle = "#ffe57f";
    ctx.fillRect(9 * ps, -12 * ps, 2.5 * ps, 3 * ps);

    ctx.fillStyle = "#0f172a";
    ctx.fillRect(-3 * ps, -13 * ps, 4 * ps, 6 * ps);
    ctx.fillStyle = "#f2be96";
    ctx.fillRect(-1 * ps, -7 * ps, 3 * ps, 2 * ps);

    if (outfitMode === "scoopy-hs") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-5 * ps, -22 * ps, 7 * ps, 9 * ps);
      ctx.fillStyle = "#2563eb";
      ctx.fillRect(0, -21 * ps, 2 * ps, 5 * ps);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(-7 * ps, -21 * ps, 2.5 * ps, 7 * ps);
    } else if (outfitMode === "scoopy-ais") {
      ctx.fillStyle = "#881337";
      ctx.fillRect(-5 * ps, -22 * ps, 7 * ps, 9 * ps);
      ctx.fillStyle = "#fde68a";
      ctx.fillRect(-2 * ps, -21 * ps, 2 * ps, 4 * ps);
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(-7 * ps, -21 * ps, 2.5 * ps, 7 * ps);
    } else {
      ctx.fillStyle = "#004d98";
      ctx.fillRect(-5 * ps, -22 * ps, 7 * ps, 9 * ps);
      ctx.fillStyle = "#a50044";
      ctx.fillRect(-4 * ps, -22 * ps, 2.5 * ps, 9 * ps);
      ctx.fillRect(0, -22 * ps, 2 * ps, 9 * ps);
      ctx.fillStyle = "#edbb00";
      ctx.fillRect(0, -19 * ps, 1.5 * ps, 2 * ps);
    }

    ctx.fillStyle = "#f2be96";
    ctx.fillRect(2 * ps, -19 * ps, 5 * ps, 2.5 * ps);

    ctx.fillStyle = "#f2be96";
    ctx.fillRect(-4 * ps, -29 * ps, 7 * ps, 7 * ps);
    ctx.fillStyle = outfitMode === "scoopy-barca" ? "#f8fafc" : "#171722";
    ctx.fillRect(-5 * ps, -32 * ps, 8 * ps, 3.5 * ps);
    ctx.fillStyle = "#171722";
    ctx.fillRect(1 * ps, -27 * ps, 1.5 * ps, 1.5 * ps);
    ctx.restore();
  }

  function drawWalkBarcaHero(heroScreenX, groundScreenY, scale, walkPhase, facing, jumpOffset) {
    var ps = Math.max(2.6, Math.round(5.0 * scale));
    var y = groundScreenY + 46 * scale - jumpOffset;
    var swing = Math.sin(walkPhase) * 2.6;
    ctx.save();
    ctx.translate(heroScreenX, y);
    ctx.scale(facing, 1);

    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.fillRect(-7 * ps, -ps, 14 * ps, 2 * ps);

    ctx.fillStyle = "#004d98";
    ctx.fillRect((-3 + swing * 0.45) * ps, -9 * ps, 3 * ps, 5 * ps);
    ctx.fillRect((1 - swing * 0.45) * ps, -9 * ps, 3 * ps, 5 * ps);
    ctx.fillStyle = "#f2be96";
    ctx.fillRect((-3 + swing * 0.45) * ps, -4 * ps, 2.5 * ps, 2 * ps);
    ctx.fillRect((1 - swing * 0.45) * ps, -4 * ps, 2.5 * ps, 2 * ps);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect((-3 + swing * 0.45) * ps, -2 * ps, 3.5 * ps, 2 * ps);
    ctx.fillRect((1 - swing * 0.45) * ps, -2 * ps, 3.5 * ps, 2 * ps);

    ctx.fillStyle = "#004d98";
    ctx.fillRect(-4.5 * ps, -18 * ps, 9 * ps, 10 * ps);
    ctx.fillStyle = "#a50044";
    ctx.fillRect(-3.5 * ps, -18 * ps, 3 * ps, 10 * ps);
    ctx.fillRect(1.5 * ps, -18 * ps, 3 * ps, 10 * ps);
    ctx.fillStyle = "#edbb00";
    ctx.fillRect(0, -14 * ps, 2 * ps, 2 * ps);

    ctx.fillStyle = "#f2be96";
    ctx.fillRect((-1 - swing * 0.35) * ps, -16 * ps, 2.5 * ps, 6 * ps);

    ctx.fillStyle = "#f2be96";
    ctx.fillRect(-4 * ps, -26 * ps, 8 * ps, 8 * ps);
    ctx.fillStyle = "#171722";
    ctx.fillRect(-4.5 * ps, -28 * ps, 9 * ps, 3.5 * ps);
    ctx.fillRect(2 * ps, -24 * ps, 1.5 * ps, 2 * ps);
    ctx.restore();
  }

  function updateAndDrawParticles(cameraX, scale, groundScreenY, dt) {
    var step = Math.min(2.5, (dt || 0.0167) * 60);
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.x += p.vx * step;
      p.y += p.vy * step;
      p.vy += 0.14 * step;
      p.life -= p.decay * step;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      var px = (p.x - cameraX) * scale;
      var py = groundScreenY + (p.y - 710) * scale;
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.fillRect(px, py, p.size * scale, p.size * scale);
      ctx.globalAlpha = 1;
    }

    for (var j = textPopups.length - 1; j >= 0; j--) {
      var tp = textPopups[j];
      tp.y -= 0.7 * step;
      tp.life -= 0.016 * step;
      if (tp.life <= 0) {
        textPopups.splice(j, 1);
        continue;
      }
      var tx = (tp.x - cameraX) * scale;
      var ty = groundScreenY + (tp.y - 710) * scale;
      ctx.save();
      ctx.globalAlpha = Math.max(0, tp.life);
      ctx.font = "bold " + Math.max(9, Math.round(12 * scale)) + 'px "Press Start 2P", monospace';
      ctx.textAlign = "center";
      ctx.fillStyle = "#000000";
      ctx.fillText(tp.text, tx + 2, ty + 2);
      ctx.fillStyle = tp.color;
      ctx.fillText(tp.text, tx, ty);
      ctx.restore();
    }
  }

  /* Rich Roadside Street Graphics: Cambodian Noodle/BBQ Carts, Cycling Traffic Lights & Power Lines */
  function drawRoadsideProps(w, groundScreenY, cameraX, scale, nightMix, now) {
    var worldLeft = cameraX - 300;
    var worldRight = cameraX + w / scale + 300;

    // 1. Utility Poles & Drooping Pixel Power Lines along the Highway (5000..13600)
    var pStart = Math.max(5000, Math.floor(worldLeft / 520) * 520);
    for (var px = pStart; px < Math.min(13600, worldRight); px += 520) {
      var psx = (px - cameraX) * scale;
      ctx.fillStyle = "#334155";
      ctx.fillRect(psx, groundScreenY - 196 * scale, 5 * scale, 196 * scale);
      ctx.fillRect(psx - 14 * scale, groundScreenY - 190 * scale, 33 * scale, 4 * scale);
      // Drooping pixel wire to next pole
      ctx.fillStyle = nightMix > 0.5 ? "rgba(148,163,184,0.22)" : "rgba(30,41,59,0.38)";
      for (var seg = 0; seg < 16; seg++) {
        var frac = seg / 16;
        var wx = psx + frac * 520 * scale;
        var sag = Math.sin(frac * Math.PI) * 20 * scale;
        ctx.fillRect(wx, groundScreenY - 188 * scale + sag, 34 * scale, 2);
      }
    }

    // 2. Cambodian Street-Food Carts (Noodle & BBQ Cart with Warm Lantern & Plastic Stools)
    var cartXs = [5800, 9680];
    for (var ci = 0; ci < cartXs.length; ci++) {
      var cx0 = cartXs[ci];
      if (cx0 < worldLeft || cx0 > worldRight) continue;
      var csx = (cx0 - cameraX) * scale;
      // Red plastic stools
      ctx.fillStyle = "#dc2626";
      ctx.fillRect(csx - 24 * scale, groundScreenY - 14 * scale, 14 * scale, 14 * scale);
      ctx.fillRect(csx + 86 * scale, groundScreenY - 14 * scale, 14 * scale, 14 * scale);
      // Steel food cart body + glowing glass showcase + wheels
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(csx + 8 * scale, groundScreenY - 10 * scale, 12 * scale, 10 * scale);
      ctx.fillRect(csx + 56 * scale, groundScreenY - 10 * scale, 12 * scale, 10 * scale);
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(csx + 4 * scale, groundScreenY - 46 * scale, 68 * scale, 36 * scale);
      ctx.fillStyle = "#fde68a";
      ctx.fillRect(csx + 12 * scale, groundScreenY - 40 * scale, 52 * scale, 20 * scale);
      // Striped red/yellow awning + hanging warm bulb
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(csx - 4 * scale, groundScreenY - 68 * scale, 84 * scale, 14 * scale);
      ctx.fillStyle = "#fbbf24";
      ctx.fillRect(csx + 34 * scale, groundScreenY - 54 * scale, 8 * scale, 8 * scale);
      // Sizzling BBQ smoke wisps
      var smk = (now * 0.001 + ci) % 1;
      ctx.fillStyle = "rgba(255,255,255," + ((1 - smk) * 0.5).toFixed(2) + ")";
      ctx.fillRect(csx + 24 * scale, groundScreenY - (74 + smk * 28) * scale, 8 * scale, 8 * scale);
      ctx.fillStyle = "#0b0f26";
      ctx.fillRect(csx - 6 * scale, groundScreenY - 88 * scale, 88 * scale, 15 * scale);
      ctx.fillStyle = "#fbbf24";
      ctx.font = "bold " + Math.max(6, Math.round(7 * scale)) + 'px "Press Start 2P", monospace';
      ctx.textAlign = "center";
      ctx.fillText("KHMER BBQ", csx + 38 * scale, groundScreenY - 77 * scale);
    }

    // 3. Animated Cycling Pixel Traffic Lights at Phnom Penh Intersections
    var tlXs = [7880, 9880];
    var phase = Math.floor(now / 1800) % 3; // 0=green, 1=yellow, 2=red
    for (var ti = 0; ti < tlXs.length; ti++) {
      var tx0 = tlXs[ti];
      if (tx0 < worldLeft || tx0 > worldRight) continue;
      var tsx = (tx0 - cameraX) * scale;
      ctx.fillStyle = "#334155";
      ctx.fillRect(tsx, groundScreenY - 144 * scale, 7 * scale, 144 * scale);
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(tsx - 6 * scale, groundScreenY - 154 * scale, 19 * scale, 46 * scale);
      // Red / Yellow / Green bulbs
      ctx.fillStyle = phase === 2 ? "#ef4444" : "#450a0a";
      ctx.fillRect(tsx - 1 * scale, groundScreenY - 148 * scale, 9 * scale, 9 * scale);
      ctx.fillStyle = phase === 1 ? "#facc15" : "#422006";
      ctx.fillRect(tsx - 1 * scale, groundScreenY - 135 * scale, 9 * scale, 9 * scale);
      ctx.fillStyle = phase === 0 ? "#39ff88" : "#052e16";
      ctx.fillRect(tsx - 1 * scale, groundScreenY - 122 * scale, 9 * scale, 9 * scale);
      // Soft halo on active bulb
      var haloCol = phase === 2 ? "rgba(239,68,68,0.28)" : phase === 1 ? "rgba(250,204,21,0.28)" : "rgba(57,255,136,0.28)";
      var haloY = phase === 2 ? -153 : phase === 1 ? -140 : -127;
      ctx.fillStyle = haloCol;
      ctx.fillRect(tsx - 6 * scale, groundScreenY + haloY * scale, 19 * scale, 19 * scale);
    }
  }

  /* Painterly Depth Mist separating Distant Mountains from Midground Landmarks */
  function drawAtmosphericMist(w, groundScreenY, nightMix, sunsetMix) {
    var mistCol =
      nightMix > 0.55
        ? "rgba(22, 30, 82, 0.34)"
        : sunsetMix > 0.3
          ? "rgba(255, 168, 128, 0.28)"
          : "rgba(186, 224, 255, 0.28)";
    var g = ctx.createLinearGradient(0, groundScreenY - 135, 0, groundScreenY);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, mistCol);
    ctx.fillStyle = g;
    ctx.fillRect(0, groundScreenY - 135, w, 135);
  }

  /* Shimmering Neon & Streetlamp Reflections on Wet / Night Phnom Penh Asphalt */
  function drawWetRoadReflections(w, groundScreenY, cameraX, scale, heroWorldX, nightMix, now) {
    var isWet = (heroWorldX >= 6200 && heroWorldX <= 7900) || nightMix > 0.35;
    if (!isWet) return;
    var hwyStart = Math.max(0, (4620 - cameraX) * scale);
    var hwyEnd = Math.min(w, (14650 - cameraX) * scale);
    if (hwyEnd <= hwyStart) return;

    var cols = ["rgba(255,224,125,0.22)", "rgba(56,189,248,0.18)", "rgba(255,139,216,0.16)"];
    var step = 110 * scale;
    var off = (cameraX * scale) % step;
    for (var rx = hwyStart - off; rx < hwyEnd; rx += step) {
      if (rx < hwyStart) continue;
      var idx = Math.abs(Math.floor((rx + cameraX * scale) / step)) % cols.length;
      var shimmer = Math.sin(now * 0.006 + rx * 0.05) * 6 * scale;
      ctx.fillStyle = cols[idx];
      ctx.fillRect(rx + shimmer, groundScreenY + 12 * scale, 26 * scale, 4 * scale);
      ctx.fillRect(rx - shimmer * 0.6 + 8 * scale, groundScreenY + 42 * scale, 32 * scale, 5 * scale);
    }
  }

  /* Fast-Moving Foreground Parallax Silhouette Tufts & Bokeh Depth */
  function drawForegroundParallax(w, h, groundScreenY, cameraX, scale, nightMix, now) {
    var fgScroll = cameraX * 1.26 * scale;
    var step = 220;
    var off = fgScroll % step;
    var grassCol = nightMix > 0.55 ? "#070b1f" : "#11331e";
    var tipCol = nightMix > 0.55 ? "#131e47" : "#1e5932";

    for (var x = -off; x < w + step; x += step) {
      ctx.fillStyle = grassCol;
      ctx.fillRect(x, h - 22, 18, 22);
      ctx.fillRect(x + 10, h - 30, 8, 30);
      ctx.fillStyle = tipCol;
      ctx.fillRect(x + 12, h - 34, 4, 8);
    }

    // Subtle cinematic edge vignette framing the stage
    var vig = ctx.createRadialGradient(w * 0.5, h * 0.48, Math.min(w, h) * 0.36, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, nightMix > 0.5 ? "rgba(2, 4, 18, 0.42)" : "rgba(10, 14, 34, 0.24)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
    void groundScreenY;
    void now;
  }

  function render(opts) {
    if (!ctx || !canvas) return;
    var w = window.innerWidth;
    var h = window.innerHeight;
    var cameraX = opts.cameraX || 0;
    var scale = opts.scale || 1;
    var groundScreenY = opts.groundScreenY || Math.round(h * 0.78);
    var zones = opts.zones || [];
    var heroScreenX = opts.heroScreenX || Math.round(w * 0.2);
    var heroWorldX = opts.heroWorldX || cameraX + heroScreenX / scale;
    var stageMode = opts.stageMode || "walk-barca";
    var vibe = opts.vibe || "auto";
    var now = opts.now || performance.now();

    var skyState = computeSkyState(heroWorldX, zones, vibe);
    var nightMix = skyState.nightMix;

    drawSky(w, groundScreenY, heroWorldX, zones, vibe, now);
    drawDistantSilhouettes(w, groundScreenY, cameraX, scale, nightMix, now);
    drawAtmosphericMist(w, groundScreenY, nightMix, skyState.sunsetMix);
    drawArchitectureAndMonuments(w, groundScreenY, cameraX, scale, nightMix, now);
    drawKhmerCulture(w, groundScreenY, cameraX, scale, nightMix, now);
    drawRoadsideProps(w, groundScreenY, cameraX, scale, nightMix, now);
    drawNatureAndRoadside(w, groundScreenY, cameraX, scale, nightMix, now);
    drawCampusLandmarks(w, groundScreenY, cameraX, scale);
    drawRentalRoom(w, groundScreenY, cameraX, scale, now, stageMode === "sleeping");
    drawGround(w, h, groundScreenY, cameraX, scale, nightMix);
    drawWetRoadReflections(w, groundScreenY, cameraX, scale, heroWorldX, nightMix, now);
    drawPondAndBridge(w, groundScreenY, cameraX, scale, nightMix, now);
    drawAmbientLife(w, groundScreenY, cameraX, scale, nightMix, now);
    drawAccidents(w, groundScreenY, cameraX, scale, opts.accidents, opts.triggeredAccidents, now);
    drawLattePickups(w, groundScreenY, cameraX, scale, opts.lattePickups, opts.collectedLattes, now);
    drawAnimalsAndVehicles(w, groundScreenY, cameraX, scale, now, nightMix);
    drawNPCs(w, groundScreenY, cameraX, scale, heroWorldX, opts.npcs, now);

    if (nightMix > 0.3) {
      for (var fi = 0; fi < fireflies.length; fi++) {
        var ff = fireflies[fi];
        var fx = (ff.x + Math.sin(now * 0.002 + ff.phase) * 18) % w;
        var fy = Math.min(groundScreenY - 12, ff.y + Math.cos(now * 0.0025 + ff.phase) * 12);
        var fa = (0.35 + 0.55 * Math.sin(now * 0.006 + ff.phase)) * nightMix;
        ctx.fillStyle = "rgba(190, 255, 110, " + fa.toFixed(2) + ")";
        ctx.fillRect(fx, fy, 4, 4);
      }
    }

    if (stageMode === "baby") {
      drawBabySprite(heroScreenX, groundScreenY, scale, opts.walkPhase || 0, opts.facing || 1, opts.jumpOffset || 0);
    } else if (stageMode === "kid") {
      drawKidSprite(heroScreenX, groundScreenY, scale, opts.walkPhase || 0, opts.facing || 1, opts.jumpOffset || 0, heroWorldX);
    } else if (stageMode === "scoopy-hs" || stageMode === "scoopy-ais" || stageMode === "scoopy-barca") {
      drawScoopyHero(
        heroScreenX,
        groundScreenY,
        scale,
        opts.walkPhase || 0,
        opts.facing || 1,
        opts.jumpOffset || 0,
        opts.speed || 0,
        stageMode,
        nightMix,
        now
      );
    } else if (stageMode !== "sleeping") {
      drawWalkBarcaHero(heroScreenX, groundScreenY, scale, opts.walkPhase || 0, opts.facing || 1, opts.jumpOffset || 0);
    }

    drawMonsoonRain(w, groundScreenY, heroWorldX, now);
    updateAndDrawParticles(cameraX, scale, groundScreenY, opts.dt);
    drawForegroundParallax(w, h, groundScreenY, cameraX, scale, nightMix, now);
  }

  window.SeanglyPixelWorld = {
    init: init,
    render: render,
    spawnBurst: spawnBurst,
    spawnConfetti: spawnConfetti,
    spawnPuff: spawnPuff,
    spawnTextPopup: spawnTextPopup
  };
})();
