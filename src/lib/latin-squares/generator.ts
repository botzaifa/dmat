import {
  analyzePuzzleDeduction,
  getTargetRowColClueCounts,
  isTargetUniquelyDetermined,
  isValidCompleteLatinSquare,
  TOTAL_CELLS,
} from "./solver";
import {
  GRID_SIZE,
  QUESTIONS_PER_SESSION,
  SYMBOLS,
  type Difficulty,
  type LatinSquarePuzzle,
  type LatinSymbol,
  type PuzzleAnalysis,
} from "./types";

function shuffleInPlace<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * Generates a uniformly varied, mathematically valid complete 5x5 Latin Square
 * represented as a 25-element array with values 0..4.
 */
export function generateCompleteLatinSquare(): number[] {
  const grid = new Int8Array(TOTAL_CELLS).fill(-1);
  const rowMask = new Uint8Array(GRID_SIZE);
  const colMask = new Uint8Array(GRID_SIZE);

  // Fill row 0 with a random permutation of 0..4 to anchor diversity
  const firstRow = shuffleInPlace([0, 1, 2, 3, 4]);
  for (let c = 0; c < GRID_SIZE; c++) {
    const val = firstRow[c];
    grid[c] = val;
    rowMask[0] |= 1 << val;
    colMask[c] |= 1 << val;
  }

  function fill(idx: number): boolean {
    if (idx === TOTAL_CELLS) return true;
    const r = (idx / GRID_SIZE) | 0;
    const c = idx % GRID_SIZE;
    const used = rowMask[r] | colMask[c];

    const candidates: number[] = [];
    for (let sym = 0; sym < GRID_SIZE; sym++) {
      if ((used & (1 << sym)) === 0) {
        candidates.push(sym);
      }
    }
    shuffleInPlace(candidates);

    for (const sym of candidates) {
      const bit = 1 << sym;
      grid[idx] = sym;
      rowMask[r] |= bit;
      colMask[c] |= bit;
      if (fill(idx + 1)) return true;
      grid[idx] = -1;
      rowMask[r] &= ~bit;
      colMask[c] &= ~bit;
    }

    return false;
  }

  fill(GRID_SIZE);

  // Permute rows, columns, and symbols for full isotopy coverage
  const rowPerm = shuffleInPlace([0, 1, 2, 3, 4]);
  const colPerm = shuffleInPlace([0, 1, 2, 3, 4]);
  const symPerm = shuffleInPlace([0, 1, 2, 3, 4]);

  const result = new Array<number>(TOTAL_CELLS);
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      result[r * GRID_SIZE + c] = symPerm[grid[rowPerm[r] * GRID_SIZE + colPerm[c]]];
    }
  }
  return result;
}

export function buildPuzzleSignature(
  clues: readonly number[],
  targetIdx: number
): string {
  let sig = "";
  for (let i = 0; i < TOTAL_CELLS; i++) {
    if (i === targetIdx) {
      sig += "?";
    } else if (clues[i] === -1) {
      sig += ".";
    } else {
      sig += SYMBOLS[clues[i]];
    }
  }
  return sig;
}

export function matchesDifficulty(
  clues: readonly number[],
  targetIdx: number,
  analysis: PuzzleAnalysis,
  difficulty: Difficulty
): boolean {
  const { rowClues, colClues } = getTargetRowColClueCounts(clues, targetIdx);

  if (difficulty === "easy") {
    // 10-13 clues, approachable 1-2 wave singles deduction,
    // without trivially having 4 clues already sitting in the target's row or column.
    return (
      analysis.clueCount >= 10 &&
      analysis.clueCount <= 13 &&
      analysis.solvedBy === "singles" &&
      analysis.wavesToTarget <= 2 &&
      analysis.cellsSolvedBeforeTarget <= 2 &&
      rowClues < 4 &&
      colClues < 4
    );
  }

  if (difficulty === "medium") {
    // 7-10 clues, target cannot be solved immediately on step 1; requires 2-4 waves
    // of logical deduction across multiple rows/columns.
    return (
      analysis.clueCount >= 7 &&
      analysis.clueCount <= 10 &&
      analysis.initialTargetCandidates >= 2 &&
      analysis.solvedBy !== "contradiction" &&
      analysis.wavesToTarget >= 2 &&
      analysis.wavesToTarget <= 4 &&
      analysis.cellsSolvedBeforeTarget >= 2
    );
  }

  // Hard: sparse 5-8 clues, >=3 initial candidates at '?',
  // requiring deep multi-step chains, subset eliminations, or forcing/contradiction.
  return (
    analysis.clueCount >= 5 &&
    analysis.clueCount <= 8 &&
    analysis.initialTargetCandidates >= 3 &&
    (analysis.solvedBy === "contradiction" ||
      (analysis.solvedBy === "subsets" && analysis.wavesToTarget >= 2) ||
      (analysis.wavesToTarget >= 3 && analysis.cellsSolvedBeforeTarget >= 4))
  );
}

