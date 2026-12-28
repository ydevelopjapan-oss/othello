
// ========================================
// Othello - Main Controller
// ゲーム進行管理
// ========================================

let board;
let currentPlayer;
let gameFinished = false;

// ゲーム初期化
function startGame() {
  board = createInitialBoard();
  currentPlayer = 1;
  gameFinished = false;

  renderGame();
}

// マスを選択
function handleCellClick(row, col) {

  if (gameFinished) return;

  if (!isLegalMove(board, row, col, currentPlayer)) {
    return;
  }

  // 着手
  board = applyMove(
    board,
    row,
    col,
    currentPlayer
  );

  // 次のプレイヤーへ
  currentPlayer = opponentOf(currentPlayer);

  // パス判定
  if (mustPass(board, currentPlayer)) {
    currentPlayer = opponentOf(currentPlayer);

    // 双方とも打てない場合
    if (mustPass(board, currentPlayer)) {
      finishGame();
      renderGame();
      return;
    }
  }

  renderGame();
}

// ゲーム終了
function finishGame() {
  gameFinished = true;
}

// 盤面描画
function renderGame() {

  const boardElement = document.getElementById("board");
  const statusElement = document.getElementById("status");
  const countElement = document.getElementById("counts");

  if (!boardElement) return;

  boardElement.innerHTML = "";

  const legalMoves = gameFinished
    ? []
    : getLegalMoves(board, currentPlayer);

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {

      const cell = document.createElement("button");
      cell.className = "cell";

      const value = board[row][col];

      if (value === 1) {
        cell.innerHTML = '<span class="disc black"></span>';
      } else if (value === -1) {
        cell.innerHTML = '<span class="disc white"></span>';
      } else if (
        legalMoves.some(move =>
          move.row === row && move.col === col
        )
      ) {
        cell.classList.add("legal");
      }

      cell.addEventListener("click", () => {
        handleCellClick(row, col);
      });

      boardElement.appendChild(cell);
    }
  }

  // 石数表示
  const counts = getDiscCounts(board);

  if (countElement) {
    countElement.textContent =
      `黒 ${counts.black} - 白 ${counts.white}`;
  }

  // 状態表示
  if (statusElement) {

    if (gameFinished) {

      let result = "引き分け";

      if (counts.black > counts.white) {
        result = "黒の勝ち！";
      } else if (counts.white > counts.black) {
        result = "白の勝ち！";
      }

      statusElement.textContent =
        `ゲーム終了：${result}`;

    } else {

      statusElement.textContent =
        currentPlayer === 1
          ? "黒の番です"
          : "白の番です";

    }
  }
}

// 新しいゲームボタン
function setupGameControls() {

  const resetButton =
    document.getElementById("reset-button");

  if (resetButton) {
    resetButton.addEventListener("click", startGame);
  }
}

// 起動
document.addEventListener("DOMContentLoaded", () => {
  setupGameControls();
  startGame();
});

