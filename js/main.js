
// ========================================
// Othello - Main Controller
// ゲーム進行管理
// ========================================

let board;
let currentPlayer;
let gameFinished = false;

let aiWorker = null;
let aiTimer = null;
let aiBestMove = null;

// AIの思考時間（ミリ秒）
const AI_TIME_LIMIT = 10000;

// ゲーム初期化
function startGame() {

  // 実行中のAIを停止
  if (aiTimer !== null) {
    clearTimeout(aiTimer);
    aiTimer = null;
  }

  if (aiWorker !== null) {
    aiWorker.terminate();
    aiWorker = null;
  }

  aiBestMove = null;

  board = createInitialBoard();
  currentPlayer = 1;
  gameFinished = false;

  renderGame();
}

// マスを選択
function handleCellClick(row, col) {

  if (gameFinished || currentPlayer !== 1) {
    return;
  }

  if (!isLegalMove(board, row, col, currentPlayer)) {
    return;
  }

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

    currentPlayer = opponentOf(currentPlayer);

    // 双方とも打てない場合
    if (mustPass(board, currentPlayer)) {
      finishGame();
      renderGame();
      return;
    }
  }

  renderGame();

  if (currentPlayer === -1) {
    startAITurn();
  }
}

// AIの手番
function startAITurn() {

  // 万一のエラーや時間切れに備えた初期候補
  const legalMoves = getLegalMoves(board, -1);

  if (legalMoves.length === 0) {
    nextTurn();
    return;
  }

  aiBestMove = legalMoves[0];

  const worker = new Worker("./js/ai-worker.js");

  aiWorker = worker;


  // 残りの空きマス数で終盤かどうか判定
  const empty = getDiscCounts(board).empty;

  // 終盤以外は10秒で探索を打ち切る
  if (empty > 12) {

    aiTimer = setTimeout(() => {

      if (aiWorker !== worker) {
        return;
      }

      const move = aiBestMove;

      finishAITurn(worker, move);

    }, AI_TIME_LIMIT);
  }

  // Workerからのメッセージ
  worker.onmessage = function(event) {

    // 古いWorkerからの通知は無視
    if (aiWorker !== worker) {
      return;
    }

    const data = event.data;

    // 探索途中の結果
    if (data.type === "progress") {

      if (data.move !== null) {
        aiBestMove = data.move;
      }
             const statusElement =
        document.getElementById("status");

      if (statusElement) {
        statusElement.textContent =
          `白が考えています…（深さ${data.depth}）`;
      }

      // 探索統計を表示
      const statsElement =
        document.getElementById("ai-stats");

      if (statsElement && data.stats) {

        statsElement.textContent =
          `探索回数: ${data.stats.nodes.toLocaleString()}\n` +
          `置換表検索: ${data.stats.ttProbes.toLocaleString()}\n` +
          `ヒット: ${data.stats.ttHits.toLocaleString()}\n` +
          `探索打ち切り: ${data.stats.ttCutoffs.toLocaleString()}\n` +
          `最善手利用: ${data.stats.ttMoveOrders.toLocaleString()}`;
      }
      return;
    }

    // 探索完了
    if (data.type === "done") {

      finishAITurn(worker, data.move);
      return;
    }

    // エラー
    if (data.type === "error") {

      console.error("AIエラー:", data.message);

      finishAITurn(worker, aiBestMove);
    }
  };

  // Worker自体のエラー
  worker.onerror = function(error) {

    console.error("Workerエラー:", error.message);

    if (aiWorker === worker) {
      finishAITurn(worker, aiBestMove);
    }
  };

  // 盤面をWorkerへ送信
  worker.postMessage({
    board: board,
    color: -1
  });
}

// AIの着手を確定
function finishAITurn(worker, move) {

  if (aiWorker !== worker) {
    return;
  }

  // タイマー停止
  if (aiTimer !== null) {
    clearTimeout(aiTimer);
    aiTimer = null;
  }

  // Worker停止
  worker.terminate();
  aiWorker = null;

  // 念のため合法手を再確認
  if (
    move !== null &&
    isLegalMove(board, move.row, move.col, -1)
  ) {

    board = applyMove(
      board,
      move.row,
      move.col,
      -1
    );
  }

  aiBestMove = null;

  nextTurn();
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
