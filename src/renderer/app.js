/**
 * app.js — renderer entry point
 * Wires up the UI and delegates game logic to Chess (chess.js)
 */

// ── Piece unicode symbols ──────────────────────────────────
const SYMBOLS = {
  wK: '♔', wQ: '♕', wR: '♖', wB: '♗', wN: '♘', wP: '♙',
  bK: '♚', bQ: '♛', bR: '♜', bB: '♝', bN: '♞', bP: '♟'
};

// ── Initial board state (FEN-style array) ──────────────────
// Each cell: null or { color: 'w'|'b', type: 'K'|'Q'|'R'|'B'|'N'|'P' }
function initialBoard() {
  const B = Array.from({ length: 8 }, () => Array(8).fill(null));
  const backRank = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
  for (let f = 0; f < 8; f++) {
    B[0][f] = { color: 'b', type: backRank[f] };
    B[1][f] = { color: 'b', type: 'P' };
    B[6][f] = { color: 'w', type: 'P' };
    B[7][f] = { color: 'w', type: backRank[f] };
  }
  return B;
}

// ── Game state ─────────────────────────────────────────────
let state = newGameState();

function newGameState() {
  return {
    board: initialBoard(),
    turn: 'w',
    selected: null,        // { rank, file }
    legalMoves: [],        // [{ rank, file, special? }]
    history: [],           // move records
    lastMove: null,        // { from, to }
    castling: { wK: true, wQ: true, bK: true, bQ: true },
    enPassant: null,       // { rank, file } target square
    status: 'playing',     // 'playing' | 'check' | 'checkmate' | 'stalemate' | 'resigned'
    capturedByWhite: [],
    capturedByBlack: []
  };
}

// ── Rendering ──────────────────────────────────────────────
const boardEl = document.getElementById('board');
const statusEl = document.getElementById('status-text');
const moveListEl = document.getElementById('move-list');
const capturedByWhiteEl = document.getElementById('captured-by-white');
const capturedByBlackEl = document.getElementById('captured-by-black');

function render() {
  boardEl.innerHTML = '';

  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const sq = document.createElement('div');
      const isLight = (r + f) % 2 === 0;
      sq.classList.add('square', isLight ? 'light' : 'dark');
      sq.dataset.rank = r;
      sq.dataset.file = f;

      // Highlight: selected
      if (state.selected && state.selected.rank === r && state.selected.file === f) {
        sq.classList.add('selected');
      }

      // Highlight: last move
      if (state.lastMove) {
        const { from, to } = state.lastMove;
        if ((from.rank === r && from.file === f) || (to.rank === r && to.file === f)) {
          sq.classList.add('last-move');
        }
      }

      // Highlight: legal moves
      const legal = state.legalMoves.find(m => m.rank === r && m.file === f);
      if (legal) {
        if (state.board[r][f]) {
          sq.classList.add('legal-capture');
        } else {
          sq.classList.add('legal-move');
        }
      }

      // Piece
      const piece = state.board[r][f];
      if (piece) {
        const key = piece.color + piece.type;
        const span = document.createElement('span');
        span.classList.add('piece');
        span.textContent = SYMBOLS[key] || '?';
        sq.appendChild(span);
      }

      sq.addEventListener('click', onSquareClick);
      boardEl.appendChild(sq);
    }
  }

  // Status
  if (state.status === 'checkmate') {
    const winner = state.turn === 'w' ? 'Black' : 'White';
    statusEl.textContent = `Checkmate — ${winner} wins!`;
  } else if (state.status === 'stalemate') {
    statusEl.textContent = 'Stalemate — Draw!';
  } else if (state.status === 'resigned') {
    const winner = state.turn === 'w' ? 'Black' : 'White';
    statusEl.textContent = `${state.turn === 'w' ? 'White' : 'Black'} resigned — ${winner} wins!`;
  } else if (state.status === 'check') {
    statusEl.textContent = `${state.turn === 'w' ? 'White' : 'Black'} is in Check!`;
  } else {
    statusEl.textContent = `${state.turn === 'w' ? 'White' : 'Black'}'s turn`;
  }

  // Captured pieces
  capturedByWhiteEl.textContent = state.capturedByWhite.map(p => SYMBOLS['w' + p] || '').join('');
  capturedByBlackEl.textContent = state.capturedByBlack.map(p => SYMBOLS['b' + p] || '').join('');

  // Move history
  renderMoveHistory();
}