function toPuzzleObject(
  clues: readonly number[],
  solution: readonly number[],
  targetIdx: number,
  difficulty: Difficulty,
  analysis: PuzzleAnalysis
): LatinSquarePuzzle {
  const grid: (LatinSymbol | null)[][] = [];
  const solGrid: LatinSymbol[][] = [];

  for (let r = 0; r < GRID_SIZE; r++) {
    const row: (LatinSymbol | null)[] = [];
    const solRow: LatinSymbol[] = [];
    for (let c = 0; c < GRID_SIZE; c++) {
      const idx = r * GRID_SIZE + c;
      const clueVal = clues[idx];
      row.push(clueVal === -1 ? null : SYMBOLS[clueVal]);
      solRow.push(SYMBOLS[solution[idx]]);
    }
    grid.push(row);
    solGrid.push(solRow);
  }

  const target = {
    row: (targetIdx / GRID_SIZE) | 0,
    col: targetIdx % GRID_SIZE,
  };
  const answer = SYMBOLS[solution[targetIdx]];
  const signature = buildPuzzleSignature(clues, targetIdx);

  return {
    id: `${difficulty}-${signature}`,
    signature,
    difficulty,
    grid,
    solution: solGrid,
    target,
    answer,
    analysis,
  };
}

export interface GeneratePuzzleOptions {
  difficulty: Difficulty;
  excludeSignatures?: ReadonlySet<string>;
  preferredTargetIdx?: number;
  maxAttempts?: number;
}

/**
 * Generates a single mathematically valid, uniquely solvable 5x5 Latin Square puzzle
 * matching the requested difficulty and avoiding any excluded signatures.
 */
