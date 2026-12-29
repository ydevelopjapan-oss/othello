
// ========================================
// Othello - AI Engine
// AIの基本思考
// ========================================

// 盤面の各マスの評価値
// 角は非常に重要、角の隣は慎重に扱う
const POSITION_WEIGHTS = [
  [120, -25,  20,   5,   5,  20, -25, 120],
  [-25, -45,  -5,  -5,  -5,  -5, -45, -25],
  [ 20,  -5,  15,   3,   3,  15,  -5,  20],
  [  5,  -5,   3,   3,   3,   3,  -5,   5],
  [  5,  -5,   3,   3,   3,   3,  -5,   5],
  [ 20,  -5,  15,   3,   3,  15,  -5,  20],
  [-25, -45,  -5,  -5,  -5,  -5, -45, -25],
  [120, -25,  20,   5,   5,  20, -25, 120]
];

// AIの評価関数
function evaluateMove(move) {
  return POSITION_WEIGHTS[move.row][move.col];
}

// AIが着手を選ぶ
function chooseAIMove(board, color) {

  const legalMoves = getLegalMoves(board, color);

  // 合法手がなければパス
  if (legalMoves.length === 0) {
    return null;
  }

  let bestMove = null;
  let bestScore = -Infinity;

  for (const move of legalMoves) {

    const score = evaluateMove(move);

    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }
  }

  return bestMove;
}

