import { isThreeOptionSetDistinct, RULE_TEMPLATES, type RuleTemplate } from "./rules";
import { serializeMatrix } from "./serialize";
import {
  GIVEN_SEQUENCE_LENGTH,
  MATRIX_OPTION_LABELS,
  QUESTIONS_PER_SESSION,
  TOTAL_SEQUENCE_FRAMES,
  type Difficulty,
  type FigurePairCode,
  type FigureSequenceQuestion,
  type MatrixSpec,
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

function buildQuestionSignature(
  ruleFamily: string,
  givenSequence: readonly MatrixSpec[],
  targets: readonly [MatrixSpec, MatrixSpec]
): string {
  const seqKey = givenSequence.map((f) => serializeMatrix(f)).join(";");
  const tgtKey = `${serializeMatrix(targets[0])};${serializeMatrix(targets[1])}`;
  return `${ruleFamily}:${seqKey}=>${tgtKey}`;
}

function buildQuestionFromTemplate(
  template: RuleTemplate,
  difficulty: Difficulty,
  indexLabel: string
): FigureSequenceQuestion | null {
  const generated = template.build(difficulty);
  if (!generated || generated.frames.length !== TOTAL_SEQUENCE_FRAMES) {
    return null;
  }

  const givenSequence = generated.frames.slice(0, GIVEN_SEQUENCE_LENGTH);
  const target1 = generated.frames[4];
  const target2 = generated.frames[5];
  const targets: [MatrixSpec, MatrixSpec] = [target1, target2];

  const image1Pool = shuffleInPlace([
    target1,
    generated.image1Distractors[0],
    generated.image1Distractors[1],
  ]);
  const image2Pool = shuffleInPlace([
    target2,
    generated.image2Distractors[0],
    generated.image2Distractors[1],
  ]);

  if (
    !isThreeOptionSetDistinct(target1, image1Pool) ||
    !isThreeOptionSetDistinct(target2, image2Pool)
  ) {
    return null;
  }

  const t1Key = serializeMatrix(target1);
  const t2Key = serializeMatrix(target2);
  const ans1Idx = image1Pool.findIndex((o) => serializeMatrix(o) === t1Key);
  const ans2Idx = image2Pool.findIndex((o) => serializeMatrix(o) === t2Key);
  if (ans1Idx === -1 || ans2Idx === -1) return null;

  const answer: FigurePairCode = `${MATRIX_OPTION_LABELS[ans1Idx]}-${MATRIX_OPTION_LABELS[ans2Idx]}`;
  const signature = buildQuestionSignature(
    generated.ruleFamily,
    givenSequence,
    targets
  );

  return {
    id: `${indexLabel}-${Math.random().toString(36).slice(2, 8)}`,
    signature,
    difficulty,
    category: generated.category,
    ruleFamily: generated.ruleFamily,
    sequence: givenSequence,
    targets,
    image1Options: [image1Pool[0], image1Pool[1], image1Pool[2]],
    image2Options: [image2Pool[0], image2Pool[1], image2Pool[2]],
    answer,
    explanation: generated.explanation,
  };
}

export function generateFigureSequenceQuestion(
  difficulty: Difficulty,
  options?: {
    preferredTemplate?: RuleTemplate;
    excludeSignatures?: ReadonlySet<string>;
    indexLabel?: string;
    maxAttempts?: number;
  }
): FigureSequenceQuestion {
  const eligible = RULE_TEMPLATES.filter((t) =>
    t.difficulties.includes(difficulty)
  );
  const preferred = options?.preferredTemplate;
  const exclude = options?.excludeSignatures;
  const indexLabel = options?.indexLabel ?? `fs-${difficulty}`;
  const maxAttempts = options?.maxAttempts ?? 120;

  let fallback: FigureSequenceQuestion | null = null;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const template =
      preferred && attempt < 40
        ? preferred
        : eligible[Math.floor(Math.random() * eligible.length)];

    const question = buildQuestionFromTemplate(template, difficulty, indexLabel);
    if (!question) continue;

    if (!fallback) fallback = question;
    if (!exclude || !exclude.has(question.signature)) {
      return question;
    }
  }

  if (fallback) return fallback;

  for (const template of eligible) {
    for (let retry = 0; retry < 40; retry++) {
      const q = buildQuestionFromTemplate(template, difficulty, indexLabel);
      if (q) return q;
    }
  }

  throw new Error(
    `Unable to generate valid Figure Sequence question for difficulty: ${difficulty}`
  );
}

/**
 * Generates a balanced 20-question Figure Sequences practice session,
 * distributing across all eligible reasoning rule families for the difficulty
 * and avoiding any previously seen question signatures.
 */
export function generateFigureSessionQuestions(
  difficulty: Difficulty,
  seenSignatures: ReadonlySet<string> = new Set(),
  count: number = QUESTIONS_PER_SESSION
): FigureSequenceQuestion[] {
  const eligible = RULE_TEMPLATES.filter((t) =>
    t.difficulties.includes(difficulty)
  );
  const sessionSeen = new Set<string>(seenSignatures);
  const questions: FigureSequenceQuestion[] = [];

  const templateQueue: RuleTemplate[] = [];
  while (templateQueue.length < count) {
    templateQueue.push(...shuffleInPlace([...eligible]));
  }

  for (let i = 0; i < count; i++) {
    const question = generateFigureSequenceQuestion(difficulty, {
      preferredTemplate: templateQueue[i],
      excludeSignatures: sessionSeen,
      indexLabel: `q${i + 1}`,
    });
    sessionSeen.add(question.signature);
    questions.push(question);
  }

  return questions;
}