export function generateLatinSquarePuzzle(
  options: GeneratePuzzleOptions
): LatinSquarePuzzle {
  const {
    difficulty,
    excludeSignatures,
    preferredTargetIdx,
    maxAttempts = 250,
  } = options;

  let fallbackCandidate: {
    clues: number[];
    solution: number[];
    targetIdx: number;
    analysis: PuzzleAnalysis;
  } | null = null;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const solution = generateCompleteLatinSquare();
    const targetIdx =
      preferredTargetIdx !== undefined && attempt < 15
        ? preferredTargetIdx
        : Math.floor(Math.random() * TOTAL_CELLS);

    const clues = [...solution];
    clues[targetIdx] = -1;

    const removalOrder: number[] = [];
    for (let i = 0; i < TOTAL_CELLS; i++) {
      if (i !== targetIdx) removalOrder.push(i);
    }
    shuffleInPlace(removalOrder);

    const expectedAnswer = solution[targetIdx];
    let clueCount = TOTAL_CELLS - 1;
    const minClues =
      difficulty === "easy" ? 10 : difficulty === "medium" ? 7 : 5;

    // Collect valid snapshots along the carving path that satisfy the difficulty
    const snapshots: { clues: number[]; analysis: PuzzleAnalysis }[] = [];

    for (const cellIdx of removalOrder) {
      if (clueCount <= minClues) break;

      const saved = clues[cellIdx];
      clues[cellIdx] = -1;

      if (isTargetUniquelyDetermined(clues, targetIdx, expectedAnswer)) {
        clueCount--;
        const maxRange =
          difficulty === "easy" ? 13 : difficulty === "medium" ? 10 : 8;

        if (clueCount <= maxRange) {
          const analysis = analyzePuzzleDeduction(clues, targetIdx);
          if (matchesDifficulty(clues, targetIdx, analysis, difficulty)) {
            const sig = buildPuzzleSignature(clues, targetIdx);
            if (!excludeSignatures || !excludeSignatures.has(sig)) {
              snapshots.push({ clues: [...clues], analysis });
              // For easy/medium, randomize clue count slightly by not always stopping at the top
              if (difficulty === "easy" && clueCount <= 11) break;
              if (difficulty === "medium" && clueCount <= 8) break;
            }
          }
        }
      } else {
        clues[cellIdx] = saved;
      }
    }

    if (snapshots.length > 0) {
      const chosen = snapshots[Math.floor(Math.random() * snapshots.length)];
      return toPuzzleObject(
        chosen.clues,
        solution,
        targetIdx,
        difficulty,
        chosen.analysis
      );
    }

    // Track a guaranteed-unique fallback in case maxAttempts is reached on strict filters
    if (!fallbackCandidate) {
      const sig = buildPuzzleSignature(clues, targetIdx);
      if (!excludeSignatures || !excludeSignatures.has(sig)) {
        const analysis = analyzePuzzleDeduction(clues, targetIdx);
        if (isTargetUniquelyDetermined(clues, targetIdx, expectedAnswer)) {
          fallbackCandidate = { clues, solution, targetIdx, analysis };
        }
      }
    }
  }

  if (fallbackCandidate) {
    return toPuzzleObject(
      fallbackCandidate.clues,
      fallbackCandidate.solution,
      fallbackCandidate.targetIdx,
      difficulty,
      fallbackCandidate.analysis
    );
  }

  // Last-resort guaranteed generation without exclusion constraint
  const solution = generateCompleteLatinSquare();
  const targetIdx = Math.floor(Math.random() * TOTAL_CELLS);
  const clues = [...solution];
  clues[targetIdx] = -1;
  const order = shuffleInPlace(
    Array.from({ length: TOTAL_CELLS }, (_, i) => i).filter((i) => i !== targetIdx)
  );
  let count = TOTAL_CELLS - 1;
  const targetMin = difficulty === "easy" ? 11 : difficulty === "medium" ? 8 : 6;
  for (const idx of order) {
    if (count <= targetMin) break;
    const saved = clues[idx];
    clues[idx] = -1;
    if (isTargetUniquelyDetermined(clues, targetIdx, solution[targetIdx])) {
      count--;
    } else {
      clues[idx] = saved;
    }
  }
  const analysis = analyzePuzzleDeduction(clues, targetIdx);
  return toPuzzleObject(clues, solution, targetIdx, difficulty, analysis);
}

/**
 * Generates a full 20-question practice session with unique puzzles,
 * varied '?' target cell positions, and no repeats from seen signatures.
 */
export function generatePracticeSessionPuzzles(
  difficulty: Difficulty,
  seenSignatures: ReadonlySet<string> = new Set(),
  count: number = QUESTIONS_PER_SESSION
): LatinSquarePuzzle[] {
  const sessionSeen = new Set<string>(seenSignatures);
  const puzzles: LatinSquarePuzzle[] = [];

  // Distribute target positions across all 25 grid cells so '?' doesn't cluster
  const cellPool = shuffleInPlace(
    Array.from({ length: TOTAL_CELLS }, (_, i) => i)
  );

  for (let i = 0; i < count; i++) {
    const preferredTargetIdx = cellPool[i % cellPool.length];
    const puzzle = generateLatinSquarePuzzle({
      difficulty,
      excludeSignatures: sessionSeen,
      preferredTargetIdx,
    });

    // Double-check mathematical validity before emitting
    const flatSolution = puzzle.solution
      .flat()
      .map((s) => SYMBOLS.indexOf(s));
    const flatClues = puzzle.grid
      .flat()
      .map((s) => (s === null ? -1 : SYMBOLS.indexOf(s)));
    const targetIdx = puzzle.target.row * GRID_SIZE + puzzle.target.col;
    const expected = SYMBOLS.indexOf(puzzle.answer);

    if (
      !isValidCompleteLatinSquare(flatSolution) ||
      !isTargetUniquelyDetermined(flatClues, targetIdx, expected)
    ) {
      i--;
      continue;
    }

    sessionSeen.add(puzzle.signature);
    puzzles.push({
      ...puzzle,
      id: `q${i + 1}-${puzzle.signature}`,
    });
  }

  return puzzles;
}
