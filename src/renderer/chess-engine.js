/**
 * chess-engine.js
 * Pure chess logic: state management, move generation, AI (minimax)
 * Exposed as window.ChessEngine
 */
(function () {
  'use strict';

  const FILES = ['a','b','c','d','e','f','g','h'];

  const PIECE_VALUES = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 20000 };

  const PST = {
    P: [
      [ 0,  0,  0,  0,  0,  0,  0,  0],
      [50, 50, 50, 50, 50, 50, 50, 50],
      [10, 10, 20, 30, 30, 20, 10, 10],
      [ 5,  5, 10, 25, 25, 10,  5,  5],
      [ 0,  0,  0, 20, 20,  0,  0,  0],
      [ 5, -5,-10,  0,  0,-10, -5,  5],
      [ 5, 10, 10,-20,-20, 10, 10,  5],
      [ 0,  0,  0,  0,  0,  0,  0,  0]
    ],
    N: [
      [-50,-40,-30,-30,-30,-30,-40,-50],
      [-40,-20,  0,  0,  0,  0,-20,-40],
      [-30,  0, 10, 15, 15, 10,  0,-30],
      [-30,  5, 15, 20, 20, 15,  5,-30],
      [-30,  0, 15, 20, 20, 15,  0,-30],
      [-30,  5, 10, 15, 15, 10,  5,-30],
      [-40,-20,  0,  5,  5,  0,-20,-40],
      [-50,-40,-30,-30,-30,-30,-40,-50]
    ],
    B: [
      [-20,-10,-10,-10,-10,-10,-10,-20],
      [-10,  0,  0,  0,  0,  0,  0,-10],
      [-10,  0,  5, 10, 10,  5,  0,-10],
      [-10,  5,  5, 10, 10,  5,  5,-10],
      [-10,  0, 10, 10, 10, 10,  0,-10],
      [-10, 10, 10, 10, 10, 10, 10,-10],
      [-10,  5,  0,  0,  0,  0,  5,-10],
      [-20,-10,-10,-10,-10,-10,-10,-20]
    ],
    R: [
      [ 0,  0,  0,  0,  0,  0,  0,  0],
      [ 5, 10, 10, 10, 10, 10, 10,  5],
      [-5,  0,  0,  0,  0,  0,  0, -5],
      [-5,  0,  0,  0,  0,  0,  0, -5],
      [-5,  0,  0,  0,  0,  0,  0, -5],
      [-5,  0,  0,  0,  0,  0,  0, -5],
      [-5,  0,  0,  0,  0,  0,  0, -5],
      [ 0,  0,  0,  5,  5,  0,  0,  0]
    ],
    Q: [
      [-20,-10,-10, -5, -5,-10,-10,-20],
      [-10,  0,  0,  0,  0,  0,  0,-10],
      [-10,  0,  5,  5,  5,  5,  0,-10],
      [ -5,  0,  5,  5,  5,  5,  0, -5],
      [  0,  0,  5,  5,  5,  5,  0, -5],
      [-10,  5,  5,  5,  5,  5,  0,-10],
      [-10,  0,  5,  0,  0,  0,  0,-10],
      [-20,-10,-10, -5, -5,-10,-10,-20]
    ],
    K: [
      [-30,-40,-40,-50,-50,-40,-40,-30],
      [-30,-40,-40,-50,-50,-40,-40,-30],
      [-30,-40,-40,-50,-50,-40,-40,-30],
      [-30,-40,-40,-50,-50,-40,-40,-30],
      [-20,-30,-30,-40,-40,-30,-30,-20],
      [-10,-20,-20,-20,-20,-20,-20,-10],
      [ 20, 20,  0,  0,  0,  0, 20, 20],
      [ 20, 30, 10,  0,  0, 10, 30, 20]
    ]
  };

  // ── Board setup ────────────────────────────────────────

  function createInitialBoard() {
    const board = Array.from({ length: 8 }, () => Array(8).fill(null));
    const back = ['R','N','B','Q','K','B','N','R'];
    for (let f = 0; f < 8; f++) {
      board[0][f] = { color: 'b', type: back[f] };
      board[1][f] = { color: 'b', type: 'P' };
      board[6][f] = { color: 'w', type: 'P' };
      board[7][f] = { color: 'w', type: back[f] };
    }
    return board;
  }

  function createGameState() {
    return {
      board: createInitialBoard(),
      turn: 'w',
      castling: { wK: true, wQ: true, bK: true, bQ: true },
      enPassant: null,
      halfMoveClock: 0,
      fullMoveNumber: 1,
      history: [],      // { from, to, piece, captured, notation }
      status: 'playing', // playing | check | checkmate | stalemate | draw | resigned
      lastMove: null,
      capturedByWhite: [],
      capturedByBlack: [],
      positionCounts: {}
    };
  }

  function cloneBoard(board) {
    return board.map(r => r.map(c => c ? { ...c } : null));
  }

  function cloneState(st) {
    return {
      board: cloneBoard(st.board),
      turn: st.turn,
      castling: { ...st.castling },
      enPassant: st.enPassant ? { ...st.enPassant } : null,
      halfMoveClock: st.halfMoveClock,
      fullMoveNumber: st.fullMoveNumber,
      history: st.history.map(h => ({ ...h, from: {...h.from}, to: {...h.to}, piece: {...h.piece} })),
      status: st.status,
      lastMove: st.lastMove ? { from: {...st.lastMove.from}, to: {...st.lastMove.to} } : null,
      capturedByWhite: [...st.capturedByWhite],
      capturedByBlack: [...st.capturedByBlack],
      positionCounts: { ...st.positionCounts }
    };
  }

  // ── Move generation ────────────────────────────────────

  function getPseudoMoves(rank, file, piece, board, castling, enPassant) {
    const moves = [];
    const opp = piece.color === 'w' ? 'b' : 'w';

    const add = (r, f, extra = {}) => {
      if (r >= 0 && r < 8 && f >= 0 && f < 8) {
        const t = board[r][f];
        if (!t || t.color === opp) moves.push({ rank: r, file: f, ...extra });
      }
    };

    const slide = (dr, df) => {
      let r = rank + dr, f = file + df;
      while (r >= 0 && r < 8 && f >= 0 && f < 8) {
        const t = board[r][f];
        if (t) { if (t.color === opp) moves.push({ rank: r, file: f }); break; }
        moves.push({ rank: r, file: f });
        r += dr; f += df;
      }
    };

    switch (piece.type) {
      case 'P': {
        const dir = piece.color === 'w' ? -1 : 1;
        const startRank = piece.color === 'w' ? 6 : 1;
        if (!board[rank + dir]?.[file]) {
          moves.push({ rank: rank + dir, file });
          if (rank === startRank && !board[rank + 2 * dir]?.[file])
            moves.push({ rank: rank + 2 * dir, file });
        }
        for (const df of [-1, 1]) {
          const tr = rank + dir, tf = file + df;
          if (tr >= 0 && tr < 8 && tf >= 0 && tf < 8) {
            if (board[tr][tf]?.color === opp) moves.push({ rank: tr, file: tf });
            if (enPassant?.rank === tr && enPassant?.file === tf)
              moves.push({ rank: tr, file: tf, enPassant: true });
          }
        }
        break;
      }
      case 'N':
        [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]
          .forEach(([dr,df]) => add(rank+dr, file+df));
        break;
      case 'B': [[-1,-1],[-1,1],[1,-1],[1,1]].forEach(([dr,df]) => slide(dr,df)); break;
      case 'R': [[-1,0],[1,0],[0,-1],[0,1]].forEach(([dr,df]) => slide(dr,df)); break;
      case 'Q': [[-1,-1],[-1,1],[1,-1],[1,1],[-1,0],[1,0],[0,-1],[0,1]].forEach(([dr,df]) => slide(dr,df)); break;
      case 'K': {
        [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]].forEach(([dr,df]) => add(rank+dr, file+df));
        const br = piece.color === 'w' ? 7 : 0;
        if (rank === br && file === 4) {
          if (castling[piece.color+'K'] && !board[br][5] && !board[br][6]
              && !isSquareAttackedBy(br,4,opp,board) && !isSquareAttackedBy(br,5,opp,board) && !isSquareAttackedBy(br,6,opp,board))
            moves.push({ rank: br, file: 6, castle: 'K' });
          if (castling[piece.color+'Q'] && !board[br][3] && !board[br][2] && !board[br][1]
              && !isSquareAttackedBy(br,4,opp,board) && !isSquareAttackedBy(br,3,opp,board) && !isSquareAttackedBy(br,2,opp,board))
            moves.push({ rank: br, file: 2, castle: 'Q' });
        }
        break;
      }
    }
    return moves;
  }

  function isSquareAttackedBy(rank, file, byColor, board) {
    for (let r = 0; r < 8; r++)
      for (let f = 0; f < 8; f++) {
        const p = board[r][f];
        if (p?.color === byColor) {
          const ms = getPseudoMoves(r, f, p, board, {wK:false,wQ:false,bK:false,bQ:false}, null);
          if (ms.some(m => m.rank === rank && m.file === file)) return true;
        }
      }
    return false;
  }

  function isKingInCheck(color, board) {
    for (let r = 0; r < 8; r++)
      for (let f = 0; f < 8; f++)
        if (board[r][f]?.color === color && board[r][f]?.type === 'K')
          return isSquareAttackedBy(r, f, color === 'w' ? 'b' : 'w', board);
    return false;
  }

  function simulateMove(fromR, fromF, move, board) {
    const b = cloneBoard(board);
    const piece = b[fromR][fromF];
    b[move.rank][move.file] = piece;
    b[fromR][fromF] = null;
    if (move.enPassant) {
      const dir = piece.color === 'w' ? 1 : -1;
      b[move.rank + dir][move.file] = null;
    }
    if (move.castle) {
      const br = piece.color === 'w' ? 7 : 0;
      if (move.castle === 'K') { b[br][5] = b[br][7]; b[br][7] = null; }
      else { b[br][3] = b[br][0]; b[br][0] = null; }
    }
    return b;
  }

  function getLegalMoves(rank, file, state) {
    const piece = state.board[rank][file];
    if (!piece) return [];
    return getPseudoMoves(rank, file, piece, state.board, state.castling, state.enPassant)
      .filter(m => !isKingInCheck(piece.color, simulateMove(rank, file, m, state.board)));
  }

  function getAllLegalMoves(color, state) {
    const moves = [];
    for (let r = 0; r < 8; r++)
      for (let f = 0; f < 8; f++)
        if (state.board[r][f]?.color === color)
          getLegalMoves(r, f, state).forEach(m => moves.push({ from: { rank: r, file: f }, to: m }));
    return moves;
  }

  // ── Move application ───────────────────────────────────

  function buildNotation(from, to, piece, captured, move) {
    if (move.castle) return move.castle === 'K' ? 'O-O' : 'O-O-O';
    const pieceChar = piece.type === 'P' ? '' : piece.type;
    const capStr = (captured || move.enPassant) ? 'x' : '';
    const fromFileStr = (piece.type === 'P' && capStr) ? FILES[from.file] : '';
    const dest = FILES[to.file] + (8 - to.rank);
    const promoStr = move.promotion ? '=' + move.promotion : '';
    return pieceChar + fromFileStr + capStr + dest + promoStr;
  }

  function getBoardHash(st) {
    let h = st.turn;
    for (let r = 0; r < 8; r++)
      for (let f = 0; f < 8; f++) {
        const p = st.board[r][f];
        h += p ? p.color + p.type : '-';
      }
    h += (st.castling.wK?'K':'')+(st.castling.wQ?'Q':'')+(st.castling.bK?'k':'')+(st.castling.bQ?'q':'');
    if (st.enPassant) h += st.enPassant.rank + '' + st.enPassant.file;
    return h;
  }

  function applyMove(state, from, to, promoChoice) {
    const st = cloneState(state);
    const piece = st.board[from.rank][from.file];
    const captured = st.board[to.rank][to.file];
    const move = { ...to };

    // Move piece
    st.board[to.rank][to.file] = { ...piece };
    st.board[from.rank][from.file] = null;

    // En passant capture
    if (move.enPassant) {
      const dir = piece.color === 'w' ? 1 : -1;
      const cap = st.board[to.rank + dir][to.file];
      if (cap) (piece.color === 'w' ? st.capturedByWhite : st.capturedByBlack).push(cap.type);
      st.board[to.rank + dir][to.file] = null;
    }

    // Normal capture
    if (captured) (piece.color === 'w' ? st.capturedByWhite : st.capturedByBlack).push(captured.type);

    // Castling rook
    if (move.castle) {
      const br = piece.color === 'w' ? 7 : 0;
      if (move.castle === 'K') { st.board[br][5] = st.board[br][7]; st.board[br][7] = null; }
      else { st.board[br][3] = st.board[br][0]; st.board[br][0] = null; }
    }

    // Castling rights
    if (piece.type === 'K') { st.castling[piece.color+'K'] = false; st.castling[piece.color+'Q'] = false; }
    if (piece.type === 'R') {
      if (from.file === 0) st.castling[piece.color+'Q'] = false;
      if (from.file === 7) st.castling[piece.color+'K'] = false;
    }
    if (captured?.type === 'R') {
      const opp = piece.color === 'w' ? 'b' : 'w';
      const br = opp === 'w' ? 7 : 0;
      if (to.rank === br && to.file === 0) st.castling[opp+'Q'] = false;
      if (to.rank === br && to.file === 7) st.castling[opp+'K'] = false;
    }

    // En passant target
    st.enPassant = (piece.type === 'P' && Math.abs(to.rank - from.rank) === 2)
      ? { rank: (from.rank + to.rank) / 2, file: to.file } : null;

    // Promotion
    if (piece.type === 'P' && (to.rank === 0 || to.rank === 7)) {
      const pc = promoChoice || 'Q';
      st.board[to.rank][to.file] = { color: piece.color, type: pc };
      move.promotion = pc;
    }

    // Clocks
    if (piece.type === 'P' || captured) st.halfMoveClock = 0;
    else st.halfMoveClock++;
    if (piece.color === 'b') st.fullMoveNumber++;

    // Build notation
    const notation = buildNotation(from, to, piece, captured, move);

    st.lastMove = { from: { ...from }, to: { ...to } };
    st.turn = piece.color === 'w' ? 'b' : 'w';

    // Status
    const oppColor = st.turn;
    const inCheck = isKingInCheck(oppColor, st.board);
    const hasLegal = getAllLegalMoves(oppColor, st).length > 0;
    const suffix = !hasLegal ? (inCheck ? '#' : '') : (inCheck ? '+' : '');

    st.history.push({ from, to: { ...to }, piece: { ...piece }, captured, notation: notation + suffix });

    if (!hasLegal) st.status = inCheck ? 'checkmate' : 'stalemate';
    else if (st.halfMoveClock >= 100) st.status = 'draw';
    else st.status = inCheck ? 'check' : 'playing';

    // Threefold repetition
    const hash = getBoardHash(st);
    st.positionCounts[hash] = (st.positionCounts[hash] || 0) + 1;
    if (st.positionCounts[hash] >= 3) st.status = 'draw';

    return st;
  }

  // ── AI ─────────────────────────────────────────────────

  function evaluate(st) {
    if (st.status === 'checkmate') return st.turn === 'w' ? -999999 : 999999;
    if (st.status === 'stalemate' || st.status === 'draw') return 0;
    let score = 0;
    for (let r = 0; r < 8; r++)
      for (let f = 0; f < 8; f++) {
        const p = st.board[r][f];
        if (!p) continue;
        const pr = p.color === 'w' ? r : 7 - r;
        const val = PIECE_VALUES[p.type] + (PST[p.type]?.[pr]?.[f] || 0);
        score += p.color === 'w' ? val : -val;
      }
    return score;
  }

  function negamax(st, depth, alpha, beta, color) {
    if (depth === 0 || st.status === 'checkmate' || st.status === 'stalemate' || st.status === 'draw')
      return color * evaluate(st);
    const moves = getAllLegalMoves(st.turn, st);
    let best = -Infinity;
    for (const m of moves) {
      const child = applyMove(st, m.from, m.to, 'Q');
      const score = -negamax(child, depth - 1, -beta, -alpha, -color);
      if (score > best) best = score;
      if (score > alpha) alpha = score;
      if (alpha >= beta) break;
    }
    return best;
  }

  function getAIMove(state, difficulty) {
    const moves = getAllLegalMoves(state.turn, state);
    if (!moves.length) return null;

    if (difficulty === 'easy') {
      const caps = moves.filter(m => state.board[m.to.rank][m.to.file]);
      const pool = caps.length > 0 && Math.random() > 0.4 ? caps : moves;
      return pool[Math.floor(Math.random() * pool.length)];
    }

    const depth = difficulty === 'hard' ? 3 : 2;
    const color = state.turn === 'w' ? 1 : -1;
    let best = -Infinity, bestMoves = [];
    for (const m of moves) {
      const child = applyMove(state, m.from, m.to, 'Q');
      const score = -negamax(child, depth - 1, -Infinity, Infinity, -color);
      if (score > best) { best = score; bestMoves = [m]; }
      else if (score === best) bestMoves.push(m);
    }
    return bestMoves[Math.floor(Math.random() * bestMoves.length)];
  }

  // ── Export ─────────────────────────────────────────────
  window.ChessEngine = {
    createGameState, cloneState,
    getLegalMoves, getAllLegalMoves,
    applyMove, isKingInCheck,
    getAIMove, FILES
  };
})();
