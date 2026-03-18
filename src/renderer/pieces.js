/**
 * pieces.js — Simple modern flat SVG chess pieces
 * Clean geometric silhouettes with a subtle linear gradient.
 * Exposed as window.PIECE_SVGS  e.g. PIECE_SVGS['wK'], PIECE_SVGS['bQ']
 */
(function () {
  'use strict';

  function makePieceSVG(type, color) {
    const id  = color + type;
    const isW = color === 'w';

    // Subtle top-to-bottom gradient — flat look with just enough depth
    const g1  = isW ? '#ffffff' : '#4a4845';
    const g2  = isW ? '#d4cec6' : '#141210';
    const sk  = isW ? '#3e3c38' : '#aeaaa4';  // stroke / detail color
    const sw  = '1.5';

    const a = `fill="url(#${id}g)" stroke="${sk}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"`;

    // Shared base ellipse used by every piece
    const base = `<ellipse cx="22.5" cy="39" rx="12" ry="3.5" ${a}/>`;

    const shapes = {

      // ── PAWN — ball head · tapered body · platform · base ──────────────
      P: `
        <circle cx="22.5" cy="10.5" r="6.5" ${a}/>
        <path d="M 17.5,16.5
                 C 15.5,20 15.5,24.5 17,27.5
                 L 28,27.5
                 C 29.5,24.5 29.5,20 27.5,16.5 Z" ${a}/>
        <rect x="15.5" y="27.5" width="14" height="7.5" rx="3" ${a}/>
        ${base}`,

      // ── ROOK — 3 battlements · tapered body · platform · base ───────────
      R: `
        <rect x="9.5"  y="5"    width="7"  height="9"  rx="1.5" ${a}/>
        <rect x="19"   y="5"    width="7"  height="9"  rx="1.5" ${a}/>
        <rect x="28.5" y="5"    width="7"  height="9"  rx="1.5" ${a}/>
        <rect x="9.5"  y="11.5" width="26" height="4.5"         ${a}/>
        <path d="M 11.5,16 L 33.5,16 L 32,34 L 13,34 Z" ${a}/>
        <rect x="12" y="34" width="21" height="4" rx="1.5" ${a}/>
        ${base}`,

      // ── KNIGHT — stylised horse-head profile · eye dot ──────────────────
      N: `
        <path d="M 11.5,34
                 L 11.5,29
                 C 10.5,26.5 10.5,23.5 13,21
                 C 11,19 11,15.5 13.5,13
                 C 15.5,10.5 19,8.5 22.5,8.5
                 C 24.5,8.5 26.5,9.5 27.5,11
                 C 29.5,10.5 31.5,11.5 32,13.5
                 C 31.5,15 29.5,16.5 28,18.5
                 C 30.5,21.5 31,25.5 30,29.5
                 L 31,34 Z" ${a}/>
        <circle cx="19.5" cy="15.5" r="2.5" fill="${sk}" stroke="none"/>
        <rect x="12" y="34" width="21" height="4" rx="1.5" ${a}/>
        ${base}`,

      // ── BISHOP — ball top · oval body · belt line · platform · base ─────
      B: `
        <circle cx="22.5" cy="6.5" r="4.5" ${a}/>
        <path d="M 22.5,11
                 C 16.5,13.5 13,19 13,24.5
                 C 13,29.5 16.5,33 22.5,34
                 C 28.5,33 32,29.5 32,24.5
                 C 32,19 28.5,13.5 22.5,11 Z" ${a}/>
        <line x1="12.5" y1="24.5" x2="32.5" y2="24.5"
              stroke="${sk}" stroke-width="2" stroke-linecap="round"/>
        <rect x="14" y="34" width="17" height="4" rx="1.5" ${a}/>
        ${base}`,

      // ── QUEEN — 3-ball crown · flowing body · platform · base ───────────
      Q: `
        <circle cx="6.5"  cy="14"  r="3.5" ${a}/>
        <circle cx="22.5" cy="8.5" r="4"   ${a}/>
        <circle cx="38.5" cy="14"  r="3.5" ${a}/>
        <path d="M 8.5,16.5
                 L 13,30.5 L 32,30.5 L 36.5,16.5
                 L 30,22 L 22.5,11 L 15,22 Z" ${a}/>
        <rect x="12" y="30.5" width="21" height="4" rx="1.5" ${a}/>
        ${base}`,

      // ── KING — bold cross · round body · platform · base ────────────────
      K: `
        <rect x="20.5" y="2.5" width="4.5" height="14" rx="1.5" ${a}/>
        <rect x="15.5" y="7"   width="14"  height="5"  rx="1.5" ${a}/>
        <path d="M 17,17.5
                 C 13.5,20.5 12,25 13,29.5
                 C 14,33.5 18,37 22.5,37
                 C 27,37 31,33.5 32,29.5
                 C 33,25 31.5,20.5 28,17.5 Z" ${a}/>
        <rect x="12" y="37" width="21" height="4" rx="1.5" ${a}/>
        ${base}`,
    };

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45" overflow="visible">
  <defs>
    <linearGradient id="${id}g" x1="30%" y1="0%" x2="70%" y2="100%">
      <stop offset="0%"   stop-color="${g1}"/>
      <stop offset="100%" stop-color="${g2}"/>
    </linearGradient>
  </defs>
  ${shapes[type] || ''}
</svg>`;
  }

  window.PIECE_SVGS = {};
  ['w', 'b'].forEach(color => {
    ['K', 'Q', 'R', 'B', 'N', 'P'].forEach(type => {
      window.PIECE_SVGS[color + type] = makePieceSVG(type, color);
    });
  });
})();
