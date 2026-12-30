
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

// 対局履歴（各着手・パス後の盤面）
let gameHistory = [];
let historyIndex = 0;
let viewingHistory = false;

// AIの直近の判断情報
let aiBestDetails = null;
let aiBestMode = null;
let aiBestDepth = null;

// AIの思考時間（ミリ秒）
const AI_TIME_LIMIT = 10000;

// 履歴を1件記録する
function recordHistory(action, aiMeta = null) {

  gameHistory.push({
    board: cloneBoard(board),
    player: action.type === "start"
  ? currentPlayer
  : opponentOf(action.color),
    action: action,
    aiMeta: aiMeta
  });

  historyIndex = gameHistory.length - 1;
}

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

  // 履歴を初期化して、開始盤面を記録
  gameHistory = [];
  historyIndex = 0;
  viewingHistory = false;

  recordHistory({ type: "start" });

  renderGame();
}

// マスを選択
function handleCellClick(row, col) {

  if (viewingHistory || gameFinished || currentPlayer !== 1) {
    return;
  }

  if (!isLegalMove(board, row, col, currentPlayer)) {
    return;
  }

  board = applyMove(board, row, col, 1);

  recordHistory({
    type: "move",
    color: 1,
    row: row,
    col: col
  });

  nextTurn();
}

// 次の手番へ
function nextTurn() {

currentPlayer = opponentOf(currentPlayer);

if (mustPass(board, currentPlayer)) {

  // パスした側を記録
  recordHistory({
    type: "pass",
    color: currentPlayer
  });

  currentPlayer = opponentOf(currentPlayer);

  if (mustPass(board, currentPlayer)) {

    // もう一方もパス
    recordHistory({
      type: "pass",
      color: currentPlayer
    });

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


// ========================================
// AI Reason
// AIが選んだ手の理由を文章にする
// ========================================

function createAIReason(details, mode, depth) {

  if (!details) {
    return "思考中です。";
  }

  const reasons = [];

  if (details.terminal) {

    if (details.totalScore > 0) {
      reasons.push("この手で勝利が確定します。");
    } else if (details.totalScore < 0) {
      reasons.push("この手では敗北が確定します。");
    } else {
      reasons.push("この手では引き分けになります。");
    }

  } else {

    if (details.positionScore > 0) {
      reasons.push("盤面の位置評価が有利です。");
    } else if (details.positionScore < 0) {
      reasons.push("盤面の位置評価は不利ですが、他の要素も考慮しています。");
    }

    if (details.mobilityDifference > 0) {
      reasons.push("相手より合法手が多く、選択肢を確保できます。");
    } else if (details.mobilityDifference < 0) {
      reasons.push("相手より合法手は少ない状態です。");
    }

    if (details.discDifference > 0) {
      reasons.push("石数で相手を上回っています。");
    } else if (details.discDifference < 0) {
      reasons.push("石数では相手を下回っています。");
    }

    if (reasons.length === 0) {
      reasons.push("評価項目に大きな差はありません。");
    }
  }

  let stage = "中盤";

  if (mode === "opening") {
    stage = "序盤";
  } else if (mode === "endgame") {
    stage = "終盤";
  }

  return (
    `${stage}の判断（探索深度 ${depth}）\n` +
    reasons.join("\n")
  );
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
  aiBestDetails = null;
  aiBestMode = null;
  aiBestDepth = null;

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
        aiBestDetails = data.details;
        aiBestMode = data.mode;
        aiBestDepth = data.depth;
      }
             const statusElement =
        document.getElementById("status");

      if (statusElement) {
        statusElement.textContent =
          `白が考えています…`;
      }

      
      // AIが選んだ手の理由を表示
      const reasonElement =
        document.getElementById("ai-reason");

      if (reasonElement && data.details) {
        reasonElement.textContent =
          createAIReason(
            data.details,
            data.mode,
            data.depth
          );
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
if (move !== null && isLegalMove(board, move.row, move.col, -1)) {

  board = applyMove(board, move.row, move.col, -1);

  recordHistory({
    type: "move",
    color: -1,
    row: move.row,
    col: move.col
  }, {
    details: aiBestDetails,
    mode: aiBestMode,
    depth: aiBestDepth,
    reason: createAIReason(
      aiBestDetails,
      aiBestMode,
      aiBestDepth
    )
  });
}

  aiBestMove = null;

  nextTurn();
}

// ゲーム終了
function finishGame() {
  gameFinished = true;
}

// ひとつ前の履歴へ
function showPreviousHistory() {

  if (historyIndex <= 0) {
    return;
  }

  historyIndex--;
  viewingHistory = true;

  renderGame();
}

// ひとつ先の履歴へ
function showNextHistory() {

  if (historyIndex >= gameHistory.length - 1) {
    return;
  }

  historyIndex++;

  // 最新の履歴に戻ったら通常表示に戻す
  viewingHistory =
    historyIndex !== gameHistory.length - 1;

  renderGame();
}

// 最新の盤面へ戻る
function showLatestHistory() {

  historyIndex = gameHistory.length - 1;
  viewingHistory = false;

  renderGame();
}

// 盤面描画
function renderGame() {

  // 履歴閲覧中は保存済みの盤面を表示
  const displayEntry = viewingHistory
    ? gameHistory[historyIndex]
    : null;

  const displayBoard = displayEntry
    ? displayEntry.board
    : board;

  const displayPlayer = displayEntry
    ? displayEntry.player
    : currentPlayer;

  const boardElement = document.getElementById("board");
  const statusElement = document.getElementById("status");
  const countElement = document.getElementById("counts");

  if (!boardElement) return;

  boardElement.innerHTML = "";

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {

      const cell = document.createElement("button");
      cell.className = "cell";

      const value = displayBoard[row][col];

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
  const counts = getDiscCounts(displayBoard);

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

    } else if (displayPlayer === 1) {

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

  document
    .getElementById("history-prev")
    ?.addEventListener("click", showPreviousHistory);

  document
    .getElementById("history-next")
    ?.addEventListener("click", showNextHistory);

  document
    .getElementById("history-latest")
    ?.addEventListener("click", showLatestHistory);
}

// 起動
document.addEventListener("DOMContentLoaded", () => {
  setupGameControls();
  startGame();
});
