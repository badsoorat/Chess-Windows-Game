/**
 * pieces.js — 3D-style SVG chess pieces
 * Generates all 12 piece SVGs (6 types × 2 colors) with radial gradient 3D shading.
 * Exposed as window.PIECE_SVGS  e.g. PIECE_SVGS['wK'], PIECE_SVGS['bQ']
 */
(function () {
  'use strict';

  // Build one complete SVG string for a given piece type + color
  function makePieceSVG(type, color) {
    const id   = color + type;          // unique prefix for gradient/filter IDs
    const isW  = color === 'w';
    const s1   = isW ? '#ffffff' : '#686868';
    const s2   = isW ? '#a0a0a0' : '#0d0d0d';
    const sk   = isW ? '#505050' : '#000000';  // stroke color
    const sw   = '1.25';                        // stroke-width
    const fo   = isW ? '0.28' : '0.55';         // shadow opacity

    // Shorthand – all filled shapes share these attributes
    const a = `fill="url(#${id}g)" stroke="${sk}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"`;

    const shapes = {

      // ── PAWN ──────────────────────────────────────────────
      P: `
        <circle cx="22.5" cy="11" r="7.5" ${a}/>
        <path d="M 19 17.5 C 17 21 17 24 18 26.5 L 27 26.5 C 28 24 28 21 26 17.5 Z" ${a}/>
        <path d="M 14 36.5 L 31 36.5 L 28.5 26.5 L 16.5 26.5 Z" ${a}/>
        <ellipse cx="22.5" cy="38" rx="11.5" ry="3.5" ${a}/>`,

      // ── ROOK ──────────────────────────────────────────────
      R: `
        <rect x="9.5"  y="5.5" width="7.5" height="9" rx="1.5" ${a}/>
        <rect x="18.8" y="5.5" width="7.5" height="9" rx="1.5" ${a}/>
        <rect x="28"   y="5.5" width="7.5" height="9" rx="1.5" ${a}/>
        <rect x="10"   y="13" width="25"   height="5"  rx="1"  ${a}/>
        <path d="M 12.5 18 L 32.5 18 L 31 36.5 L 14 36.5 Z" ${a}/>
        <ellipse cx="22.5" cy="38" rx="11.5" ry="3.5" ${a}/>`,

      // ── KNIGHT ────────────────────────────────────────────
      N: `
        <path d="
          M 12,36
          L 12,31.5
          C 11,29 11,26 13.5,23.5
          C 11,21.5 10,18.5 11,15.5
          C 12.5,11 16,8.5 20.5,8
          C 22.5,7 24.5,7.5 26,8.5
          C 28,7.5 30.5,8 31.5,9.5
          C 33.5,8.5 35.5,9.5 34.5,12
          C 33,13.5 31.5,14 30,15
          C 32.5,18.5 33,22.5 32,26.5
          C 33,28.5 34,30.5 33,33
          L 33.5,36 Z"
          ${a}/>
        <circle cx="20" cy="15.5" r="2" fill="${sk}" stroke="none"/>
        <path d="M 13.5,21 C 15,18.5 17.5,17 20,17.5" fill="none" stroke="${sk}" stroke-width="1.5"/>
        <ellipse cx="22.5" cy="38" rx="11.5" ry="3.5" ${a}/>`,

      // ── BISHOP ────────────────────────────────────────────
      B: `
        <circle cx="22.5" cy="7" r="4" ${a}/>
        <path d="M 22.5,10.5
                 C 16.5,12 13,16.5 13,21.5
                 C 13,26 16.5,30 22.5,31
                 C 28.5,30 32,26 32,21.5
                 C 32,16.5 28.5,12 22.5,10.5 Z" ${a}/>
        <line x1="13" y1="21.5" x2="32" y2="21.5" stroke="${sk}" stroke-width="2" fill="none"/>
        <path d="M 14.5,31 L 30.5,31 L 29.5,36.5 L 15.5,36.5 Z" ${a}/>
        <ellipse cx="22.5" cy="38" rx="11.5" ry="3.5" ${a}/>`,

      // ── QUEEN ─────────────────────────────────────────────
      Q: `
        <circle cx="6.5"  cy="14"   r="3.5" ${a}/>
        <circle cx="14"   cy="10.5" r="3.5" ${a}/>
        <circle cx="22.5" cy="8"    r="4"   ${a}/>
        <circle cx="31"   cy="10.5" r="3.5" ${a}/>
        <circle cx="38.5" cy="14"   r="3.5" ${a}/>
        <path d="M 8,16
                 C 9,21 11,24.5 12.5,27.5
                 L 32.5,27.5
                 C 34,24.5 36,21 37,16
                 C 34,20 29,23 22.5,22
                 C 16,23 11,20 8,16 Z" ${a}/>
        <path d="M 12.5,27.5 L 32.5,27.5 L 31,36.5 L 14,36.5 Z" ${a}/>
        <ellipse cx="22.5" cy="38" rx="11.5" ry="3.5" ${a}/>`,

      // ── KING ──────────────────────────────────────────────
      K: `
        <rect x="20.5" y="3"   width="4.5" height="14" rx="1.5" ${a}/>
        <rect x="15"   y="7.5" width="15"  height="5"  rx="1.5" ${a}/>
        <path d="M 16.5,18
                 C 13,20 11,24 12,28
                 C 13,32 17,35.5 20.5,36.5
                 L 24.5,36.5
                 C 28,35.5 32,32 33,28
                 C 34,24 32,20 28.5,18 Z" ${a}/>
        <path d="M 13.5,36.5 L 31.5,36.5 L 30.5,39 L 14.5,39 Z" ${a}/>
        <ellipse cx="22.5" cy="40.5" rx="11" ry="3" ${a}/>`
    };

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45" overflow="visible">
  <defs>
    <radialGradient id="${id}g" cx="34%" cy="26%" r="70%">
      <stop offset="0%"   stop-color="${s1}"/>
      <stop offset="100%" stop-color="${s2}"/>
    </radialGradient>
    <filter id="${id}f" x="-20%" y="-20%" width="150%" height="150%">
      <feDropShadow dx="0.5" dy="1.8" stdDeviation="1.8"
        flood-color="#000000" flood-opacity="${fo}"/>
    </filter>
  </defs>
  <g filter="url(#${id}f)">
    ${shapes[type] || ''}
  </g>
</svg>`;
  }

  // Build all 12 combinations
  window.PIECE_SVGS = {};
  ['w', 'b'].forEach(color => {
    ['K', 'Q', 'R', 'B', 'N', 'P'].forEach(type => {
      window.PIECE_SVGS[color + type] = makePieceSVG(type, color);
    });
  });
})();
