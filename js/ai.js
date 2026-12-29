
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

// ========================================
// Search Statistics
// 探索統計
// ========================================

const searchStats = {
  nodes: 0,
  ttProbes: 0,
  ttHits: 0,
  ttCutoffs: 0,
  ttMoveOrders: 0
};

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


function saveTransposition(
  key,
  depth,
  score,
  flag,
  bestMove
) {

  const existing = transpositionTable.get(key);

  // より深い探索結果が既にある場合は残す
  if (existing !== undefined) {

    if (existing.depth > depth) {
      return;
    }

    // 同じ深さなら、確定値を優先する
    if (
      existing.depth === depth &&
      existing.flag === "EXACT" &&
      flag !== "EXACT"
    ) {
      return;
    }
  }

  // 容量上限に達したら最も古い記録を削除
  if (
    !transpositionTable.has(key) &&
    transpositionTable.size >= TRANSPOSITION_TABLE_LIMIT
  ) {

    const oldestKey =
      transpositionTable.keys().next().value;

    transpositionTable.delete(oldestKey);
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
// Evaluation Details
// 評価結果の内訳
// ========================================

function getEvaluationDetails(board, aiColor) {

  const opponent = opponentOf(aiColor);
  const counts = getDiscCounts(board);

  // 終局時
  if (isGameOver(board)) {

    const difference =
      aiColor === 1
        ? counts.black - counts.white
        : counts.white - counts.black;

    const score =
      difference > 0 ? 100000 + difference :
      difference < 0 ? -100000 + difference : 0;

    return {
      positionScore: 0,
      mobilityScore: 0,
      discScore: 0,
      totalScore: score,
      terminal: true
    };
  }

  // 位置評価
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

  // 合法手数の差
  const myMoves = getLegalMoves(board, aiColor).length;
  const opponentMoves =
    getLegalMoves(board, opponent).length;

  const mobilityDifference = myMoves - opponentMoves;

  // 石数の差
  const discDifference =
    aiColor === 1
      ? counts.black - counts.white
      : counts.white - counts.black;

  // 進行段階に応じた重み
  const progress = (64 - counts.empty) / 64;

  let mobilityWeight;
  let discWeight;

  if (progress < 0.4) {
    mobilityWeight = 12;
    discWeight = 0.5;

  } else if (progress < 0.75) {
    mobilityWeight = 8;
    discWeight = 2;

  } else {
    mobilityWeight = 4;
    discWeight = 8;
  }

  const mobilityScore =
    mobilityDifference * mobilityWeight;

  const discScore =
    discDifference * discWeight;

  return {
    positionScore,
    mobilityScore,
    discScore,
    totalScore:
      positionScore + mobilityScore + discScore,
    mobilityDifference,
    discDifference,
    terminal: false
  };
}


// ========================================
// Move Ordering
// 着手順序の最適化
// ========================================

function orderMoves(
  board,
  moves,
  currentColor,
  aiColor,
  preferredMove = null
) {

  const maximizing = currentColor === aiColor;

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

  orderedMoves.sort((a, b) => {

    return maximizing
      ? b.score - a.score
      : a.score - b.score;
  });

  // 置換表に保存されていた最善手を先頭にする
  if (preferredMove !== null) {

    const index = orderedMoves.findIndex(item =>
      item.move.row === preferredMove.row &&
      item.move.col === preferredMove.col
    );

    if (index > 0) {
      const preferred = orderedMoves.splice(index, 1)[0];
      orderedMoves.unshift(preferred);
    }
  }

  return orderedMoves.map(item => item.move);
}


// ========================================
// Alpha-Beta Search
// α-β枝刈り + 置換表
// ========================================

function alphaBeta(
  board,
  depth,
  currentColor,
  aiColor,
  alpha,
  beta
) {
  searchStats.nodes++;

  if (depth === 0 || isGameOver(board)) {
    return evaluateBoard(board, aiColor);
  }

  const key = createBoardKey(
    board,
    currentColor,
    aiColor
  );

  const originalAlpha = alpha;
  const originalBeta = beta;
  searchStats.ttProbes++;
  const cached = transpositionTable.get(key);

  let preferredMove = null;

  // 保存済みの探索結果を利用
  if (cached !== undefined) {
　　　searchStats.ttHits++;
    preferredMove = cached.bestMove;

    if (cached.depth >= depth) {

      if (cached.flag === "EXACT") {
        searchStats.ttCutoffs++;
        return cached.score;
      }

      if (cached.flag === "LOWER") {
        alpha = Math.max(alpha, cached.score);
      }

      if (cached.flag === "UPPER") {
        beta = Math.min(beta, cached.score);
      }

      if (alpha >= beta) {
        searchStats.ttCutoffs++;
        return cached.score;
      }
    }
  }

  let legalMoves = getLegalMoves(board, currentColor);


  // 合法手がなければパス
  if (legalMoves.length === 0) {

    const score = alphaBeta(
      board,
      depth,
      opponentOf(currentColor),
      aiColor,
      alpha,
      beta
    );

    let flag = "EXACT";

    if (score <= originalAlpha) {
      flag = "UPPER";
    } else if (score >= originalBeta) {
      flag = "LOWER";
    }

    saveTransposition(
      key,
      depth,
      score,
      flag,
      null
    );

    return score;
  }
  // 置換表の最善手が合法手として利用できるか確認
  if (preferredMove !== null) {

    const found = legalMoves.some(move =>
      move.row === preferredMove.row &&
      move.col === preferredMove.col
    );

    if (found) {
      searchStats.ttMoveOrders++;
    }
  }

  // 着手順序を最適化
  legalMoves = orderMoves(
    board,
    legalMoves,
    currentColor,
    aiColor,
    preferredMove
  );

  let bestScore;
  let bestMove = null;

  // AIの番：最大値を探す
  if (currentColor === aiColor) {

    bestScore = -Infinity;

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

      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }

      alpha = Math.max(alpha, bestScore);

      if (alpha >= beta) {
        break;
      }
    }

  } else {

    // 相手の番：最小値を探す
    bestScore = Infinity;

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

      if (score < bestScore) {
        bestScore = score;
        bestMove = move;
      }

      beta = Math.min(beta, bestScore);

      if (alpha >= beta) {
        break;
      }
    }
  }

  // 探索結果の種類を判定
  let flag = "EXACT";

  if (bestScore <= originalAlpha) {
    flag = "UPPER";
  } else if (bestScore >= originalBeta) {
    flag = "LOWER";
  }

  // 置換表へ保存
  saveTransposition(
    key,
    depth,
    bestScore,
    flag,
    bestMove
  );

  return bestScore;
}