function renderMoveHistory() {
  moveListEl.innerHTML = '';
  for (let i = 0; i < state.history.length; i += 2) {
    const row = document.createElement('div');
    row.classList.add('move-row');
    row.innerHTML = `<span class="move-num">${Math.floor(i / 2) + 1}.</span>
      <span>${state.history[i] || ''}</span>
      <span>${state.history[i + 1] || ''}</span>`;
    moveListEl.appendChild(row);
  }
  moveListEl.scrollTop = moveListEl.scrollHeight;
}

// ── Board coordinate labels ────────────────────────────────
function renderLabels() {
  const rankEl = document.getElementById('rank-labels-left');
  const fileEl = document.getElementById('file-labels-bottom');
  for (let r = 0; r < 8; r++) {
    const span = document.createElement('span');
    span.textContent = 8 - r;
    rankEl.appendChild(span);
  }
  const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  for (let f = 0; f < 8; f++) {
    const span = document.createElement('span');
    span.textContent = files[f];
    fileEl.appendChild(span);
  }
}

// ── Square click handler ───────────────────────────────────
function onSquareClick(e) {
  if (state.status !== 'playing' && state.status !== 'check') return;

  const rank = parseInt(e.currentTarget.dataset.rank);
  const file = parseInt(e.currentTarget.dataset.file);
  const piece = state.board[rank][file];

  // If a square is already selected
  if (state.selected) {
    const legal = state.legalMoves.find(m => m.rank === rank && m.file === file);

    if (legal) {
      applyMove(state.selected, { rank, file }, legal);
      state.selected = null;
      state.legalMoves = [];
    } else if (piece && piece.color === state.turn) {
      // Re-select own piece
      state.selected = { rank, file };
      state.legalMoves = getLegalMoves(rank, file, state);
    } else {
      state.selected = null;
      state.legalMoves = [];
    }
  } else {
    if (piece && piece.color === state.turn) {
      state.selected = { rank, file };
      state.legalMoves = getLegalMoves(rank, file, state);
    }
  }

  render();
}

// ── Apply a move ───────────────────────────────────────────
function applyMove(from, to, moveInfo) {
  const piece = state.board[from.rank][from.file];
  const captured = state.board[to.rank][to.file];
  const notation = buildNotation(from, to, piece, captured, moveInfo);

  // Standard move
  state.board[to.rank][to.file] = piece;
  state.board[from.rank][from.file] = null;

  // En passant capture
  if (moveInfo.enPassant) {
    const dir = piece.color === 'w' ? 1 : -1;
    const capturedPawn = state.board[to.rank + dir][to.file];
    if (capturedPawn) {
      if (piece.color === 'w') state.capturedByWhite.push(capturedPawn.type);
      else state.capturedByBlack.push(capturedPawn.type);
    }
    state.board[to.rank + dir][to.file] = null;
  }

  // Record normal capture
  if (captured) {
    if (piece.color === 'w') state.capturedByWhite.push(captured.type);
    else state.capturedByBlack.push(captured.type);
  }

  // Castling: also move the rook
  if (moveInfo.castle) {
    if (to.file === 6) { // Kingside
      state.board[to.rank][5] = state.board[to.rank][7];
      state.board[to.rank][7] = null;
    } else { // Queenside
      state.board[to.rank][3] = state.board[to.rank][0];
      state.board[to.rank][0] = null;
    }
  }

  // Update castling rights
  if (piece.type === 'K') {
    state.castling[piece.color + 'K'] = false;
    state.castling[piece.color + 'Q'] = false;
  }
  if (piece.type === 'R') {
    if (from.file === 0) state.castling[piece.color + 'Q'] = false;
    if (from.file === 7) state.castling[piece.color + 'K'] = false;
  }

  // En passant target
  state.enPassant = null;
  if (piece.type === 'P' && Math.abs(to.rank - from.rank) === 2) {
    state.enPassant = { rank: (from.rank + to.rank) / 2, file: to.file };
  }

  // Pawn promotion (auto-queen for now; modal in future)
  if (piece.type === 'P' && (to.rank === 0 || to.rank === 7)) {
    state.board[to.rank][to.file] = { color: piece.color, type: 'Q' };
  }

  state.lastMove = { from, to };
  state.history.push(notation);
  state.turn = state.turn === 'w' ? 'b' : 'w';

  // Check game status
  updateStatus();
}

