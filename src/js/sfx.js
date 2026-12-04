/* ============================================================================
   SEANGLY.EXE — KHMER PINPEAT / RONEAT EK & 8-BIT WEB AUDIO SYNTHESIZER
   - Traditional Khmer Pentatonic Melody Loop (Roneat Ek bamboo xylophone,
     plucked Chapei Dang Veng bass, soft Chhing cymbals & Skor drum pulse)
   - Muted by default until user clicks ♪ KHMER or SFX in the HUD
   ============================================================================ */

(function () {
  "use strict";

  var ctx = null;
  var enabled = false;
  var musicEnabled = false;
  var musicTimer = null;
  var melodyStep = 0;

  // Authentic Khmer pentatonic scale (C D E G A) across 2 octaves
  var RONEAT = {
    C5: 523.25,
    D5: 587.33,
    E5: 659.25,
    G5: 783.99,
    A5: 880.0,
    C6: 1046.5,
    D6: 1174.66,
    E6: 1318.51
  };
  var CHAPEI = {
    C3: 130.81,
    G3: 196.0,
    A3: 220.0,
    D3: 146.83
  };

  // Graceful traditional Khmer-inspired 16-beat Pinpeat phrase
  var MELODY = [
    RONEAT.E5, RONEAT.G5, RONEAT.A5, RONEAT.G5,
    RONEAT.E5, RONEAT.D5, RONEAT.C5, RONEAT.D5,
    RONEAT.E5, RONEAT.G5, RONEAT.C6, RONEAT.A5,
    RONEAT.G5, RONEAT.E5, RONEAT.D5, RONEAT.C5,
    RONEAT.G5, RONEAT.A5, RONEAT.C6, RONEAT.D6,
    RONEAT.C6, RONEAT.A5, RONEAT.G5, RONEAT.E5,
    RONEAT.D5, RONEAT.E5, RONEAT.G5, RONEAT.A5,
    RONEAT.G5, RONEAT.E5, RONEAT.D5, RONEAT.C5
  ];

  var BASS = [
    CHAPEI.C3, 0, CHAPEI.G3, 0,
    CHAPEI.A3, 0, CHAPEI.G3, 0,
    CHAPEI.C3, 0, CHAPEI.D3, 0,
    CHAPEI.G3, 0, CHAPEI.C3, 0
  ];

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

  function tone(freq, duration, type, volume, delay, forcePlay) {
    if (!forcePlay && !enabled) return;
    var c = ensureCtx();
    if (!c) return;
    try {
      var t0 = c.currentTime + (delay || 0);
      var osc = c.createOscillator();
      var gain = c.createGain();
      osc.type = type || "triangle";
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(volume || 0.04, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t0);
      osc.stop(t0 + duration + 0.02);
    } catch (_) {}
  }

  /* Warm wooden Roneat Ek bamboo xylophone struck-mallet note */
  function roneatNote(freq, delay, vol, forcePlay) {
    tone(freq, 0.24, "triangle", vol || 0.042, delay || 0, forcePlay);
    tone(freq * 2, 0.075, "sine", (vol || 0.042) * 0.35, delay || 0, forcePlay);
  }

  /* Plucked Chapei Dang Veng Khmer lute resonance */
  function chapeiNote(freq, delay, vol, forcePlay) {
    tone(freq, 0.42, "sawtooth", (vol || 0.022) * 0.45, delay || 0, forcePlay);
    tone(freq * 2, 0.22, "triangle", (vol || 0.022) * 0.6, delay || 0, forcePlay);
  }

  /* Crisp Chhing bronze finger cymbals ("ting" open / "chhing" damped) */
  function chhingHit(open, forcePlay) {
    tone(open ? 3520 : 2960, open ? 0.14 : 0.04, "sine", 0.011, 0, forcePlay);
    tone(open ? 5280 : 4186, open ? 0.1 : 0.03, "triangle", 0.007, 0, forcePlay);
  }

  /* Soft Skor Thom ceremonial drum pulse */
  function skorBeat(forcePlay) {
    if (!forcePlay && !musicEnabled) return;
    var c = ensureCtx();
    if (!c) return;
    try {
      var t0 = c.currentTime;
      var osc = c.createOscillator();
      var gain = c.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(118, t0);
      osc.frequency.exponentialRampToValueAtTime(52, t0 + 0.14);
      gain.gain.setValueAtTime(0.055, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t0);
      osc.stop(t0 + 0.18);
    } catch (_) {}
  }

  function stepKhmerLoop() {
    if (!musicEnabled) return;
    var idx = melodyStep % MELODY.length;
    var note = MELODY[idx];
    if (note) roneatNote(note, 0, 0.036, true);

    var bassNote = BASS[melodyStep % BASS.length];
    if (bassNote) chapeiNote(bassNote, 0, 0.024, true);

    // Classic Khmer Chhing alternation: "Chhing" (open) - "Chhap" (damped)
    if (melodyStep % 2 === 0) chhingHit(melodyStep % 4 === 0, true);
    if (melodyStep % 4 === 0) skorBeat(true);

    melodyStep++;
  }

  function startMusic() {
    if (musicTimer) clearInterval(musicTimer);
    ensureCtx();
    melodyStep = 0;
    stepKhmerLoop();
    musicTimer = setInterval(stepKhmerLoop, 310);
  }

  function stopMusic() {
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  window.SeanglySFX = {
    isEnabled: function () {
      return enabled;
    },
    isMusicEnabled: function () {
      return musicEnabled;
    },
    toggle: function () {
      enabled = !enabled;
      if (enabled) {
        ensureCtx();
        roneatNote(RONEAT.E5, 0, 0.045, true);
        roneatNote(RONEAT.A5, 0.08, 0.045, true);
      }
      return enabled;
    },
    toggleMusic: function () {
      musicEnabled = !musicEnabled;
      if (musicEnabled) startMusic();
      else stopMusic();
      return musicEnabled;
    },
    click: function () {
      roneatNote(RONEAT.G5, 0, 0.032, false);
    },
    jump: function () {
      roneatNote(RONEAT.D5, 0, 0.04, false);
      roneatNote(RONEAT.A5, 0.055, 0.04, false);
    },
    coin: function () {
      roneatNote(RONEAT.G5, 0, 0.04, false);
      roneatNote(RONEAT.C6, 0.065, 0.045, false);
    },
    sip: function () {
      roneatNote(RONEAT.E5, 0, 0.04, false);
      roneatNote(RONEAT.G5, 0.05, 0.042, false);
      roneatNote(RONEAT.C6, 0.1, 0.046, false);
    },
    bump: function () {
      tone(196, 0.07, "sawtooth", 0.04, 0, false);
      tone(130.8, 0.12, "square", 0.035, 0.06, false);
    },
    levelUp: function () {
      roneatNote(RONEAT.C5, 0, 0.045, false);
      roneatNote(RONEAT.E5, 0.07, 0.045, false);
      roneatNote(RONEAT.G5, 0.14, 0.048, false);
      roneatNote(RONEAT.C6, 0.21, 0.05, false);
    },
    celebrate: function () {
      roneatNote(RONEAT.C5, 0, 0.042, false);
      roneatNote(RONEAT.D5, 0.07, 0.042, false);
      roneatNote(RONEAT.E5, 0.14, 0.045, false);
      roneatNote(RONEAT.G5, 0.21, 0.048, false);
      roneatNote(RONEAT.C6, 0.28, 0.052, false);
      chhingHit(true, false);
    }
  };
})();
