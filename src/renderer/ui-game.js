/**
 * ui-game.js — Game screen: board, interactions, timers, AI, animations
 */
(function () {
  'use strict';

  const SYMBOLS = {
    wK:'♔', wQ:'♕', wR:'♖', wB:'♗', wN:'♘', wP:'♙',
    bK:'♚', bQ:'♛', bR:'♜', bB:'♝', bN:'♞', bP:'♟'
  };

  const PIECE_NAMES = { Q:'Queen', R:'Rook', B:'Bishop', N:'Knight' };

  // ── State ─────────────────────────────────────────────────
  let gameState   = null;
  let gameConfig  = null;
  let selected    = null;   // { rank, file }
  let legalMoves  = [];
  let boardFlipped = false;
  let timers      = { w: 0, b: 0 };
  let timerInterval = null;
  let gameOver    = false;
  let pendingPromotion = null;  // { from, to, resolve }
  let dragState   = null;       // { fromR, fromF, ghost, startX, startY }
  let historyIndex = -1;        // for future nav; -1 = live

  // ── Cached DOM ─────────────────────────────────────────────
  const boardEl          = document.getElementById('board');
  const rankLabelsEl     = document.getElementById('rank-labels');
  const fileLabelsEl     = document.getElementById('file-labels');
  const moveListEl       = document.getElementById('move-list');
  const capIconsYouEl    = document.getElementById('cap-icons-you');
  const capIconsOppEl    = document.getElementById('cap-icons-opponent');
  const capLabelYouEl    = document.getElementById('cap-label-you');
  const capLabelOppEl    = document.getElementById('cap-label-opponent');
  const timeOpponentEl   = document.getElementById('time-opponent');
  const timePlayerEl     = document.getElementById('time-player');
  const timerOpBoxEl     = document.getElementById('timer-opponent');
  const timerPlBoxEl     = document.getElementById('timer-player');
  const opponentNameEl   = document.getElementById('opponent-name');
  const playerNameEl     = document.getElementById('player-name');
  const opponentDotEl    = document.getElementById('opponent-color-dot');
  const playerDotEl      = document.getElementById('player-color-dot');

  // ── Screen enter hook ──────────────────────────────────────
  document.getElementById('screen-game').addEventListener('screen-enter', (e) => {
    gameConfig = e.detail || window._gameConfig || { mode:'ai', difficulty:'medium', timeSeconds:0, playerColor:'w' };
    initGame(gameConfig);
  });

  // ── Init ──────────────────────────────────────────────────
  function initGame(cfg) {
    gameState    = ChessEngine.createGameState();
    selected     = null;
    legalMoves   = [];
    gameOver     = false;
    pendingPromotion = null;
    boardFlipped = cfg.playerColor === 'b';
    historyIndex = -1;

    // Player labels
    const oppColor = cfg.playerColor === 'w' ? 'b' : 'w';
    if (cfg.mode === 'ai') {
      if (playerNameEl)   playerNameEl.textContent   = 'You';
      if (opponentNameEl) opponentNameEl.textContent = `AI · ${cfg.difficulty.charAt(0).toUpperCase() + cfg.difficulty.slice(1)}`;
    } else {
      if (playerNameEl)   playerNameEl.textContent   = cfg.playerColor === 'w' ? 'White' : 'Black';
      if (opponentNameEl) opponentNameEl.textContent = cfg.playerColor === 'w' ? 'Black' : 'White';
    }

    // Color dots
    if (playerDotEl)   playerDotEl.className   = 'color-dot ' + (cfg.playerColor === 'w' ? 'white' : 'black');
    if (opponentDotEl) opponentDotEl.className = 'color-dot ' + (oppColor === 'w' ? 'white' : 'black');

    // Capture panel labels
    if (cfg.mode === 'local') {
      if (capLabelYouEl)  capLabelYouEl.textContent  = cfg.playerColor === 'w' ? 'White' : 'Black';
      if (capLabelOppEl)  capLabelOppEl.textContent  = cfg.playerColor === 'w' ? 'Black' : 'White';
    } else {
      if (capLabelYouEl)  capLabelYouEl.textContent  = 'You';
      if (capLabelOppEl)  capLabelOppEl.textContent  = 'Opponent';
    }

    // Timers — show only if time control is set
    clearInterval(timerInterval);
    if (cfg.timeSeconds > 0) {
      timers = { w: cfg.timeSeconds, b: cfg.timeSeconds };
      if (timerOpBoxEl) timerOpBoxEl.style.display = '';
      if (timerPlBoxEl) timerPlBoxEl.style.display = '';
      updateTimerDisplay();
      startTimerTick();
    } else {
      timers = { w: 0, b: 0 };
      if (timerOpBoxEl) { timerOpBoxEl.style.display = 'none'; timerOpBoxEl.classList.remove('active','low'); }
      if (timerPlBoxEl) { timerPlBoxEl.style.display = 'none'; timerPlBoxEl.classList.remove('active','low'); }
    }

    buildLabels();
    updateSquareSize();
    renderBoard();

    // If AI goes first (player is black)
    if (cfg.mode === 'ai' && cfg.playerColor === 'b') {
      scheduleAI();
    }
  }

  // ── Responsive board sizing ────────────────────────────────
  // --sq is driven entirely by CSS clamp(min(...)) in :root — no JS calculation needed.
  // On resize we just re-render so highlights/labels stay aligned.
  function updateSquareSize() { /* no-op: CSS handles --sq */ }
  window.updateSquareSize = updateSquareSize;
  window.addEventListener('resize', () => { if (renderBoard) renderBoard(); });

  // ── Coordinate Labels ──────────────────────────────────────
  function buildLabels() {
    rankLabelsEl.innerHTML = '';
    fileLabelsEl.innerHTML = '';
    const ranks = boardFlipped ? ['1','2','3','4','5','6','7','8'] : ['8','7','6','5','4','3','2','1'];
    const files  = boardFlipped ? ['h','g','f','e','d','c','b','a'] : ['a','b','c','d','e','f','g','h'];
    ranks.forEach(r => { const s = document.createElement('span'); s.textContent = r; rankLabelsEl.appendChild(s); });
    files.forEach(f => { const s = document.createElement('span'); s.textContent = f; fileLabelsEl.appendChild(s); });
    const s = Settings.load();
    const v = s.coords ? '' : 'hidden';
    rankLabelsEl.style.visibility = v;
    fileLabelsEl.style.visibility = v;
  }

  // ── Board Render ───────────────────────────────────────────
  function renderBoard() {
    boardEl.innerHTML = '';
    const hintsOn = Settings.load().hints;
    const isMyTurn = gameConfig && (gameConfig.mode === 'local' || gameState.turn === gameConfig.playerColor);

    for (let visRow = 0; visRow < 8; visRow++) {
      for (let visCol = 0; visCol < 8; visCol++) {
        const r = boardFlipped ? 7 - visRow : visRow;
        const f = boardFlipped ? 7 - visCol : visCol;

        const sq = document.createElement('div');
        const isLight = (r + f) % 2 === 0;
        sq.classList.add('square', isLight ? 'light' : 'dark');
        sq.dataset.rank = r;
        sq.dataset.file = f;

        // Highlights
        if (gameState.lastMove) {
          const lm = gameState.lastMove;
          if ((lm.from.rank===r && lm.from.file===f) || (lm.to.rank===r && lm.to.file===f))
            sq.classList.add('last-move');
        }
        if (selected && selected.rank===r && selected.file===f)
          sq.classList.add('selected');

        const legal = legalMoves.find(m => m.rank===r && m.file===f);
        if (legal) {
          if (hintsOn) sq.classList.add(gameState.board[r][f] ? 'legal-capture' : 'legal-move');
          sq.classList.add('movable'); // legal targets are also clickable
        }

        // King in check
        if ((gameState.status === 'check' || gameState.status === 'checkmate')) {
          const p = gameState.board[r][f];
          if (p?.type === 'K' && p.color === gameState.turn)
            sq.classList.add('in-check');
        }

        // Piece
        const piece = gameState.board[r][f];
        if (piece) {
          const div = document.createElement('div');
          const isBackRank = (piece.type === 'N' || piece.type === 'R') && (r === 0 || r === 7);
          div.className = `piece-svg piece-${piece.color} type-${piece.type}${isBackRank ? ' back-rank' : ''}`;
          div.innerHTML = window.PIECE_SVGS?.[piece.color + piece.type] || SYMBOLS[piece.color + piece.type] || '';

          // Mark pieces that can be moved this turn
          if (isMyTurn && piece.color === gameState.turn) {
            if (ChessEngine.getLegalMoves(r, f, gameState).length > 0)
              sq.classList.add('movable');
          }

          sq.appendChild(div);
        }

        sq.addEventListener('pointerdown', onPointerDown);
        boardEl.appendChild(sq);
      }
    }

    renderMoveHistory();
    renderCaptured();
    updateTimerActive();
  }

  // ── Input: Pointer Down ────────────────────────────────────
  function onPointerDown(e) {
    e.preventDefault();
    if (gameOver || pendingPromotion) return;
    const r = parseInt(e.currentTarget.dataset.rank);
    const f = parseInt(e.currentTarget.dataset.file);

    // In local mode, always allow current player to move
    const isMyTurn = gameConfig.mode === 'local' || gameState.turn === gameConfig.playerColor;
    if (!isMyTurn) return;

    const piece = gameState.board[r][f];

    // Clicking empty square or opponent piece
    if (!piece || piece.color !== gameState.turn) {
      if (selected) {
        const legal = legalMoves.find(m => m.rank===r && m.file===f);
        if (legal) { executeMove(selected, legal); return; }
        // Not a legal target — clear selection
        selected = null; legalMoves = [];
        renderBoard();
      }
      return;
    }

    // Clicking the already-selected piece → deselect
    if (selected && selected.rank === r && selected.file === f) {
      selected = null; legalMoves = [];
      renderBoard();
      return;
    }

    // Clicking a different own piece — check if it has any legal moves
    const moves = ChessEngine.getLegalMoves(r, f, gameState);
    if (moves.length === 0) {
      // Piece cannot move — clear any existing selection
      if (selected) { selected = null; legalMoves = []; renderBoard(); }
      return;
    }

    // Select the piece (always store moves for click-to-move, hints controls visual dots)
    selected = { rank: r, file: f };
    legalMoves = moves;
    renderBoard();

    // Start drag
    dragState = {
      fromR: r, fromF: f,
      startX: e.clientX, startY: e.clientY,
      dragging: false, ghost: null
    };
    document.addEventListener('pointermove', onPointerMove);
    document.addEventListener('pointerup', onPointerUp, { once: true });
  }

  function onPointerMove(e) {
    if (!dragState) return;
    const dx = e.clientX - dragState.startX;
    const dy = e.clientY - dragState.startY;
    if (!dragState.dragging && Math.hypot(dx, dy) > 5) {
      dragState.dragging = true;
      const piece = gameState.board[dragState.fromR][dragState.fromF];
      if (!piece) return;
      const ghost = document.createElement('div');
      const isBackRankGhost = (piece.type === 'N' || piece.type === 'R') && (dragState.fromR === 0 || dragState.fromR === 7);
      ghost.className = `piece-ghost type-${piece.type}${isBackRankGhost ? ' back-rank' : ''}`;
      ghost.innerHTML = window.PIECE_SVGS?.[piece.color + piece.type] || SYMBOLS[piece.color + piece.type] || '';
      document.body.appendChild(ghost);
      dragState.ghost = ghost;
    }
    if (dragState.ghost) {
      const sq = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--sq')) || 66;
      dragState.ghost.style.left = (e.clientX - sq/2) + 'px';
      dragState.ghost.style.top  = (e.clientY - sq/2) + 'px';
    }
  }

  function onPointerUp(e) {
    document.removeEventListener('pointermove', onPointerMove);
    if (!dragState) return;

    if (dragState.ghost) dragState.ghost.remove();

    if (dragState.dragging) {
      // Resolve drop target
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const sq = el?.closest?.('.square');
      if (sq && selected) {
        const r = parseInt(sq.dataset.rank);
        const f = parseInt(sq.dataset.file);
        const legal = legalMoves.find(m => m.rank===r && m.file===f);
        if (legal) {
          executeMove(selected, legal);
          dragState = null;
          return;
        }
      }
      // Snap back shake
      const fromSq = boardEl.querySelector(`[data-rank="${dragState.fromR}"][data-file="${dragState.fromF}"]`);
      fromSq?.classList.add('shake');
      fromSq?.addEventListener('animationend', () => fromSq.classList.remove('shake'), { once: true });
      SoundManager.play('invalid');
    }
    // Not a drag — selection state was already handled in onPointerDown; nothing to do here.
    dragState = null;
  }

  // ── Execute Move ───────────────────────────────────────────
  async function executeMove(from, moveTarget) {
    const piece = gameState.board[from.rank][from.file];
    const isPromotion = piece.type === 'P' && (moveTarget.rank === 0 || moveTarget.rank === 7);
    const isCapture   = !!gameState.board[moveTarget.rank][moveTarget.file] || moveTarget.enPassant;
    const isCastle    = !!moveTarget.castle;

    let promoChoice = null;
    if (isPromotion) {
      const s = Settings.load();
      promoChoice = s.autoqueen ? 'Q' : await askPromotion(moveTarget.rank, moveTarget.file, piece.color);
    }

    // Animate
    await animatePieceMove(from, moveTarget);

    // Apply state
    gameState = ChessEngine.applyMove(gameState, from, moveTarget, promoChoice);
    selected = null;
    legalMoves = [];
    renderBoard();

    // Sound
    if (gameState.status === 'check' || gameState.status === 'checkmate')
      SoundManager.play('check');
    else if (isPromotion)
      SoundManager.play('promotion');
    else if (isCastle)
      SoundManager.play('castle');
    else if (isCapture)
      SoundManager.play('capture');
    else
      SoundManager.play('move');

    // Check end
    if (gameState.status === 'checkmate' || gameState.status === 'stalemate' || gameState.status === 'draw') {
      endGame(gameState.status);
      return;
    }

    // AI turn
    if (gameConfig.mode === 'ai' && gameState.turn !== gameConfig.playerColor && !gameOver) {
      scheduleAI();
    }
  }

  // ── AI ─────────────────────────────────────────────────────
  function scheduleAI() {
    const delay = 350 + Math.random() * 250;
    setTimeout(async () => {
      if (gameOver || gameState.turn === gameConfig.playerColor) return;
      const move = ChessEngine.getAIMove(gameState, gameConfig.difficulty);
      if (!move) return;
      const isCapture = !!gameState.board[move.to.rank][move.to.file] || move.to.enPassant;
      const isCastle  = !!move.to.castle;

      await animatePieceMove(move.from, move.to);

      gameState = ChessEngine.applyMove(gameState, move.from, move.to, 'Q');
      selected = null; legalMoves = [];
      renderBoard();

      if (gameState.status === 'check' || gameState.status === 'checkmate')
        SoundManager.play('check');
      else if (isCastle)
        SoundManager.play('castle');
      else if (isCapture)
        SoundManager.play('capture');
      else
        SoundManager.play('move');

      if (gameState.status === 'checkmate' || gameState.status === 'stalemate' || gameState.status === 'draw')
        endGame(gameState.status);
    }, delay);
  }

  // ── Piece animation ────────────────────────────────────────
  function animatePieceMove(from, to) {
    const s = Settings.load();
    if (!s.animations) return Promise.resolve();

    return new Promise(resolve => {
      const fromSq = boardEl.querySelector(`[data-rank="${from.rank}"][data-file="${from.file}"]`);
      const toSq   = boardEl.querySelector(`[data-rank="${to.rank}"][data-file="${to.file}"]`);
      if (!fromSq || !toSq) return resolve();

      const piece = gameState.board[from.rank][from.file];
      if (!piece) return resolve();

      const fr = fromSq.getBoundingClientRect();
      const tr = toSq.getBoundingClientRect();

      const anim = document.createElement('div');
      const isBackRankAnim = (piece.type === 'N' || piece.type === 'R') && (from.rank === 0 || from.rank === 7);
      anim.className = `piece-animating type-${piece.type}${isBackRankAnim ? ' back-rank' : ''}`;
      anim.innerHTML = window.PIECE_SVGS?.[piece.color + piece.type] || SYMBOLS[piece.color + piece.type] || '';
      anim.style.left = fr.left + 'px';
      anim.style.top  = fr.top  + 'px';
      document.body.appendChild(anim);

      // Hide source piece during animation
      const srcPiece = fromSq.querySelector('.piece-svg');
      if (srcPiece) srcPiece.style.opacity = '0';

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          anim.style.left = tr.left + 'px';
          anim.style.top  = tr.top  + 'px';
          anim.addEventListener('transitionend', () => {
            anim.remove();
            if (srcPiece) srcPiece.style.opacity = '';

            resolve();
          }, { once: true });
          setTimeout(resolve, 250); // safety fallback
        });
      });
    });
  }

  // ── Promotion modal ────────────────────────────────────────
  function askPromotion(rank, file, color) {
    return new Promise(resolve => {
      const modal  = document.getElementById('modal-promotion');
      const panel  = document.getElementById('promotion-panel');
      const choices = document.getElementById('promotion-choices');
      choices.innerHTML = '';

      const pieces = ['Q','R','B','N'];
      pieces.forEach(type => {
        const btn = document.createElement('div');
        btn.className = 'promo-piece';
        btn.title = PIECE_NAMES[type];
        btn.innerHTML = window.PIECE_SVGS?.[color + type] || SYMBOLS[color + type] || type;
        btn.addEventListener('click', () => {
          modal.classList.add('hidden');
          resolve(type);
        });
        choices.appendChild(btn);
      });

      // Position near promotion square
      const sq = boardEl.querySelector(`[data-rank="${rank}"][data-file="${file}"]`);
      if (sq) {
        const rect = sq.getBoundingClientRect();
        panel.style.position = 'absolute';
        panel.style.left = Math.min(rect.left, window.innerWidth - 320) + 'px';
        panel.style.top  = rank === 0
          ? (rect.bottom + 8) + 'px'
          : (rect.top - 120) + 'px';
        modal.style.background = 'rgba(0,0,0,0.5)';
      }

      modal.classList.remove('hidden');
    });
  }

  // ── Game End ───────────────────────────────────────────────
  function endGame(reason) {
    gameOver = true;
    clearInterval(timerInterval);

    const overlay  = document.getElementById('overlay-end');
    const iconEl   = document.getElementById('end-icon');
    const resultEl = document.getElementById('end-result');
    const subEl    = document.getElementById('end-subtitle');

    let icon = '♔', result = '', sub = '';

    if (reason === 'checkmate') {
      const winner = gameState.turn === 'w' ? 'Black' : 'White';
      icon = gameState.turn === 'w' ? '♚' : '♔';
      result = 'Checkmate';
      sub = `${winner} wins!`;
      SoundManager.play(
        (gameConfig.mode === 'ai' && winner.toLowerCase() === (gameConfig.playerColor === 'w' ? 'white' : 'black')) ? 'win' : 'loss'
      );
    } else if (reason === 'stalemate') {
      icon = '½'; result = 'Stalemate'; sub = 'Draw by stalemate';
      SoundManager.play('draw');
    } else if (reason === 'draw') {
      icon = '½'; result = 'Draw'; sub = 'Game drawn';
      SoundManager.play('draw');
    } else if (reason === 'resigned') {
      const winner = gameState.turn === 'w' ? 'Black' : 'White';
      icon = gameState.turn === 'w' ? '⚑' : '⚑';
      result = 'Resigned'; sub = `${winner} wins!`;
      SoundManager.play('loss');
    } else if (reason === 'timeout') {
      const winner = gameState.turn === 'w' ? 'Black' : 'White';
      icon = '⏱'; result = 'Time Out'; sub = `${winner} wins!`;
      SoundManager.play(gameState.turn === gameConfig.playerColor ? 'loss' : 'win');
    }

    iconEl.textContent   = icon;
    resultEl.textContent = result;
    subEl.textContent    = sub;

    setTimeout(() => overlay.classList.remove('hidden'), 300);
  }

  // ── Timers ─────────────────────────────────────────────────
  function startTimerTick() {
    clearInterval(timerInterval);
    timerInterval = setInterval(() => {
      if (gameOver) { clearInterval(timerInterval); return; }
      if (gameConfig.timeSeconds === 0) return;
      timers[gameState.turn]--;
      if (timers[gameState.turn] <= 0) {
        timers[gameState.turn] = 0;
        updateTimerDisplay();
        gameState.status = 'timeout';
        endGame('timeout');
        return;
      }
      updateTimerDisplay();
    }, 1000);
  }

  function updateTimerDisplay() {
    const fmt = s => `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
    const playerColor = gameConfig?.playerColor || 'w';
    const oppColor    = playerColor === 'w' ? 'b' : 'w';

    const pTime = timers[playerColor];
    const oTime = timers[oppColor];

    if (timePlayerEl)   timePlayerEl.textContent   = fmt(pTime);
    if (timeOpponentEl) timeOpponentEl.textContent = fmt(oTime);

    timerPlBoxEl?.classList.toggle('low', pTime > 0 && pTime <= 10);
    timerOpBoxEl?.classList.toggle('low', oTime > 0 && oTime <= 10);
  }

  function updateTimerActive() {
    if (!gameConfig || gameConfig.timeSeconds === 0) return;
    const playerColor = gameConfig.playerColor || 'w';
    timerPlBoxEl?.classList.toggle('active', gameState.turn === playerColor);
    timerOpBoxEl?.classList.toggle('active', gameState.turn !== playerColor);
  }

  // ── Move History ───────────────────────────────────────────
  function renderMoveHistory() {
    moveListEl.innerHTML = '';
    const hist = gameState.history;
    for (let i = 0; i < hist.length; i += 2) {
      const row = document.createElement('div');
      row.classList.add('move-row');
      const num  = document.createElement('span');
      num.classList.add('move-num');
      num.textContent = Math.floor(i/2) + 1 + '.';
      const wm = document.createElement('span');
      wm.classList.add('move-cell');
      wm.textContent = hist[i]?.notation || '';
      if (i === hist.length - 1 || i === hist.length - 2) wm.classList.add('active');
      const bm = document.createElement('span');
      bm.classList.add('move-cell');
      bm.textContent = hist[i+1]?.notation || '';
      if (i+1 === hist.length - 1) bm.classList.add('active');
      row.append(num, wm, bm);
      moveListEl.appendChild(row);
    }
    const movesBody = moveListEl.parentElement;
    if (movesBody) movesBody.scrollTop = movesBody.scrollHeight;
  }

  // ── Captured Pieces ────────────────────────────────────────
  function renderCaptured() {
    const playerColor = gameConfig?.playerColor || 'w';
    const oppColor    = playerColor === 'w' ? 'b' : 'w';
    const pCaps = playerColor === 'w' ? gameState.capturedByWhite : gameState.capturedByBlack;
    const oCaps = playerColor === 'w' ? gameState.capturedByBlack : gameState.capturedByWhite;
    renderCapIcons(capIconsYouEl, pCaps, oppColor);
    renderCapIcons(capIconsOppEl, oCaps, playerColor);
  }

  function renderCapIcons(container, captures, pieceColor) {
    if (!container) return;
    const sortOrder = { Q:0, R:1, B:2, N:3, P:4 };
    const counts = {};
    captures.forEach(t => { counts[t] = (counts[t] || 0) + 1; });

    // Save previous counts before clearing
    const prevCounts = {};
    container.querySelectorAll('[data-type]').forEach(el => {
      prevCounts[el.dataset.type] = parseInt(el.dataset.count || '0');
    });

    const sorted = Object.entries(counts).sort((a, b) => sortOrder[a[0]] - sortOrder[b[0]]);
    container.innerHTML = '';

    sorted.forEach(([type, count]) => {
      const key = pieceColor + type;
      const isNew = count > (prevCounts[type] || 0);

      const group = document.createElement('div');
      group.className = 'cap-group' + (isNew ? ' cap-group-new' : '');
      group.dataset.type = type;
      group.dataset.count = count;

      const icon = document.createElement('div');
      icon.className = 'cap-icon';
      icon.innerHTML = window.PIECE_SVGS?.[key] || SYMBOLS[key] || '';
      group.appendChild(icon);

      if (count > 1) {
        const badge = document.createElement('span');
        badge.className = 'cap-count';
        badge.textContent = '×' + count;
        group.appendChild(badge);
      }

      container.appendChild(group);
    });
  }

  // ── Action Bar Buttons ─────────────────────────────────────
  document.getElementById('btn-resign').addEventListener('click', () => {
    if (gameOver) return;
    gameState.status = 'resigned';
    endGame('resigned');
  });

  document.getElementById('btn-undo').addEventListener('click', () => {
    if (gameOver || !gameState.history.length) return;
    // In AI mode, undo 2 moves (own + AI); in local mode, undo 1
    const undoCount = gameConfig.mode === 'ai' ? 2 : 1;
    let st = ChessEngine.createGameState();
    const replayMoves = gameState.history.slice(0, Math.max(0, gameState.history.length - undoCount));
    for (const h of replayMoves) {
      st = ChessEngine.applyMove(st, h.from, h.to, h.to.promotion);
    }
    gameState = st;
    selected = null; legalMoves = [];
    renderBoard();
    SoundManager.play('move');
  });

  document.getElementById('btn-flip').addEventListener('click', () => {
    boardFlipped = !boardFlipped;
    buildLabels();
    renderBoard();
  });

  document.getElementById('btn-home-game').addEventListener('click', () => {
    clearInterval(timerInterval);
    gameOver = true;
    document.getElementById('overlay-end').classList.add('hidden');
    App.showScreen('home');
  });

  // ── Game End Overlay Buttons ───────────────────────────────
  document.getElementById('btn-rematch').addEventListener('click', () => {
    document.getElementById('overlay-end').classList.add('hidden');
    initGame(gameConfig);
  });

  document.getElementById('btn-new-game').addEventListener('click', () => {
    document.getElementById('overlay-end').classList.add('hidden');
    App.showScreen('setup');
  });

  document.getElementById('btn-exit-home').addEventListener('click', () => {
    document.getElementById('overlay-end').classList.add('hidden');
    clearInterval(timerInterval);
    App.showScreen('home');
  });

})();
