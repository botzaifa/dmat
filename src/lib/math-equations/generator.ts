import { formatEquation, formatExpr, serializeSystem } from "./expr";
import { MATH_RULE_TEMPLATES, type MathRuleTemplate } from "./rules";
import {
  OPTION_LABELS,
  QUESTIONS_PER_SESSION,
  type Difficulty,
  type MathEquationQuestion,
} from "./types";
import { verifyQuestionIndependently } from "./verifier";

function shuffleInPlace<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function buildDistinctOptions(
  correctValue: number,
  candidateDistractors: readonly number[],
  positiveIntegersOnly: boolean
): number[] {
  const seen = new Set<number>([correctValue]);
  const distractors: number[] = [];

  for (const val of candidateDistractors) {
    if (distractors.length >= 4) break;
    if (
      Number.isInteger(val) &&
      (!positiveIntegersOnly || (val >= 1 && val <= 20)) &&
      !seen.has(val)
    ) {
      seen.add(val);
      distractors.push(val);
    }
  }

  // Nearby fallback offsets inside [1..20] when positiveIntegersOnly is true
  const offsets = [1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7, 8, -8];
  for (const d of offsets) {
    if (distractors.length >= 4) break;
    const candidate = correctValue + d;
    if (
      (!positiveIntegersOnly || (candidate >= 1 && candidate <= 20)) &&
      !seen.has(candidate)
    ) {
      seen.add(candidate);
      distractors.push(candidate);
    }
  }

  return shuffleInPlace([correctValue, ...distractors]);
}

function buildVerifiedQuestion(
  template: MathRuleTemplate,
  difficulty: Difficulty,
  indexLabel: string
): MathEquationQuestion | null {
  const built = template.build(difficulty);

  const verification = verifyQuestionIndependently({
    variables: built.variables,
    equations: built.equations,
    targetExpr: built.targetExpr,
    expectedValue: built.correctValue,
    expectedAssignment: built.assignment,
    positiveIntegersOnly: built.positiveIntegersOnly,
  });

  if (!verification.valid) {
    return null;
  }

  const options = buildDistinctOptions(
    built.correctValue,
    built.distractors,
    built.positiveIntegersOnly
  );
  if (options.length !== 5 || new Set(options).size !== 5) {
    return null;
  }

  const answerIndex = options.indexOf(built.correctValue);
  if (answerIndex === -1) return null;

  const signature = `${built.ruleFamily}:${serializeSystem(
    built.equations,
    built.targetExpr
  )}`;

  return {
    id: `${indexLabel}-${Math.random().toString(36).slice(2, 8)}`,
    signature,
    difficulty,
    category: built.category,
    ruleFamily: built.ruleFamily,
    variables: built.variables,
    equations: built.equations,
    targetExpr: built.targetExpr,
    formattedEquations: built.equations.map(formatEquation),
    formattedTarget: formatExpr(built.targetExpr),
    domainNote: built.domainNote,
    positiveIntegersOnly: built.positiveIntegersOnly,
    options,
    answer: OPTION_LABELS[answerIndex],
    correctValue: built.correctValue,
    steps: built.steps,
  };
}

export function generateMathEquationQuestion(
  difficulty: Difficulty,
  options?: {
    preferredTemplate?: MathRuleTemplate;
    excludeSignatures?: ReadonlySet<string>;
    indexLabel?: string;
    maxAttempts?: number;
  }
): MathEquationQuestion {
  const eligible = MATH_RULE_TEMPLATES.filter((t) =>
    t.difficulties.includes(difficulty)
  );
  const preferred = options?.preferredTemplate;
  const exclude = options?.excludeSignatures;
  const indexLabel = options?.indexLabel ?? `me-${difficulty}`;
  const maxAttempts = options?.maxAttempts ?? 60;

  let fallback: MathEquationQuestion | null = null;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const template =
      preferred && attempt < 25
        ? preferred
        : eligible[Math.floor(Math.random() * eligible.length)];

    const question = buildVerifiedQuestion(template, difficulty, indexLabel);
    if (!question) continue;

    if (!fallback) fallback = question;
    if (!exclude || !exclude.has(question.signature)) {
      return question;
    }
  }

  if (fallback) return fallback;

  for (const template of eligible) {
    const q = buildVerifiedQuestion(template, difficulty, indexLabel);
    if (q) return q;
  }

  throw new Error(
    `Unable to generate verified math equation for difficulty: ${difficulty}`
  );
}

/**
 * Generates a balanced 20-question Mathematical Equations session,
 * rotating through all eligible rule families for variety and excluding
 * previously seen signatures.
 */
export function generateMathSessionQuestions(
  difficulty: Difficulty,
  seenSignatures: ReadonlySet<string> = new Set(),
  count: number = QUESTIONS_PER_SESSION
): MathEquationQuestion[] {
  const eligible = MATH_RULE_TEMPLATES.filter((t) =>
    t.difficulties.includes(difficulty)
  );
  const sessionSeen = new Set<string>(seenSignatures);
  const questions: MathEquationQuestion[] = [];

  const templateQueue: MathRuleTemplate[] = [];
  while (templateQueue.length < count) {
    templateQueue.push(...shuffleInPlace([...eligible]));
  }

  for (let i = 0; i < count; i++) {
    const question = generateMathEquationQuestion(difficulty, {
      preferredTemplate: templateQueue[i],
      excludeSignatures: sessionSeen,
      indexLabel: `q${i + 1}`,
    });
    sessionSeen.add(question.signature);
    questions.push(question);
  }

  return questions;
}
