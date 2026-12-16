export const OPTION_LABELS = ["A", "B", "C", "D", "E"] as const;

export type OptionLabel = (typeof OPTION_LABELS)[number];

export const QUESTIONS_PER_SESSION = 20;

export type Difficulty = "easy" | "medium" | "hard";

export type ReasoningCategory =
  | "substitution"
  | "elimination"
  | "arithmetic_relationships"
  | "multi_operation"
  | "system_of_equations"
  | "variable_relationships"
  | "multi_step_deduction";

export type MathExpr =
  | { kind: "const"; value: number }
  | { kind: "var"; name: string }
  | { kind: "neg"; expr: MathExpr }
  | { kind: "add"; left: MathExpr; right: MathExpr }
  | { kind: "sub"; left: MathExpr; right: MathExpr }
  | { kind: "mul"; left: MathExpr; right: MathExpr }
  | { kind: "div"; left: MathExpr; right: MathExpr }
  | { kind: "pow2"; expr: MathExpr };

export interface MathEquation {
  lhs: MathExpr;
  rhs: MathExpr;
}

export interface MathEquationQuestion {
  id: string;
  signature: string;
  difficulty: Difficulty;
  category: ReasoningCategory;
  ruleFamily: string;
  variables: string[];
  equations: MathEquation[];
  targetExpr: MathExpr;
  /** Formatted equations ready for crisp UI rendering */
  formattedEquations: string[];
  /** Formatted target expression (e.g. "2x − y") */
  formattedTarget: string;
  /** Optional domain constraint shown when nonlinear equations require positive integers */
  domainNote: string | null;
  positiveIntegersOnly: boolean;
  /** Five strictly distinct numeric answer options (A–E) */
  options: number[];
  answer: OptionLabel;
  correctValue: number;
  /** Step-by-step derivation explanation */
  steps: string[];
}

export interface AnsweredMathQuestion {
  questionIndex: number;
  question: MathEquationQuestion;
  selectedAnswer: OptionLabel;
  isCorrect: boolean;
  answeredAt: number;
}

export interface MathSessionState {
  id: string;
  difficulty: Difficulty;
  startedAt: number;
  completedAt: number | null;
  questions: MathEquationQuestion[];
  currentIndex: number;
  answers: AnsweredMathQuestion[];
}

export interface CompletedMathSessionSummary {
  id: string;
  difficulty: Difficulty;
  completedAt: number;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  accuracy: number;
}
