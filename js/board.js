
// ========================================
// Othello - Board Manager
// 盤面管理
// ========================================

// 空の盤面を作成
function createEmptyBoard() {
  return Array.from(
    { length: 8 },
    () => Array(8).fill(0)
  );
}

// 初期盤面を作成
function createInitialBoard() {

  const board = createEmptyBoard();

  // 中央の4マスに石を配置
  board[3][3] = -1;
  board[3][4] = 1;
  board[4][3] = 1;
  board[4][4] = -1;

  return board;
}

// 盤面を複製
function cloneBoard(board) {
  return board.map(row => [...row]);
}

// 石数を取得
function getDiscCounts(board) {

  let black = 0;
  let white = 0;
  let empty = 0;

  for (const row of board) {
    for (const cell of row) {

      if (cell === 1) black++;
      else if (cell === -1) white++;
      else empty++;

    }
  }

  return {
    black,
    white,
    empty
  };
}

// 盤面が正しい形式か検証
function isValidBoard(board) {

  if (!Array.isArray(board) || board.length !== 8) {
    return false;
  }

  return board.every(row =>
    Array.isArray(row) &&
    row.length === 8 &&
    row.every(cell =>
      cell === 0 || cell === 1 || cell === -1
    )
  );
}

// 盤面を文字列に変換
// デバッグやAIの局面記憶に利用
function boardToString(board) {
  return board.map(row => row.join(",")).join("/");
}

