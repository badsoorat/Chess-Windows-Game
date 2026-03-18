/**
 * app.js — Bootstrap, screen management, settings, navigation
 */
(function () {
  'use strict';

  // ── Screen Management ────────────────────────────────────
  let currentScreen = null;

  function showScreen(id, data) {
    const next = document.getElementById('screen-' + id);
    if (!next || next === currentScreen) return;

    if (currentScreen) {
      const prev = currentScreen;
      prev.classList.add('screen-exit');
      prev.addEventListener('transitionend', () => {
        prev.classList.remove('active', 'screen-exit');
      }, { once: true });
    }

    currentScreen = next;
    // Force reflow before adding active for transition to trigger
    next.offsetHeight;
    next.classList.add('active');

    if (data) next.dispatchEvent(new CustomEvent('screen-enter', { detail: data }));
  }

  window.App = { showScreen };

  // ── Settings ─────────────────────────────────────────────
  const DEFAULTS = { hints: true, autoqueen: false, sound: true, volume: 70, animations: true, coords: true };

  function loadSettings() {
    try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem('chess-settings') || '{}') }; }
    catch { return { ...DEFAULTS }; }
  }

  function saveSettings(s) {
    localStorage.setItem('chess-settings', JSON.stringify(s));
  }

  function applySettings(s) {
    SoundManager.muted = !s.sound;
    const labels = document.querySelectorAll('.rank-labels, .file-labels');
    labels.forEach(el => { el.style.visibility = s.coords ? '' : 'hidden'; });
  }

  window.Settings = { load: loadSettings, save: saveSettings };

  // ── Settings modal ───────────────────────────────────────
  function openSettings() {
    const s = loadSettings();
    document.getElementById('setting-hints').checked      = s.hints;
    document.getElementById('setting-autoqueen').checked  = s.autoqueen;
    document.getElementById('setting-sound').checked      = s.sound;
    document.getElementById('setting-volume').value       = s.volume;
    document.getElementById('setting-animations').checked = s.animations;
    document.getElementById('setting-coords').checked     = s.coords;
    document.getElementById('modal-settings').classList.remove('hidden');
  }

  function closeSettings() {
    const s = {
      hints:      document.getElementById('setting-hints').checked,
      autoqueen:  document.getElementById('setting-autoqueen').checked,
      sound:      document.getElementById('setting-sound').checked,
      volume:     parseInt(document.getElementById('setting-volume').value),
      animations: document.getElementById('setting-animations').checked,
      coords:     document.getElementById('setting-coords').checked,
    };
    saveSettings(s);
    applySettings(s);
    document.getElementById('modal-settings').classList.add('hidden');
  }

  document.getElementById('btn-settings-home').addEventListener('click', openSettings);
  document.getElementById('btn-settings-game').addEventListener('click', openSettings);
  document.getElementById('btn-close-settings').addEventListener('click', closeSettings);
  document.getElementById('modal-settings').addEventListener('click', e => {
    if (e.target === document.getElementById('modal-settings')) closeSettings();
  });

  // ── Home nav ─────────────────────────────────────────────
  document.getElementById('btn-vs-ai').addEventListener('click', () => {
    document.getElementById('setup-ai-section').style.display = '';
    document.getElementById('setup-color-card').style.display = '';
    document.getElementById('setup-title').textContent = 'Play vs AI';
    window._gameMode = 'ai';
    showScreen('setup');
  });

  document.getElementById('btn-vs-player').addEventListener('click', () => {
    document.getElementById('setup-ai-section').style.display = 'none';
    document.getElementById('setup-color-card').style.display = 'none';
    document.getElementById('setup-title').textContent = 'Local 2-Player';
    window._gameMode = 'local';
    showScreen('setup');
  });

  document.getElementById('btn-back-setup').addEventListener('click', () => showScreen('home'));

  // ── Setup btn-groups ─────────────────────────────────────
  document.querySelectorAll('.btn-group').forEach(group => {
    group.querySelectorAll('.btn-option').forEach(btn => {
      btn.addEventListener('click', () => {
        group.querySelectorAll('.btn-option').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      });
    });
  });

  document.getElementById('btn-start-game').addEventListener('click', () => {
    const difficulty = document.querySelector('#difficulty-group .btn-option.active')?.dataset.value || 'medium';
    const timeVal    = document.querySelector('#time-group .btn-option.active')?.dataset.value || '0';
    let color        = document.querySelector('#color-group .btn-option.active')?.dataset.value || 'w';
    if (color === 'r') color = Math.random() < 0.5 ? 'w' : 'b';

    window._gameConfig = {
      mode: window._gameMode || 'ai',
      difficulty,
      timeSeconds: parseInt(timeVal),
      playerColor: color
    };

    showScreen('game', window._gameConfig);
  });

  // ── Side panel toggle ─────────────────────────────────────
  document.getElementById('btn-toggle-panel').addEventListener('click', () => {
    document.getElementById('side-panel').classList.toggle('collapsed');
    // Allow CSS transition to complete before recalculating
    setTimeout(() => { if (window.updateSquareSize) window.updateSquareSize(); }, 220);
  });

  document.querySelectorAll('.side-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.side-tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById('tab-' + tab.dataset.tab).classList.add('active');
    });
  });

  // ── Init ─────────────────────────────────────────────────
  SoundManager.init();
  applySettings(loadSettings());

  showScreen('splash');
  setTimeout(() => showScreen('home'), 1800);
})();
