/* ============================================================================
   SEANGLY.EXE — 8-BIT RETRO WEB AUDIO SYNTHESIZER
   Muted by default until user enables SFX in the HUD.
   ============================================================================ */

(function () {
  "use strict";

  var ctx = null;
  var enabled = false;

  function ensureCtx() {
    if (!ctx) {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function tone(freq, duration, type, volume, delay) {
    if (!enabled) return;
    var c = ensureCtx();
    if (!c) return;
    try {
      var t0 = c.currentTime + (delay || 0);
      var osc = c.createOscillator();
      var gain = c.createGain();
      osc.type = type || "square";
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(volume || 0.04, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t0);
      osc.stop(t0 + duration + 0.01);
    } catch (_) {}
  }

  window.SeanglySFX = {
    isEnabled: function () {
      return enabled;
    },
    toggle: function () {
      enabled = !enabled;
      if (enabled) {
        ensureCtx();
        tone(660, 0.06, "square", 0.04, 0);
        tone(880, 0.08, "square", 0.04, 0.06);
      }
      return enabled;
    },
    click: function () {
      tone(520, 0.045, "square", 0.035, 0);
    },
    jump: function () {
      tone(340, 0.05, "triangle", 0.045, 0);
      tone(620, 0.09, "triangle", 0.04, 0.045);
    },
    coin: function () {
      tone(988, 0.06, "square", 0.04, 0);
      tone(1319, 0.14, "square", 0.04, 0.06);
    },
    sip: function () {
      tone(587, 0.045, "triangle", 0.05, 0);
      tone(880, 0.055, "triangle", 0.05, 0.04);
      tone(1174, 0.11, "triangle", 0.045, 0.09);
    },
    bump: function () {
      tone(220, 0.06, "sawtooth", 0.045, 0);
      tone(150, 0.12, "square", 0.04, 0.055);
    },
    levelUp: function () {
      tone(523.25, 0.07, "triangle", 0.05, 0);
      tone(659.25, 0.07, "triangle", 0.05, 0.07);
      tone(783.99, 0.07, "triangle", 0.05, 0.14);
      tone(1046.5, 0.16, "square", 0.035, 0.21);
    },
    celebrate: function () {
      tone(523.25, 0.08, "square", 0.032, 0);
      tone(659.25, 0.08, "square", 0.032, 0.07);
      tone(783.99, 0.08, "square", 0.032, 0.14);
      tone(1046.5, 0.14, "square", 0.038, 0.21);
      tone(1318.5, 0.22, "triangle", 0.05, 0.29);
    }
  };
})();
