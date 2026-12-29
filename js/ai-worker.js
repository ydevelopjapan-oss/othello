
// ========================================
// Othello - AI Worker
// AI専用処理
// ========================================

// AIに必要なファイルを読み込む
importScripts(
  "./rules.js",
  "./board.js",
  "./ai.js"
);

// ゲーム画面から盤面を受け取る
self.onmessage = function(event) {

  const board = event.data.board;
  const color = event.data.color;

  try {

    // 探索を開始
        const move = chooseAIMove(
      board,
      color,
      function(bestMove, depth, score, stats, mode) {

        // 完了した深さの結果と探索統計を画面へ返す
        self.postMessage({
          type: "progress",
          move: bestMove,
          depth: depth,
          score: score,
          stats: stats,
          mode: mode
        });

      }
    );

    // 探索完了
    self.postMessage({
      type: "done",
      move: move
    });

  } catch (error) {

    self.postMessage({
      type: "error",
      message: error.message
    });

  }
};
