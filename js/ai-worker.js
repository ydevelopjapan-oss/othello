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

    // AIの最善手を計算
    const move = chooseAIMove(
      board,
      color,
      function(bestMove) {

        // 探索途中の最善手をゲーム画面に送る
        self.postMessage({
          type: "progress",
          move: bestMove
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