// ── Game status ────────────────────────────────────────────
function updateStatus() {
  const inCheck = isKingInCheck(state.turn, state.board);
  const hasLegal = hasAnyLegalMove(state.turn, state);

  if (!hasLegal) {
    state.status = inCheck ? 'checkmate' : 'stalemate';
  } else {
    state.status = inCheck ? 'check' : 'playing';
  }
}

function hasAnyLegalMove(color, st) {
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      if (st.board[r][f] && st.board[r][f].color === color) {
        if (getLegalMoves(r, f, st).length > 0) return true;
      }
    }
  }
  return false;
}

// ── Legal move generation ──────────────────────────────────
function getLegalMoves(rank, file, st) {
  const piece = st.board[rank][file];
  if (!piece) return [];

  const candidates = getPseudoMoves(rank, file, piece, st);
  // Filter: must not leave own king in check
  return candidates.filter(move => {
    const simBoard = simulateMove(rank, file, move, st);
    return !isKingInCheck(piece.color, simBoard);
  });
}

function simulateMove(fromR, fromF, move, st) {
  const board = st.board.map(r => r.map(c => c ? { ...c } : null));
  const piece = board[fromR][fromF];
  board[move.rank][move.file] = piece;
  board[fromR][fromF] = null;

  if (move.enPassant) {
    const dir = piece.color === 'w' ? 1 : -1;
    board[move.rank + dir][move.file] = null;
  }
  if (move.castle) {
    if (move.file === 6) {
      board[move.rank][5] = board[move.rank][7];
      board[move.rank][7] = null;
    } else {
      board[move.rank][3] = board[move.rank][0];
      board[move.rank][0] = null;
    }
  }
  return board;
}

function isKingInCheck(color, board) {
  let kingR = -1, kingF = -1;
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      if (board[r][f] && board[r][f].color === color && board[r][f].type === 'K') {
        kingR = r; kingF = f;
      }
    }
  }
  if (kingR === -1) return false;

  const opp = color === 'w' ? 'b' : 'w';
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      if (board[r][f] && board[r][f].color === opp) {
        const moves = getPseudoMoves(r, f, board[r][f], { board, turn: opp, castling: { wK:false,wQ:false,bK:false,bQ:false }, enPassant: null });
        if (moves.some(m => m.rank === kingR && m.file === kingF)) return true;
      }
    }
  }
  return false;
}

