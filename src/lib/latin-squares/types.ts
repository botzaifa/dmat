export const SYMBOLS = ["A", "B", "C", "D", "E"] as const;

export type LatinSymbol = (typeof SYMBOLS)[number];

export const COLUMN_LABELS = ["α", "β", "γ", "δ", "ε"] as const;
export const ROW_LABELS = ["1", "2", "3", "4", "5"] as const;

export function formatCellCoordinate(row: number, col: number): string {
  const colLabel = COLUMN_LABELS[col] ?? String(col + 1);
  const rowLabel = ROW_LABELS[row] ?? String(row + 1);
  return `${colLabel}${rowLabel}`;
}

const STEP_COORDINATE_PATTERN = /[αβγδε][1-5]/g;

/**
 * Extracts all cell coordinates (e.g. "β1", "γ4") referenced in ordered
 * Latin Square Solution Path step descriptions.
 */
export function extractSolutionStepCoordinates(
  steps: readonly string[]
): Set<string> {
  const coords = new Set<string>();
  for (const step of steps) {
    const matches = step.match(STEP_COORDINATE_PATTERN);
    if (matches) {
      for (const coord of matches) {
        coords.add(coord);
      }
    }
  }
  return coords;
}

export const GRID_SIZE = 5;

export const QUESTIONS_PER_SESSION = 20;

export type Difficulty = "easy" | "medium" | "hard";

export type DeductionMethod = "singles" | "subsets" | "contradiction";

export interface PuzzleAnalysis {
  clueCount: number;
  initialTargetCandidates: number;
  wavesToTarget: number;
  cellsSolvedBeforeTarget: number;
  deductionStepsToTarget: number;
  usedSubsets: boolean;
  solvedBy: DeductionMethod;
  /** Ordered step-by-step deduction path leading to the '?' target cell */
  steps: string[];
}

export interface LatinSquarePuzzle {
  id: string;
  /** Canonical 25-char signature for deduplication (A-E for clues, '?' for target, '.' for empty) */
  signature: string;
  difficulty: Difficulty;
  /** 5x5 grid: symbol string for prefilled cells, null for empty cells and the '?' target cell */
  grid: (LatinSymbol | null)[][];
  /** Full valid 5x5 Latin Square solution */
  solution: LatinSymbol[][];
  /** Coordinates [row, col] of the '?' target cell */
  target: { row: number; col: number };
  /** The unique correct symbol for the target cell */
  answer: LatinSymbol;
  /** Metadata about clue count and logical deduction depth */
  analysis: PuzzleAnalysis;
}

export interface AnsweredQuestion {
  questionIndex: number;
  puzzle: LatinSquarePuzzle;
  selectedAnswer: LatinSymbol;
  isCorrect: boolean;
  answeredAt: number;
}

export interface PracticeSessionState {
  id: string;
  difficulty: Difficulty;
  startedAt: number;
  completedAt: number | null;
  puzzles: LatinSquarePuzzle[];
  currentIndex: number;
  answers: AnsweredQuestion[];
}

export interface CompletedSessionSummary {
  id: string;
  difficulty: Difficulty;
  completedAt: number;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  accuracy: number;
}
