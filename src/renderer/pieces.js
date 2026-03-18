/**
 * pieces.js — Chess piece icons from the provided SVG set
 * Loads SVG files from ./pieces/ as <img> tags.
 * Exposed as window.PIECE_SVGS  e.g. PIECE_SVGS['wK'], PIECE_SVGS['bQ']
 */
(function () {
  'use strict';

  const FILES = {
    wK: 'White-King',
    wQ: 'White-Queen',
    wR: 'White-Rook',
    wB: 'White-Bishop',
    wN: 'White-Knight',
    wP: 'White-Pawn',
    bK: 'Black-King',
    bQ: 'Black-Queen',
    bR: 'Black-Rook',
    bB: 'Black-Bishop',
    bN: 'Black-Knight',
    bP: 'Black-Pawn',
  };

  window.PIECE_SVGS = {};
  Object.entries(FILES).forEach(([key, name]) => {
    window.PIECE_SVGS[key] = `<img src="./pieces/${name}.svg" draggable="false">`;
  });
})();
