
// ========================================
// Othello - AI Engine
// Minimaxによる先読み
// ========================================

// 盤面の各マスの評価値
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

// 探索する深さ
const AI_SEARCH_DEPTH = 3;

// 盤面全体を評価
function evaluateBoard(board, aiColor) {

  const opponent = opponentOf(aiColor);

  const counts = getDiscCounts(board);

  // ゲーム終了時は勝敗を最優先
  if (isGameOver(board)) {

    const difference =
      aiColor === 1
        ? counts.black - counts.white
        : counts.white - counts.black;

    if (difference > 0) return 100000 + difference;
    if (difference < 0) return -100000 + difference;

    return 0;
  }

  let positionScore = 0;

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {

      if (board[row][col] === aiColor) {
        positionScore += POSITION_WEIGHTS[row][col];
      } else if (board[row][col] === opponent) {
        positionScore -= POSITION_WEIGHTS[row][col];
      }
    }
  }

  // 合法手の数を比較
  const myMoves = getLegalMoves(board, aiColor).length;
  const opponentMoves =
    getLegalMoves(board, opponent).length;

  const mobilityScore =
    (myMoves - opponentMoves) * 8;

  // 石数の差も少し評価
  const discDifference =
    aiColor === 1
      ? counts.black - counts.white
      : counts.white - counts.black;

  return (
    positionScore +
    mobilityScore +
    discDifference * 2
  );
}

// Minimax探索
function minimax(board, depth, currentColor, aiColor) {

  // 深さに達したら盤面を評価
  if (depth === 0 || isGameOver(board)) {
    return evaluateBoard(board, aiColor);
  }

  const legalMoves = getLegalMoves(board, currentColor);

  // 合法手がない場合はパス
  if (legalMoves.length === 0) {
    return minimax(
      board,
      depth,
      opponentOf(currentColor),
      aiColor
    );
  }

  // AIの番：最大の評価値を探す
  if (currentColor === aiColor) {

    let bestScore = -Infinity;

    for (const move of legalMoves) {

      const nextBoard = applyMove(
        board,
        move.row,
        move.col,
        currentColor
      );

      const score = minimax(
        nextBoard,
        depth - 1,
        opponentOf(currentColor),
        aiColor
      );

      bestScore = Math.max(bestScore, score);
    }

    return bestScore;
  }

  // 相手の番：最小の評価値を探す
  let bestScore = Infinity;

  for (const move of legalMoves) {

    const nextBoard = applyMove(
      board,
      move.row,
      move.col,
      currentColor
    );

    const score = minimax(
      nextBoard,
      depth - 1,
      opponentOf(currentColor),
      aiColor
    );

    bestScore = Math.min(bestScore, score);
  }

  return bestScore;
}

// AIが最善手を選ぶ
function chooseAIMove(board, color) {

  const legalMoves = getLegalMoves(board, color);

  if (legalMoves.length === 0) {
    return null;
  }

  let bestMove = null;
  let bestScore = -Infinity;

  for (const move of legalMoves) {

    const nextBoard = applyMove(
      board,
      move.row,
      move.col,
      color
    );

    const score = minimax(
      nextBoard,
      AI_SEARCH_DEPTH - 1,
      opponentOf(color),
      color
    );

    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }
  }

  return bestMove;
}
