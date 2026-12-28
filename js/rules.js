
// ========================================
// Othello - Rules Engine
// オセロの基本ルール
// ========================================

// 盤面サイズ
const BOARD_SIZE = 8;

// 方向（縦・横・斜めの8方向）
const DIRECTIONS = [
  [-1, -1], [-1, 0], [-1, 1],
  [ 0, -1],          [ 0, 1],
  [ 1, -1], [ 1, 0], [ 1, 1]
];

// 盤面上の座標か判定
function isInsideBoard(row, col) {
  return (
    row >= 0 &&
    row < BOARD_SIZE &&
    col >= 0 &&
    col < BOARD_SIZE
  );
}

// 相手の色を取得
function opponentOf(color) {
  return color === 1 ? -1 : 1;
}

// 指定位置に置いた場合、反転できる石を取得
function getFlippedDiscs(board, row, col, color) {

  // 空きマスでなければ置けない
  if (!isInsideBoard(row, col) || board[row][col] !== 0) {
    return [];
  }

  const opponent = opponentOf(color);
  const flipped = [];

  for (const [dr, dc] of DIRECTIONS) {

    let r = row + dr;
    let c = col + dc;
    const line = [];

    // 相手の石が続く間、調べる
    while (
      isInsideBoard(r, c) &&
      board[r][c] === opponent
    ) {
      line.push([r, c]);
      r += dr;
      c += dc;
    }

    // 相手の石の先に自分の石があれば反転対象
    if (
      line.length > 0 &&
      isInsideBoard(r, c) &&
      board[r][c] === color
    ) {
      flipped.push(...line);
    }
  }

  return flipped;
}

// 合法手か判定
function isLegalMove(board, row, col, color) {
  return getFlippedDiscs(board, row, col, color).length > 0;
}

// 合法手をすべて取得
function getLegalMoves(board, color) {

  const moves = [];

  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {

      const flipped = getFlippedDiscs(
        board, row, col, color
      );

      if (flipped.length > 0) {
        moves.push({
          row,
          col,
          flipped
        });
      }
    }
  }

  return moves;
}

// 着手処理（元の盤面を変更せず、新しい盤面を返す）
function applyMove(board, row, col, color) {

  const flipped = getFlippedDiscs(
    board, row, col, color
  );

  if (flipped.length === 0) {
    return null;
  }

  const newBoard = board.map(line => [...line]);

  newBoard[row][col] = color;

  for (const [r, c] of flipped) {
    newBoard[r][c] = color;
  }

  return newBoard;
}

// パスが必要か判定
function mustPass(board, color) {
  return getLegalMoves(board, color).length === 0;
}

// ゲーム終了判定
function isGameOver(board) {
  return (
    mustPass(board, 1) &&
    mustPass(board, -1)
  );
}

// 石数を数える
function countDiscs(board) {

  let black = 0;
  let white = 0;

  for (const row of board) {
    for (const cell of row) {

      if (cell === 1) black++;
      if (cell === -1) white++;

    }
  }

  return {
    black,
    white,
    empty: BOARD_SIZE * BOARD_SIZE - black - white
  };
}

