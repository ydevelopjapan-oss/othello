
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


// ========================================
// Transposition Table
// 探索済み盤面の記録
// ========================================

// 盤面の評価結果を保存する
const transpositionTable = new Map();

// 保存する最大件数
const TRANSPOSITION_TABLE_LIMIT = 200000;

// 盤面を識別するキーを作る
function createBoardKey(board, currentColor, aiColor) {

  let key = "";

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {

      key += board[row][col] + ",";
    }
  }

  // 手番とAIの色も識別に含める
  key += `|${currentColor}|${aiColor}`;

  return key;
}

// 評価結果を保存する
function saveTransposition(
  key,
  depth,
  score,
  flag,
  bestMove
) {

  // 容量上限に達したら古い記録を削除
  if (
    transpositionTable.size >=
    TRANSPOSITION_TABLE_LIMIT
  ) {
    transpositionTable.clear();
  }

  transpositionTable.set(key, {
    depth,
    score,
    flag,
    bestMove
  });
}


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

  // ゲームの進行段階を計算
  const occupied = 64 - counts.empty;
  const progress = occupied / 64;

  // 盤面の位置評価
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

  const mobilityDifference = myMoves - opponentMoves;

  // 石数の差
  const discDifference =
    aiColor === 1
      ? counts.black - counts.white
      : counts.white - counts.black;

  // 序盤・中盤・終盤で重みを変える
  let mobilityWeight;
  let discWeight;

  if (progress < 0.4) {
    // 序盤
    mobilityWeight = 12;
    discWeight = 0.5;

  } else if (progress < 0.75) {
    // 中盤
    mobilityWeight = 8;
    discWeight = 2;

  } else {
    // 終盤
    mobilityWeight = 4;
    discWeight = 8;
  }

  const mobilityScore =
    mobilityDifference * mobilityWeight;

  const discScore =
    discDifference * discWeight;

  return (
    positionScore +
    mobilityScore +
    discScore
  );
}

// ========================================
// Move Ordering
// 着手順序の最適化
// ========================================

function orderMoves(board, moves, currentColor, aiColor) {

  const maximizing = currentColor === aiColor;

  // 各候補手を実際に盤面へ反映して評価
  const orderedMoves = moves.map(move => {

    const nextBoard = applyMove(
      board,
      move.row,
      move.col,
      currentColor
    );

    return {
      move,
      score: evaluateBoard(nextBoard, aiColor)
    };
  });

  // AIは高い評価値から、
  // 相手は低い評価値から調べる
  orderedMoves.sort((a, b) => {

    return maximizing
      ? b.score - a.score
      : a.score - b.score;
  });

  return orderedMoves.map(item => item.move);
}

// ========================================
// Alpha-Beta Search
// α-β枝刈り
// ========================================

function alphaBeta(
  board,
  depth,
  currentColor,
  aiColor,
  alpha,
  beta
) {

  if (depth === 0 || isGameOver(board)) {
    return evaluateBoard(board, aiColor);
  }

  let legalMoves = getLegalMoves(board, currentColor);

  // 合法手がなければパス
  if (legalMoves.length === 0) {

    return alphaBeta(
      board,
      depth,
      opponentOf(currentColor),
      aiColor,
      alpha,
      beta
    );
  }

  // 着手順序を最適化
  legalMoves = orderMoves(
    board,
    legalMoves,
    currentColor,
    aiColor
  );

  // AIの番：最大値を探す
  if (currentColor === aiColor) {

    let bestScore = -Infinity;

    for (const move of legalMoves) {

      const nextBoard = applyMove(
        board,
        move.row,
        move.col,
        currentColor
      );

      const score = alphaBeta(
        nextBoard,
        depth - 1,
        opponentOf(currentColor),
        aiColor,
        alpha,
        beta
      );

      bestScore = Math.max(bestScore, score);
      alpha = Math.max(alpha, bestScore);

      if (alpha >= beta) {
        break;
      }
    }

    return bestScore;
  }

  // 相手の番：最小値を探す
  let bestScore = Infinity;

  for (const move of legalMoves) {

    const nextBoard = applyMove(
      board,
      move.row,
      move.col,
      currentColor
    );

    const score = alphaBeta(
      nextBoard,
      depth - 1,
      opponentOf(currentColor),
      aiColor,
      alpha,
      beta
    );

    bestScore = Math.min(bestScore, score);
    beta = Math.min(beta, bestScore);

    if (alpha >= beta) {
      break;
    }
  }

  return bestScore;
}


// ========================================
// Iterative Deepening
// 時間制限に対応した反復深化
// ========================================

function chooseAIMove(board, color, onProgress = null) {

  let legalMoves = getLegalMoves(board, color);

  if (legalMoves.length === 0) {
    return null;
  }

  // 最初の候補を評価順に並べる
  legalMoves = orderMoves(
    board,
    legalMoves,
    color,
    color
  );

  // 最低限の候補手
  let bestMove = legalMoves[0];

  // 残りの空きマス数を探索深度の上限とする
  // 1手打つごとに空きマスが1つ減るため
  const maxDepth = getDiscCounts(board).empty;

  // 深さ1から順番に探索
  for (let depth = 1; depth <= maxDepth; depth++) {

    let iterationBestMove = null;
    let iterationBestScore = -Infinity;

    for (const move of legalMoves) {

      const nextBoard = applyMove(
        board,
        move.row,
        move.col,
        color
      );

      const score = alphaBeta(
        nextBoard,
        depth - 1,
        opponentOf(color),
        color,
        -Infinity,
        Infinity
      );

      if (score > iterationBestScore) {
        iterationBestScore = score;
        iterationBestMove = move;
      }
    }

    // この深さの探索が完了した場合のみ更新
    if (iterationBestMove !== null) {

      bestMove = iterationBestMove;

      // 完了した探索結果を通知
      if (typeof onProgress === "function") {

        onProgress(
          bestMove,
          depth,
          iterationBestScore
        );

      }
    }

    // 次の深さでは前回の最善手を優先
    legalMoves = [
      bestMove,
      ...legalMoves.filter(move =>
        move !== bestMove
      )
    ];
  }

  return bestMove;
}
