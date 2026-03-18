/**
 * sounds.js
 * Web Audio API synthesized sound effects — no external files required.
 * Exposed as window.SoundManager
 */
(function () {
  'use strict';

  let ctx = null;

  function getCtx() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    return ctx;
  }

  function tone(freq, duration, type = 'sine', gainVal = 0.25, startDelay = 0) {
    try {
      const c = getCtx();
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.connect(g);
      g.connect(c.destination);
      osc.type = type;
      osc.frequency.setValueAtTime(freq, c.currentTime + startDelay);
      g.gain.setValueAtTime(gainVal, c.currentTime + startDelay);
      g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + startDelay + duration);
      osc.start(c.currentTime + startDelay);
      osc.stop(c.currentTime + startDelay + duration + 0.01);
    } catch (e) { /* silent fail */ }
  }

  const sounds = {
    move()      { tone(700, 0.07, 'square', 0.12); },
    capture()   { tone(520, 0.07, 'square', 0.18); tone(380, 0.11, 'sawtooth', 0.12, 0.04); },
    castle()    { tone(600, 0.07, 'square', 0.13); tone(760, 0.07, 'square', 0.10, 0.08); },
    check()     { tone(880, 0.14, 'sine', 0.28); tone(660, 0.18, 'sine', 0.18, 0.14); },
    promotion() { [784, 988, 1175].forEach((f, i) => tone(f, 0.18, 'sine', 0.20, i * 0.10)); },
    win()       { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, 'sine', 0.22, i * 0.14)); },
    loss()      { [392, 349, 294].forEach((f, i) => tone(f, 0.32, 'sine', 0.18, i * 0.20)); },
    draw()      { [523, 523].forEach((f, i) => tone(f, 0.20, 'sine', 0.15, i * 0.22)); },
    invalid()   { tone(200, 0.10, 'sawtooth', 0.08); }
  };

  window.SoundManager = {
    muted: false,
    init() {
      document.addEventListener('pointerdown', () => { if (!ctx) getCtx(); }, { once: true });
    },
    play(event) {
      if (this.muted) return;
      sounds[event]?.();
    }
  };
})();
