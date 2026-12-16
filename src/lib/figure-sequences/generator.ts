import { isOptionSetDistinct, RULE_TEMPLATES, type RuleTemplate } from "./rules";
import { normalizeAngle, normalizeSlot, serializeFigure } from "./serialize";
import {
  OPTION_LABELS,
  QUESTIONS_PER_SESSION,
  type Difficulty,
  type FigureSequenceQuestion,
  type FigureSpec,
  type FillStyle,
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
  sequence: readonly FigureSpec[],
  missingIndex: number
): string {
  const seqKey = sequence.map((f) => serializeFigure(f)).join(";");
  return `${ruleFamily}@${missingIndex}:${seqKey}`;
}

function synthesizeFallbackDistractors(correct: FigureSpec): FigureSpec[] {
  const extras: FigureSpec[] = [];
  const fills: FillStyle[] = ["outline", "hatched", "dotted", "solid"];

  switch (correct.schema) {
    case "transform": {
      for (const deg of [45, 90, 135, 180, 225, 270, 315]) {
        extras.push({
          ...correct,
          rotation: normalizeAngle(correct.rotation + deg),
        });
      }
      for (const f of fills) {
        extras.push({ ...correct, fill: f });
      }
      break;
    }
    case "orbit": {
      const mod = correct.track === "perimeter" ? 8 : 9;
      for (let d = 1; d < mod; d++) {
        extras.push({
          ...correct,
          tokens: correct.tokens.map((t, idx) =>
            idx === 0 ? { ...t, slot: normalizeSlot(t.slot + d, mod) } : t
          ),
        });
      }
      break;
    }
    case "collection": {
      for (let c = 1; c <= 6; c++) {
        extras.push({ ...correct, count: c });
      }
      for (const f of fills) {
        extras.push({ ...correct, fill: f });
      }
      break;
    }
    case "grid_cells": {
      for (const f of fills) {
        extras.push({
          ...correct,
          cells: correct.cells.map((c) => (c !== null ? f : null)),
        });
      }
      for (let idx = 0; idx < 9; idx++) {
        const next = [...correct.cells];
        next[idx] = next[idx] ? null : "solid";
        extras.push({ ...correct, cells: next });
      }
      break;
    }
  }

  return extras;
}

function buildQuestionFromTemplate(
  template: RuleTemplate,
  difficulty: Difficulty,
  indexLabel: string
): FigureSequenceQuestion | null {
  const generated = template.build(difficulty);
  const { sequence, missingIndex, distractors, explanation, ruleFamily, category } =
    generated;

  const correct = sequence[missingIndex];
  const correctKey = serializeFigure(correct);
  const seenOptionKeys = new Set<string>([correctKey]);
  const chosenDistractors: FigureSpec[] = [];

  for (const candidate of [
    ...distractors,
    ...synthesizeFallbackDistractors(correct),
  ]) {
    if (chosenDistractors.length >= 4) break;
    const key = serializeFigure(candidate);
    if (!seenOptionKeys.has(key)) {
      seenOptionKeys.add(key);
      chosenDistractors.push(candidate);
    }
  }

  if (chosenDistractors.length < 4) return null;

  const options = shuffleInPlace([correct, ...chosenDistractors]);
  if (!isOptionSetDistinct(correct, options)) return null;

  const answerIdx = options.findIndex(
    (opt) => serializeFigure(opt) === correctKey
  );
  if (answerIdx === -1) return null;

  const signature = buildQuestionSignature(ruleFamily, sequence, missingIndex);

  return {
    id: `${indexLabel}-${signature.slice(0, 48)}`,
    signature,
    difficulty,
    category,
    ruleFamily,
    sequence,
    missingIndex,
    options,
    answer: OPTION_LABELS[answerIdx],
    explanation,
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
  const eligibleTemplates = RULE_TEMPLATES.filter((t) =>
    t.difficulties.includes(difficulty)
  );
  const preferred = options?.preferredTemplate;
  const exclude = options?.excludeSignatures;
  const indexLabel = options?.indexLabel ?? `fs-${difficulty}`;
  const maxAttempts = options?.maxAttempts ?? 40;

  let fallback: FigureSequenceQuestion | null = null;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const template =
      preferred && attempt < 15
        ? preferred
        : eligibleTemplates[Math.floor(Math.random() * eligibleTemplates.length)];

    const question = buildQuestionFromTemplate(template, difficulty, indexLabel);
    if (!question) continue;

    if (!fallback) fallback = question;
    if (!exclude || !exclude.has(question.signature)) {
      return question;
    }
  }

  if (fallback) return fallback;

  // Deterministic final guarantee
  for (const template of eligibleTemplates) {
    const q = buildQuestionFromTemplate(template, difficulty, indexLabel);
    if (q) return q;
  }

  throw new Error(`Unable to generate figure sequence for difficulty: ${difficulty}`);
}

/**
 * Generates a balanced 20-question Figure Sequences practice session,
 * distributing questions across all eligible rule families and avoiding
 * repeats from `seenSignatures`.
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

  // Build balanced template queue across rounds so all rule families appear
  const templateQueue: RuleTemplate[] = [];
  while (templateQueue.length < count) {
    const batch = shuffleInPlace([...eligible]);
    templateQueue.push(...batch);
  }

  for (let i = 0; i < count; i++) {
    const question = generateFigureSequenceQuestion(difficulty, {
      preferredTemplate: templateQueue[i],
      excludeSignatures: sessionSeen,
      indexLabel: `q${i + 1}`,
    });
    sessionSeen.add(question.signature);
    questions.push({
      ...question,
      id: `q${i + 1}-${Math.random().toString(36).slice(2, 8)}`,
    });
  }

  return questions;
}
