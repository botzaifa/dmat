export const OPTION_LABELS = ["A", "B", "C", "D", "E"] as const;

export type OptionLabel = (typeof OPTION_LABELS)[number];

export const SEQUENCE_LENGTH = 5;
export const QUESTIONS_PER_SESSION = 20;

export type Difficulty = "easy" | "medium" | "hard";

export type FillStyle = "outline" | "solid" | "hatched" | "dotted";

export type FigureSize = "sm" | "md" | "lg";

export type DirectionalShape =
  | "arrow"
  | "triangle"
  | "chevron"
  | "semicircle"
  | "l_shape";

export type BasicShape =
  | "circle"
  | "square"
  | "triangle"
  | "diamond"
  | "pentagon"
  | "hexagon"
  | "cross";

export type InnerMark = "none" | "dot" | "ring" | "cross";

export interface OrbitToken {
  id: string;
  /** Slot index: 0..7 for 8-point perimeter track, or 0..8 for 3x3 grid */
  slot: number;
  shape: BasicShape;
  fill: FillStyle;
  size: FigureSize;
  /** Optional accent flag to distinguish multiple tokens cleanly */
  accent?: boolean;
}

export interface OrbitFigureSpec {
  schema: "orbit";
  /** "perimeter" uses the 8 outer ring cells of a 3x3 grid; "grid9" uses all 9 cells */
  track: "perimeter" | "grid9";
  tokens: OrbitToken[];
}

export interface TransformFigureSpec {
  schema: "transform";
  shape: DirectionalShape;
  /** Degrees clockwise from up (0, 45, 90, 135, 180, 225, 270, 315) */
  rotation: number;
  fill: FillStyle;
  size: FigureSize;
  innerMark: InnerMark;
  /** Optional small satellite dot at 8-point compass slot (0=N, 1=NE, ... 7=NW), or null */
  satelliteSlot: number | null;
}

export interface CollectionFigureSpec {
  schema: "collection";
  count: number; // 1..6
  shape: BasicShape;
  fill: FillStyle;
  size: FigureSize;
  /** Optional secondary fill for alternating items inside the cluster (e.g. "solid" vs "outline") */
  alternateSecondFill?: FillStyle | null;
}

export interface GridCellsFigureSpec {
  schema: "grid_cells";
  /** Length-9 array representing a 3x3 grid: null = empty, or FillStyle = filled cell */
  cells: (FillStyle | null)[];
  /** Optional outer marker dot on 8-point compass (0..7) or null */
  cornerMarker: number | null;
}

export type FigureSpec =
  | OrbitFigureSpec
  | TransformFigureSpec
  | CollectionFigureSpec
  | GridCellsFigureSpec;

export type ReasoningCategory =
  | "rotation"
  | "movement"
  | "addition_removal"
  | "shape_size_quantity"
  | "alternating"
  | "shading_attributes"
  | "combined";

export interface FigureSequenceQuestion {
  id: string;
  signature: string;
  difficulty: Difficulty;
  category: ReasoningCategory;
  ruleFamily: string;
  /** 5-element sequence; `sequence[missingIndex]` equals the correct answer */
  sequence: FigureSpec[];
  /** Index (2, 3, or 4) of the missing figure displayed as '?' */
  missingIndex: number;
  /** 5 distinct visual options corresponding to A..E */
  options: FigureSpec[];
  /** Correct option label ('A'..'E') */
  answer: OptionLabel;
  /** Concise explanation of the underlying rule */
  explanation: string;
}

export interface AnsweredFigureQuestion {
  questionIndex: number;
  question: FigureSequenceQuestion;
  selectedAnswer: OptionLabel;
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