// ========================================
// Iterative Deepening
// 時間制限に対応した反復深化
// ========================================


function chooseAIMove(board, color, onProgress = null) {

  // 探索統計を初期化
  searchStats.nodes = 0;
  searchStats.ttProbes = 0;
  searchStats.ttHits = 0;
  searchStats.ttCutoffs = 0;
  searchStats.ttMoveOrders = 0;

  const counts = getDiscCounts(board);
  const empty = counts.empty;

  let legalMoves = getLegalMoves(board, color);

  if (legalMoves.length === 0) {
    return null;
  }

  // ========================================
  // 序盤：1手ごとの評価値で判断
  // ========================================

  if (empty >= 45) {

    legalMoves = orderMoves(
      board,
      legalMoves,
      color,
      color
    );

    const bestMove = legalMoves[0];

    const bestScore = evaluateBoard(
      applyMove(
        board,
        bestMove.row,
        bestMove.col,
        color
      ),
      color
    );

    if (typeof onProgress === "function") {
      onProgress(
  bestMove,
  1,
  bestScore,
  { ...searchStats },
  "opening",
  getEvaluationDetails(
    applyMove(
      board,
      bestMove.row,
      bestMove.col,
      color
    ),
    color
  )
);
    }

    return bestMove;
  }

  // ========================================
  // 終盤：完全読み
  // ========================================

  if (empty <= 12) {

    let bestMove = null;
    let bestScore = -Infinity;
    let alpha = -Infinity;

    legalMoves = orderMoves(
      board,
      legalMoves,
      color,
      color
    );

    for (const move of legalMoves) {

      const nextBoard = applyMove(
        board,
        move.row,
        move.col,
        color
      );

      const score = alphaBeta(
        nextBoard,
        empty - 1,
        opponentOf(color),
        color,
        alpha,
        Infinity
      );

      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }

      alpha = Math.max(alpha, bestScore);
    }

    if (typeof onProgress === "function") {
      onProgress(
  bestMove,
  empty,
  bestScore,
  { ...searchStats },
  "endgame",
  getEvaluationDetails(
    applyMove(
      board,
      bestMove.row,
      bestMove.col,
      color
    ),
    color
  )
);
    }

    return bestMove;
  }

  // ========================================
  // 中盤：10秒以内で可能な限り深く探索
  // ========================================

  legalMoves = orderMoves(
    board,
    legalMoves,
    color,
    color
  );

  let bestMove = legalMoves[0];

  const maxDepth = empty;

  for (let depth = 1; depth <= maxDepth; depth++) {

    let iterationBestMove = null;
    let iterationBestScore = -Infinity;
    let alpha = -Infinity;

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
        alpha,
        Infinity
      );

      if (score > iterationBestScore) {
        iterationBestScore = score;
        iterationBestMove = move;
      }

      alpha = Math.max(alpha, iterationBestScore);
    }

    if (iterationBestMove !== null) {

      bestMove = iterationBestMove;

      if (typeof onProgress === "function") {
        onProgress(
  bestMove,
  depth,
  iterationBestScore,
  { ...searchStats },
  "middlegame",
  getEvaluationDetails(
    applyMove(
      board,
      bestMove.row,
      bestMove.col,
      color
    ),
    color
  )
);
      }
    }

    legalMoves = [
      bestMove,
      ...legalMoves.filter(move =>
        move !== bestMove
      )
    ];
  }

  return bestMove;
}
