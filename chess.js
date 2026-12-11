"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const boardEl = document.getElementById("chess-board");
  if (!boardEl) return;

  const statusEl = document.getElementById("chess-status");
  const substatusEl = document.getElementById("chess-substatus");
  const moveListEl = document.getElementById("move-list");
  const moveCountEl = document.getElementById("move-count");
  const capturedWhiteEl = document.getElementById("captured-by-white");
  const capturedBlackEl = document.getElementById("captured-by-black");
  const topPlayerLabel = document.getElementById("top-player-label");
  const resetBtn = document.getElementById("reset-game");
  const undoBtn = document.getElementById("undo-move");
  const modeBtns = document.querySelectorAll(".mode-btn");
  const overlayEl = document.getElementById("board-overlay");
  const overlayTextEl = document.getElementById("board-overlay-text");
  const overlayTimerEl = document.getElementById("board-overlay-timer");

  const INTRO_MESSAGE =
    "HI, I'M AHMAD. IF YOU WANT TO KNOW MORE ABOUT ME, YOU HAVE TO BEAT MY BOT";
  const CHECKMATE_MESSAGE =
    "I always dreamed of achievments, and I always worked really hard for it. I failed every single time, but I learned how to get up every single time. I will never stop and never look back until I get everything I want. I promise.";

  const SYMBOLS = {
    wK: "♔", wQ: "♕", wR: "♖", wB: "♗", wN: "♘", wP: "♙",
    bK: "♚", bQ: "♛", bR: "♜", bB: "♝", bN: "♞", bP: "♟"
  };

  const VALUES = { P: 10, N: 30, B: 32, R: 50, Q: 90, K: 900 };
  const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];

  let board = [];
  let turn = "w";
  let selected = null;
  let legalMoves = [];
  let mode = "bot";
  let gameOver = false;
  let isLocked = false;
  let history = [];
  let moveNotation = [];
  let capturedByWhite = [];
  let capturedByBlack = [];
  let botTimer = null;
  let overlayTimeout = null;
  let overlayInterval = null;

  function clearBoardOverlay() {
    clearTimeout(overlayTimeout);
    clearInterval(overlayInterval);
    isLocked = false;
    if (overlayEl) {
      overlayEl.hidden = true;
    }
  }

  function showBoardOverlay(message, durationSeconds, onComplete) {
    clearBoardOverlay();
    if (!overlayEl || !overlayTextEl) {
      if (onComplete) onComplete();
      return;
    }

    isLocked = true;
    overlayTextEl.textContent = message;
    overlayEl.hidden = false;

    let remaining = durationSeconds;
    if (overlayTimerEl) {
      overlayTimerEl.textContent =
        durationSeconds === 5 ? `Starting in ${remaining}s` : `${remaining}s`;
    }

    overlayInterval = setInterval(() => {
      remaining -= 1;
      if (overlayTimerEl && remaining > 0) {
        overlayTimerEl.textContent =
          durationSeconds === 5 ? `Starting in ${remaining}s` : `${remaining}s`;
      }
    }, 1000);

    overlayTimeout = setTimeout(() => {
      clearBoardOverlay();
      if (onComplete) onComplete();
    }, durationSeconds * 1000);
  }

  function createInitialBoard() {
    return [
      ["bR", "bN", "bB", "bQ", "bK", "bB", "bN", "bR"],
      ["bP", "bP", "bP", "bP", "bP", "bP", "bP", "bP"],
      [null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null],
      ["wP", "wP", "wP", "wP", "wP", "wP", "wP", "wP"],
      ["wR", "wN", "wB", "wQ", "wK", "wB", "wN", "wR"]
    ];
  }

  function cloneBoard(b) {
    return b.map(row => [...row]);
  }

  function inBounds(r, c) {
    return r >= 0 && r < 8 && c >= 0 && c < 8;
  }

  function getColor(piece) {
    return piece ? piece[0] : null;
  }

  function getPseudoMoves(b, r, c) {
    const piece = b[r][c];
    if (!piece) return [];
    const color = piece[0];
    const type = piece[1];
    const enemy = color === "w" ? "b" : "w";
    const moves = [];

    const addIfValid = (nr, nc) => {
      if (!inBounds(nr, nc)) return false;
      const target = b[nr][nc];
      if (!target) {
        moves.push({ from: [r, c], to: [nr, nc] });
        return true;
      }
      if (getColor(target) === enemy) {
        moves.push({ from: [r, c], to: [nr, nc] });
      }
      return false;
    };

    if (type === "P") {
      const dir = color === "w" ? -1 : 1;
      const startRow = color === "w" ? 6 : 1;
      if (inBounds(r + dir, c) && !b[r + dir][c]) {
        moves.push({ from: [r, c], to: [r + dir, c] });
        if (r === startRow && !b[r + dir * 2][c]) {
          moves.push({ from: [r, c], to: [r + dir * 2, c] });
        }
      }
      for (const dc of [-1, 1]) {
        const nr = r + dir;
        const nc = c + dc;
        if (inBounds(nr, nc) && b[nr][nc] && getColor(b[nr][nc]) === enemy) {
          moves.push({ from: [r, c], to: [nr, nc] });
        }
      }
    } else if (type === "N") {
      const jumps = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
      jumps.forEach(([dr, dc]) => addIfValid(r + dr, c + dc));
    } else if (type === "K") {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr !== 0 || dc !== 0) addIfValid(r + dr, c + dc);
        }
      }
    } else {
      const dirs = [];
      if (type === "R" || type === "Q") dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
      if (type === "B" || type === "Q") dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
      dirs.forEach(([dr, dc]) => {
        let nr = r + dr;
        let nc = c + dc;
        while (addIfValid(nr, nc)) {
          nr += dr;
          nc += dc;
        }
      });
    }
    return moves;
  }

  function applyMove(b, move) {
    const next = cloneBoard(b);
    const [fr, fc] = move.from;
    const [tr, tc] = move.to;
    let piece = next[fr][fc];
    if (piece === "wP" && tr === 0) piece = "wQ";
    if (piece === "bP" && tr === 7) piece = "bQ";
    next[tr][tc] = piece;
    next[fr][fc] = null;
    return next;
  }

  function isKingInCheck(b, color) {
    let kingPos = null;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (b[r][c] === `${color}K`) kingPos = [r, c];
      }
    }
    if (!kingPos) return true;
    const enemy = color === "w" ? "b" : "w";
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (getColor(b[r][c]) === enemy) {
          const pseudo = getPseudoMoves(b, r, c);
          if (pseudo.some(m => m.to[0] === kingPos[0] && m.to[1] === kingPos[1])) {
            return true;
          }
        }
      }
    }
    return false;
  }

  function getLegalMovesForSquare(b, r, c) {
    const piece = b[r][c];
    if (!piece) return [];
    const color = getColor(piece);
    return getPseudoMoves(b, r, c).filter(m => !isKingInCheck(applyMove(b, m), color));
  }

  function getAllLegalMoves(b, color) {
    const all = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (getColor(b[r][c]) === color) {
          all.push(...getLegalMovesForSquare(b, r, c));
        }
      }
    }
    return all;
  }

  function formatMove(piece, move, captured, checkState) {
    const type = piece[1] === "P" ? "" : piece[1];
    const cap = captured ? "x" : "";
    const dest = `${FILES[move.to[1]]}${8 - move.to[0]}`;
    const fromFile = piece[1] === "P" && captured ? FILES[move.from[1]] : "";
    return `${type}${fromFile}${cap}${dest}${checkState}`;
  }

  function executeMove(move) {
    history.push({
      board: cloneBoard(board),
      turn,
      moveNotation: [...moveNotation],
      capturedByWhite: [...capturedByWhite],
      capturedByBlack: [...capturedByBlack]
    });

    const [fr, fc] = move.from;
    const [tr, tc] = move.to;
    const movingPiece = board[fr][fc];
    const capturedPiece = board[tr][tc];

    if (capturedPiece) {
      if (turn === "w") capturedByWhite.push(capturedPiece);
      else capturedByBlack.push(capturedPiece);
    }

    board = applyMove(board, move);
    const nextTurn = turn === "w" ? "b" : "w";
    const nextMoves = getAllLegalMoves(board, nextTurn);
    const inCheck = isKingInCheck(board, nextTurn);

    let checkSuffix = "";
    if (nextMoves.length === 0 && inCheck) checkSuffix = "#";
    else if (inCheck) checkSuffix = "+";

    moveNotation.push(formatMove(movingPiece, move, capturedPiece, checkSuffix));
    turn = nextTurn;
    selected = null;
    legalMoves = [];

    if (nextMoves.length === 0) {
      gameOver = true;
      if (inCheck) {
        const winner = turn === "w" ? "Black" : "White";
        statusEl.textContent = `Checkmate — ${winner} wins.`;
        substatusEl.textContent = "Click New game to play again.";
        render();
        showBoardOverlay(CHECKMATE_MESSAGE, 60, () => {
          render();
        });
        return;
      } else {
        statusEl.textContent = "Stalemate — Draw.";
        substatusEl.textContent = "No legal moves remaining.";
      }
    } else {
      const sideName = turn === "w" ? "White" : "Black";
      statusEl.textContent = inCheck ? `${sideName} is in check.` : `${sideName} to move.`;
      substatusEl.textContent = mode === "bot" && turn === "b"
        ? "Bot is calculating..."
        : "Select a piece to see legal moves.";
    }

    render();

    if (!gameOver && mode === "bot" && turn === "b") {
      botTimer = setTimeout(makeBotMove, 380);
    }
  }

  function evaluateBoard(b) {
    let score = 0;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = b[r][c];
        if (!p) continue;
        const val = VALUES[p[1]] || 0;
        const centerBonus = (3.5 - Math.abs(3.5 - c)) * 0.5 + (3.5 - Math.abs(3.5 - r)) * 0.5;
        if (p[0] === "b") score += val + centerBonus;
        else score -= val + centerBonus;
      }
    }
    return score;
  }

  function makeBotMove() {
    const moves = getAllLegalMoves(board, "b");
    if (!moves.length) return;

    let bestScore = -Infinity;
    let bestMoves = [];

    for (const m of moves) {
      const nextB = applyMove(board, m);
      const replies = getAllLegalMoves(nextB, "w");
      let score;
      if (replies.length === 0) {
        score = isKingInCheck(nextB, "w") ? 9999 : 0;
      } else {
        let worstReply = Infinity;
        for (const rep of replies) {
          const afterRep = applyMove(nextB, rep);
          const evalVal = evaluateBoard(afterRep);
          if (evalVal < worstReply) worstReply = evalVal;
        }
        score = worstReply;
      }

      if (score > bestScore) {
        bestScore = score;
        bestMoves = [m];
      } else if (Math.abs(score - bestScore) < 0.01) {
        bestMoves.push(m);
      }
    }

    const chosen = bestMoves[Math.floor(Math.random() * bestMoves.length)];
    executeMove(chosen);
  }

  function handleSquareClick(r, c) {
    if (gameOver || isLocked) return;
    if (mode === "bot" && turn === "b") return;

    const targetMove = legalMoves.find(m => m.to[0] === r && m.to[1] === c);
    if (targetMove) {
      executeMove(targetMove);
      return;
    }

    const piece = board[r][c];
    if (piece && getColor(piece) === turn) {
      selected = [r, c];
      legalMoves = getLegalMovesForSquare(board, r, c);
    } else {
      selected = null;
      legalMoves = [];
    }
    render();
  }

  function render() {
    boardEl.innerHTML = "";

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const sq = document.createElement("button");
        sq.type = "button";
        sq.className = `sq ${(r + c) % 2 === 0 ? "sq-light" : "sq-dark"}`;
        sq.setAttribute("role", "gridcell");
        sq.setAttribute("aria-label", `${FILES[c]}${8 - r}`);

        if (selected && selected[0] === r && selected[1] === c) {
          sq.classList.add("sq-selected");
        }

        const isLegal = legalMoves.some(m => m.to[0] === r && m.to[1] === c);
        if (isLegal) {
          sq.classList.add(board[r][c] ? "sq-capture" : "sq-hint");
        }

        const piece = board[r][c];
        if (piece) {
          const span = document.createElement("span");
          span.className = `chess-piece ${piece[0] === "w" ? "piece-white" : "piece-black"}`;
          span.textContent = SYMBOLS[piece];
          sq.appendChild(span);
        }

        if (c === 0) {
          const rank = document.createElement("span");
          rank.className = "coord-rank";
          rank.textContent = String(8 - r);
          sq.appendChild(rank);
        }
        if (r === 7) {
          const file = document.createElement("span");
          file.className = "coord-file";
          file.textContent = FILES[c];
          sq.appendChild(file);
        }

        sq.addEventListener("click", () => handleSquareClick(r, c));
        boardEl.appendChild(sq);
      }
    }

    capturedWhiteEl.textContent = capturedByWhite.map(p => SYMBOLS[p]).join(" ");
    capturedBlackEl.textContent = capturedByBlack.map(p => SYMBOLS[p]).join(" ");

    moveListEl.innerHTML = "";
    for (let i = 0; i < moveNotation.length; i += 2) {
      const li = document.createElement("li");
      const whiteMove = moveNotation[i] || "";
      const blackMove = moveNotation[i + 1] || "";
      li.innerHTML = `<span>${whiteMove}</span><span>${blackMove}</span>`;
      moveListEl.appendChild(li);
    }
    moveListEl.scrollTop = moveListEl.scrollHeight;
    moveCountEl.textContent = `${moveNotation.length} ${moveNotation.length === 1 ? "MOVE" : "MOVES"}`;
    undoBtn.disabled = history.length === 0 || isLocked;
  }

  function resetGame() {
    clearTimeout(botTimer);
    clearBoardOverlay();
    board = createInitialBoard();
    turn = "w";
    selected = null;
    legalMoves = [];
    gameOver = false;
    history = [];
    moveNotation = [];
    capturedByWhite = [];
    capturedByBlack = [];
    statusEl.textContent = "Get ready...";
    substatusEl.textContent = "The match starts in 5 seconds.";
    render();

    showBoardOverlay(INTRO_MESSAGE, 5, () => {
      statusEl.textContent = "White to move.";
      substatusEl.textContent = "Select any white piece to see legal moves.";
      render();
    });
  }

  resetBtn.addEventListener("click", resetGame);

  undoBtn.addEventListener("click", () => {
    if (!history.length || isLocked) return;
    clearTimeout(botTimer);
    const steps = mode === "bot" && turn === "w" && history.length >= 2 ? 2 : 1;
    let prev;
    for (let i = 0; i < steps; i++) {
      prev = history.pop();
    }
    if (prev) {
      board = prev.board;
      turn = prev.turn;
      moveNotation = prev.moveNotation;
      capturedByWhite = prev.capturedByWhite;
      capturedByBlack = prev.capturedByBlack;
      gameOver = false;
      selected = null;
      legalMoves = [];
      statusEl.textContent = `${turn === "w" ? "White" : "Black"} to move.`;
      substatusEl.textContent = "Move undone.";
      render();
    }
  });

  modeBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      modeBtns.forEach(b => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      mode = btn.dataset.mode;
      topPlayerLabel.textContent = mode === "bot" ? "Black (Bot)" : "Black (Player 2)";
      resetGame();
    });
  });

  resetGame();
});