function getPseudoMoves(rank, file, piece, st) {
  const moves = [];
  const board = st.board;
  const color = piece.color;
  const opp = color === 'w' ? 'b' : 'w';

  const addIfValid = (r, f, special = {}) => {
    if (r >= 0 && r < 8 && f >= 0 && f < 8) {
      const target = board[r][f];
      if (!target || target.color === opp) {
        moves.push({ rank: r, file: f, ...special });
      }
    }
  };

  const slide = (dr, df) => {
    let r = rank + dr, f = file + df;
    while (r >= 0 && r < 8 && f >= 0 && f < 8) {
      const target = board[r][f];
      if (target) {
        if (target.color === opp) moves.push({ rank: r, file: f });
        break;
      }
      moves.push({ rank: r, file: f });
      r += dr; f += df;
    }
  };

  switch (piece.type) {
    case 'P': {
      const dir = color === 'w' ? -1 : 1;
      const startRank = color === 'w' ? 6 : 1;
      // Forward
      if (!board[rank + dir]?.[file]) {
        moves.push({ rank: rank + dir, file });
        if (rank === startRank && !board[rank + 2 * dir]?.[file]) {
          moves.push({ rank: rank + 2 * dir, file });
        }
      }
      // Captures
      for (const df of [-1, 1]) {
        const tr = rank + dir, tf = file + df;
        if (tr >= 0 && tr < 8 && tf >= 0 && tf < 8) {
          if (board[tr][tf] && board[tr][tf].color === opp) moves.push({ rank: tr, file: tf });
          // En passant
          if (st.enPassant && st.enPassant.rank === tr && st.enPassant.file === tf) {
            moves.push({ rank: tr, file: tf, enPassant: true });
          }
        }
      }
      break;
    }
    case 'N': {
      const jumps = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
      jumps.forEach(([dr, df]) => addIfValid(rank + dr, file + df));
      break;
    }
    case 'B': {
      [[-1,-1],[-1,1],[1,-1],[1,1]].forEach(([dr,df]) => slide(dr, df));
      break;
    }
    case 'R': {
      [[-1,0],[1,0],[0,-1],[0,1]].forEach(([dr,df]) => slide(dr, df));
      break;
    }
    case 'Q': {
      [[-1,-1],[-1,1],[1,-1],[1,1],[-1,0],[1,0],[0,-1],[0,1]].forEach(([dr,df]) => slide(dr, df));
      break;
    }
    case 'K': {
      const dirs = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
      dirs.forEach(([dr, df]) => addIfValid(rank + dr, file + df));
      // Castling
      const baseRank = color === 'w' ? 7 : 0;
      if (rank === baseRank && file === 4) {
        if (st.castling[color + 'K'] && !board[baseRank][5] && !board[baseRank][6]
            && !isKingInCheck(color, board)
            && !isSquareAttacked(baseRank, 5, opp, board)
            && !isSquareAttacked(baseRank, 6, opp, board)) {
          moves.push({ rank: baseRank, file: 6, castle: true });
        }
        if (st.castling[color + 'Q'] && !board[baseRank][3] && !board[baseRank][2] && !board[baseRank][1]
            && !isKingInCheck(color, board)
            && !isSquareAttacked(baseRank, 3, opp, board)
            && !isSquareAttacked(baseRank, 2, opp, board)) {
          moves.push({ rank: baseRank, file: 2, castle: true });
        }
      }
      break;
    }
  }
  return moves;
}

function isSquareAttacked(rank, file, byColor, board) {
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      if (board[r][f] && board[r][f].color === byColor) {
        const moves = getPseudoMoves(r, f, board[r][f], {
          board, turn: byColor,
          castling: { wK:false,wQ:false,bK:false,bQ:false },
          enPassant: null
        });
        if (moves.some(m => m.rank === rank && m.file === file)) return true;
      }
    }
  }
  return false;
}

// ── Basic algebraic notation ───────────────────────────────
function buildNotation(from, to, piece, captured, moveInfo) {
  if (moveInfo.castle) return to.file === 6 ? 'O-O' : 'O-O-O';
  const files = ['a','b','c','d','e','f','g','h'];
  const pieceChar = piece.type === 'P' ? '' : piece.type;
  const captureChar = captured || moveInfo.enPassant ? 'x' : '';
  const fromFile = piece.type === 'P' && captureChar ? files[from.file] : '';
  const dest = files[to.file] + (8 - to.rank);
  return pieceChar + fromFile + captureChar + dest;
}

// ── Button handlers ────────────────────────────────────────
document.getElementById('btn-new-game').addEventListener('click', () => {
  state = newGameState();
  render();
});

document.getElementById('btn-undo').addEventListener('click', () => {
  // Placeholder — full undo requires move history stack
  console.log('Undo not yet implemented');
});

document.getElementById('btn-resign').addEventListener('click', () => {
  if (state.status === 'playing' || state.status === 'check') {
    state.status = 'resigned';
    render();
  }
});

// ── Init ────────────────────────────────────────────────────
renderLabels();
render();
