/**
 * pieces.js — Minimal modern chess piece silhouettes
 *
 * Design system:
 *   • Solid filled silhouettes — no stroke, no gradient, no shadow
 *   • Single solid colour per piece (white pieces: off-white, black: near-black)
 *   • Rounded geometry — circles, soft rects, smooth bezier curves
 *   • Consistent base platform on every piece
 *   • Height hierarchy: King > Queen > Bishop ≈ Knight > Rook > Pawn
 *
 * Exposed as window.PIECE_SVGS  e.g. PIECE_SVGS['wK'], PIECE_SVGS['bQ']
 */
(function () {
  'use strict';

  function makePieceSVG(type, color) {
    const id   = color + type;
    const isW  = color === 'w';

    // Solid fill — no gradient, no outline
    const fill = isW ? '#f5f4f2' : '#1a1917';
    const f    = `fill="${fill}"`;

    // ── Shared base platform (all pieces) ────────────────────────────────
    // Slightly wider than the piece body, provides visual stability
    const base = `<rect x="8.5" y="38.5" width="28" height="5" rx="2.5" ${f}/>`;

    // ── Per-type SVG content + optional <defs> ────────────────────────────
    let defs    = '';
    let content = '';

    // ── PAWN — circle head · tapered neck · collar · base ─────────────────
    // Shortest piece. Perfect circle, compact and clean.
    if (type === 'P') {
      content = `
        <circle cx="22.5" cy="17.5" r="6.5" ${f}/>
        <path d="M 19.5,23.5
                 C 18,27 17.5,31 18.5,34
                 L 26.5,34
                 C 27.5,31 27,27 25.5,23.5 Z" ${f}/>
        <rect x="15.5" y="34" width="14" height="4.5" rx="2.25" ${f}/>
        ${base}`;

    // ── ROOK — 3 battlements · straight body · base ────────────────────────
    // Blocky and strong. Battlements are simple clean rectangles.
    } else if (type === 'R') {
      content = `
        <rect x="9.5"  y="8"  width="7.5" height="11" rx="2"   ${f}/>
        <rect x="18.8" y="8"  width="7.5" height="11" rx="2"   ${f}/>
        <rect x="27.5" y="8"  width="7.5" height="11" rx="2"   ${f}/>
        <rect x="9.5"  y="15" width="26"  height="23.5" rx="1.5" ${f}/>
        ${base}`;

    // ── KNIGHT — abstract horse-head silhouette ─────────────────────────────
    // Minimal curved profile: arched neck, rounded head, small ear bump.
    // No facial features of any kind.
    } else if (type === 'N') {
      content = `
        <path d="
          M 12,39
          L 12,27
          C 11,21 11.5,16 15.5,12
          C 17.5,9 21.5,6.5 25.5,6
          C 28,5.5 30.5,6.5 31.5,9
          C 33,8 34.5,10 32.5,13
          C 30.5,15.5 28,17.5 27.5,21
          C 29,24.5 29.5,29 28.5,33.5
          C 28,36 30.5,38 33,39 Z" ${f}/>
        ${base}`;

    // ── BISHOP — oval head with diagonal slit · tapered body · base ─────────
    // Slit cut via SVG mask — essential recognition feature.
    } else if (type === 'B') {
      defs = `
        <mask id="${id}sm">
          <rect width="45" height="45" fill="white"/>
          <rect x="18.5" y="9" width="9" height="3.5" rx="1.75" fill="black"
                transform="rotate(-35, 22.5, 10.75)"/>
        </mask>`;
      content = `
        <g mask="url(#${id}sm)" fill="${fill}">
          <ellipse cx="22.5" cy="12" rx="7.5" ry="7"/>
          <path d="M 16.5,17.5
                   C 14,21.5 13,27 14,32.5
                   C 15,36.5 18.5,38.5 22.5,38.5
                   C 26.5,38.5 30,36.5 31,32.5
                   C 32,27 31,21.5 28.5,17.5 Z"/>
          <rect x="8.5" y="38.5" width="28" height="5" rx="2.5"/>
        </g>`;

    // ── QUEEN — 3-bump rounded crown · elegant body · base ──────────────────
    // Crown: smooth bezier wave with 3 soft rounded bumps (center tallest).
    } else if (type === 'Q') {
      content = `
        <path d="
          M 11,17
          C 11,15 11.5,12.5 13.5,11
          C 15,10 16,10 17.5,11
          C 19,9.5 21,7.5 22.5,7.5
          C 24,7.5 26,9.5 27.5,11
          C 29,10 30,10 31.5,11
          C 33.5,12.5 34,15 34,17 Z" ${f}/>
        <path d="
          M 11,17
          C 10,21 10,27 11.5,33
          C 13,37 17.5,39 22.5,39
          C 27.5,39 32,37 33.5,33
          C 35,27 35,21 34,17 Z" ${f}/>
        ${base}`;

    // ── KING — bold cross · widest body · base ──────────────────────────────
    // Tallest piece. Cross: thick vertical + horizontal, clearly readable small.
    } else if (type === 'K') {
      content = `
        <rect x="20"   y="1.5" width="5.5" height="16"  rx="2.25" ${f}/>
        <rect x="14.5" y="6"   width="16"  height="6.5" rx="2.25" ${f}/>
        <path d="
          M 16.5,17.5
          C 13.5,20 12,24.5 13,29.5
          C 14,34 18,38.5 22.5,38.5
          C 27,38.5 31,34 32,29.5
          C 33,24.5 31.5,20 28.5,17.5 Z" ${f}/>
        ${base}`;
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45" overflow="visible">${
      defs ? `\n  <defs>${defs}\n  </defs>` : ''
    }
  ${content}
</svg>`;
  }

  window.PIECE_SVGS = {};
  ['w', 'b'].forEach(color => {
    ['K', 'Q', 'R', 'B', 'N', 'P'].forEach(type => {
      window.PIECE_SVGS[color + type] = makePieceSVG(type, color);
    });
  });
})();
