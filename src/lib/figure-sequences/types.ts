export const MATRIX_OPTION_LABELS = ["1", "2", "3"] as const;

export type MatrixChoiceLabel = (typeof MATRIX_OPTION_LABELS)[number];

/**
 * Answer identifier for paired 4x4 Figure Sequences targets:
 * `"<Image1Choice>-<Image2Choice>"` where each choice is `"1" | "2" | "3"`.
 * Partial selections during active answering use `"-2"` or `"1-"`.
 */
export type FigurePairCode = `${MatrixChoiceLabel}-${MatrixChoiceLabel}`;

export type OptionLabel = FigurePairCode;

export const MATRIX_SIZE = 4;
export const GIVEN_SEQUENCE_LENGTH = 4;
export const TOTAL_SEQUENCE_FRAMES = 6;
export const QUESTIONS_PER_SESSION = 20;

export type Difficulty = "easy" | "medium" | "hard";

export type ReasoningCategory =
  | "movement_bounce"
  | "movement_perimeter"
  | "acceleration"
  | "rotation"
  | "color_cycle"
  | "combined";

export type MatrixColor =
  | "black"
  | "pink"
  | "yellow"
  | "green"
  | "orange"
  | "blue"
  | "white";

export type DirectionalMatrixShape =
  | "triangle"
  | "arrow"
  | "semicircle"
  | "l_shape"
  | "pacman";

export type SymmetricMatrixShape = "circle" | "square" | "diamond" | "cross";

export type MatrixShape = DirectionalMatrixShape | SymmetricMatrixShape;

export interface MatrixFigure {
  shape: MatrixShape;
  color: MatrixColor;
  /** Row index in 4x4 matrix (0..3 top-to-bottom) */
  row: number;
  /** Column index in 4x4 matrix (0..3 left-to-right) */
  col: number;
  /** Orientation in 90-degree increments (0, 90, 180, 270) */
  angle: 0 | 90 | 180 | 270;
}

export interface MatrixSpec {
  figures: MatrixFigure[];
}

export type FigureSpec = MatrixSpec;

export interface FigureSequenceQuestion {
  id: string;
  signature: string;
  difficulty: Difficulty;
  category: ReasoningCategory;
  ruleFamily: string;
  /** First 4 given 4x4 matrices */
  sequence: MatrixSpec[];
  /** Exact target matrices for Matrix 5 (Image 1) and Matrix 6 (Image 2) */
  targets: [MatrixSpec, MatrixSpec];
  /** 3 candidate matrices displayed vertically under the first '?' (Image 1) */
  image1Options: [MatrixSpec, MatrixSpec, MatrixSpec];
  /** 3 candidate matrices displayed vertically under the second '?' (Image 2) */
  image2Options: [MatrixSpec, MatrixSpec, MatrixSpec];
  /** Canonical answer code e.g. "2-1" (Matrix 2 for Image 1, Matrix 1 for Image 2) */
  answer: FigurePairCode;
  explanation: string;
}

export interface AnsweredFigureQuestion {
  questionIndex: number;
  question: FigureSequenceQuestion;
  selectedAnswer: FigurePairCode;
  isCorrect: boolean;
  answeredAt: number;
}

export interface FigureSessionState {
  id: string;
  difficulty: Difficulty;
  startedAt: number;
  completedAt: number | null;
  questions: FigureSequenceQuestion[];
  currentIndex: number;
  answers: AnsweredFigureQuestion[];
}

export interface CompletedFigureSessionSummary {
  id: string;
  difficulty: Difficulty;
  completedAt: number;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  accuracy: number;
}

export function parseFigurePairAnswer(val: string | null | undefined): {
  image1: MatrixChoiceLabel | null;
  image2: MatrixChoiceLabel | null;
} {
  if (!val || typeof val !== "string") {
    return { image1: null, image2: null };
  }
  const [p1, p2] = val.split("-");
  const image1 =
    p1 === "1" || p1 === "2" || p1 === "3" ? (p1 as MatrixChoiceLabel) : null;
  const image2 =
    p2 === "1" || p2 === "2" || p2 === "3" ? (p2 as MatrixChoiceLabel) : null;
  return { image1, image2 };
}

export function formatPartialFigurePair(
  image1: MatrixChoiceLabel | null,
  image2: MatrixChoiceLabel | null
): string | null {
  if (!image1 && !image2) return null;
  return `${image1 ?? ""}-${image2 ?? ""}`;
}

export function isCompleteFigurePair(
  val: string | null | undefined
): val is FigurePairCode {
  const parsed = parseFigurePairAnswer(val);
  return parsed.image1 !== null && parsed.image2 !== null;
}

export function formatFigurePairDisplay(val: string | null | undefined): string {
  const { image1, image2 } = parseFigurePairAnswer(val);
  const s1 = image1 ? `Img 1: Matrix ${image1}` : "Img 1: —";
  const s2 = image2 ? `Img 2: Matrix ${image2}` : "Img 2: —";
  return `${s1} · ${s2}`;
}
