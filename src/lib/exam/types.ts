import type {
  FigureSequenceQuestion,
  OptionLabel as FigureOptionLabel,
} from "../figure-sequences/types";
import type {
  Difficulty,
  LatinSquarePuzzle,
  LatinSymbol,
} from "../latin-squares/types";
import type {
  MathEquationQuestion,
  OptionLabel as MathOptionLabel,
} from "../math-equations/types";

export type ExamModuleId =
  | "figure-sequences"
  | "mathematical-equations"
  | "latin-squares";

export type ExamMode = "timed_module" | "core_mock";

export type ExamDifficultyChoice = Difficulty | "mixed";

export type ExamQuestionItem =
  | {
      kind: "figure-sequences";
      id: string;
      sectionId: "figure-sequences";
      sectionTitle: string;
      globalIndex: number;
      sectionIndex: number;
      correctAnswer: FigureOptionLabel;
      payload: FigureSequenceQuestion;
    }
  | {
      kind: "mathematical-equations";
      id: string;
      sectionId: "mathematical-equations";
      sectionTitle: string;
      globalIndex: number;
      sectionIndex: number;
      correctAnswer: MathOptionLabel;
      payload: MathEquationQuestion;
    }
  | {
      kind: "latin-squares";
      id: string;
      sectionId: "latin-squares";
      sectionTitle: string;
      globalIndex: number;
      sectionIndex: number;
      correctAnswer: LatinSymbol;
      payload: LatinSquarePuzzle;
    };

export interface ExamSectionMeta {
  id: ExamModuleId;
  title: string;
  startIndex: number;
  count: number;
}

/**
 * Extensible blueprint supporting single-module timed practice, the 90-minute
 * Core Module mock examination, and future Subject Module (General Academic)
 * blocks with an optional break between modules.
 */
export interface ExamModuleBlockBlueprint {
  id: "core" | "subject";
  title: string;
  durationMinutes: number;
  sections: {
    moduleId: ExamModuleId;
    title: string;
    questionCount: number;
  }[];
  breakAfterMinutes?: number;
}

export interface ActiveExamSession {
  id: string;
  mode: ExamMode;
  title: string;
  difficulty: ExamDifficultyChoice;
  moduleId?: ExamModuleId;
  startedAt: number;
  durationMs: number;
  deadlineAt: number;
  sections: ExamSectionMeta[];
  questions: ExamQuestionItem[];
  currentIndex: number;
  /** Map from question ID to selected option ('A'-'E') */
  answers: Record<string, string>;
  /** List of question IDs marked for review */
  markedIds: string[];
}

export interface SectionPerformance {
  sectionId: ExamModuleId;
  sectionTitle: string;
  totalQuestions: number;
  attemptedCount: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  accuracy: number;
}

export interface GradedExamQuestion {
  question: ExamQuestionItem;
  selectedAnswer: string | null;
  isAttempted: boolean;
  isCorrect: boolean;
  isMarked: boolean;
}

export interface CompletedExamResult {
  id: string;
  mode: ExamMode;
  title: string;
  difficulty: ExamDifficultyChoice;
  moduleId?: ExamModuleId;
  startedAt: number;
  submittedAt: number;
  durationMs: number;
  timeTakenMs: number;
  autoSubmitted: boolean;
  totalQuestions: number;
  attemptedCount: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  accuracy: number;
  sectionPerformance: SectionPerformance[];
  gradedQuestions: GradedExamQuestion[];
}

export interface ExamHistorySummary {
  id: string;
  mode: ExamMode;
  title: string;
  difficulty: ExamDifficultyChoice;
  moduleId?: ExamModuleId;
  submittedAt: number;
  durationMs: number;
  timeTakenMs: number;
  autoSubmitted: boolean;
  totalQuestions: number;
  attemptedCount: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  accuracy: number;
  sectionPerformance: SectionPerformance[];
}
