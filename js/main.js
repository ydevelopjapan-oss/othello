
// ========================================
// Othello - Main Controller
// ゲーム進行管理
// ========================================

let board;
let currentPlayer;
let gameFinished = false;
let aiTimer = null;

// ゲーム初期化
function startGame() {

  if (aiTimer !== null) {
    clearTimeout(aiTimer);
    aiTimer = null;
  }

  board = createInitialBoard();
  currentPlayer = 1;
  gameFinished = false;

  renderGame();
}

// マスを選択
function handleCellClick(row, col) {

  // ゲーム終了後、AIの番は操作できない
  if (gameFinished || currentPlayer !== 1) {
    return;
  }

  if (!isLegalMove(board, row, col, currentPlayer)) {
    return;
  }

  // 黒の着手
  board = applyMove(
    board,
    row,
    col,
    currentPlayer
  );

  nextTurn();
}

// 次の手番へ
function nextTurn() {

  currentPlayer = opponentOf(currentPlayer);

  // 次のプレイヤーが打てない場合
  if (mustPass(board, currentPlayer)) {

    // 元のプレイヤーに戻す
    currentPlayer = opponentOf(currentPlayer);

    // 双方とも打てない場合
    if (mustPass(board, currentPlayer)) {
      finishGame();
      renderGame();
      return;
    }
  }

  renderGame();

  // AIの番なら自動で着手
  if (currentPlayer === -1) {
    startAITurn();
  }
}

// AIの手番
function startAITurn() {

  aiTimer = setTimeout(() => {

    aiTimer = null;

    if (gameFinished || currentPlayer !== -1) {
      return;
    }

    const move = chooseAIMove(board, -1);

    // 合法手がなければパス
    if (move !== null) {

      board = applyMove(
        board,
        move.row,
        move.col,
        -1
      );
    }

    nextTurn();

  }, 500);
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

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {

      const cell = document.createElement("button");
      cell.className = "cell";

      const value = board[row][col];

      if (value === 1) {
        cell.innerHTML = '<span class="disc black"></span>';
      } else if (value === -1) {
        cell.innerHTML = '<span class="disc white"></span>';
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

    } else if (currentPlayer === 1) {

      statusElement.textContent = "黒の番です";

    } else {

      statusElement.textContent = "白が考えています…";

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
