import {
  SUBJECT_OPTION_LABELS,
  type StimulusBlock,
  type SubjectDiagramSpec,
  type SubjectDiscipline,
  type SubjectOptionLabel,
  type SubjectQuestion,
  type SubjectTaskUnit,
  type SubjectTier,
  type SubjectUnitBundle,
} from "./types";

export function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function shuffleCopy<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x === 0 ? 1 : x;
}

export function lcm(a: number, b: number): number {
  return Math.abs((a * b) / gcd(a, b));
}

export interface OptionChoiceDraft {
  label: string;
  isCorrect?: boolean;
  diagram?: SubjectDiagramSpec;
}

export function buildShuffledOptions(
  correctText: string,
  distractors: readonly string[]
): { options: [string, string, string, string]; answer: SubjectOptionLabel } {
  const seen = new Set<string>([correctText]);
  const chosen: string[] = [];

  for (const d of distractors) {
    if (chosen.length >= 3) break;
    if (!seen.has(d)) {
      seen.add(d);
      chosen.push(d);
    }
  }

  let fallbackCounter = 1;
  while (chosen.length < 3) {
    const cand = `Option ${fallbackCounter++}`;
    if (!seen.has(cand)) {
      seen.add(cand);
      chosen.push(cand);
    }
  }

  const tagged = shuffleCopy([
    { text: correctText, ok: true },
    { text: chosen[0], ok: false },
    { text: chosen[1], ok: false },
    { text: chosen[2], ok: false },
  ]);

  const ansIdx = tagged.findIndex((t) => t.ok);
  return {
    options: [tagged[0].text, tagged[1].text, tagged[2].text, tagged[3].text],
    answer: SUBJECT_OPTION_LABELS[ansIdx],
  };
}

export function buildShuffledDiagramOptions(
  choices: readonly [
    OptionChoiceDraft,
    OptionChoiceDraft,
    OptionChoiceDraft,
    OptionChoiceDraft
  ]
): {
  options: [string, string, string, string];
  optionDiagrams: [
    SubjectDiagramSpec,
    SubjectDiagramSpec,
    SubjectDiagramSpec,
    SubjectDiagramSpec
  ];
  answer: SubjectOptionLabel;
} {
  const tagged = shuffleCopy(choices);
  const ansIdx = tagged.findIndex((c) => c.isCorrect);
  return {
    options: [
      tagged[0].label,
      tagged[1].label,
      tagged[2].label,
      tagged[3].label,
    ],
    optionDiagrams: [
      tagged[0].diagram!,
      tagged[1].diagram!,
      tagged[2].diagram!,
      tagged[3].diagram!,
    ],
    answer: SUBJECT_OPTION_LABELS[ansIdx === -1 ? 0 : ansIdx],
  };
}

export interface QuestionDraft {
  key: string;
  prompt: string;
  extraBlocks?: StimulusBlock[];
  correctText: string;
  distractors: readonly string[];
  explanation: string;
}

export function assembleUnitBundle(params: {
  id: string;
  discipline: SubjectDiscipline;
  tier: SubjectTier;
  topic: string;
  title: string;
  stimulus: StimulusBlock[];
  questions: readonly (QuestionDraft | SubjectQuestion)[];
}): SubjectUnitBundle {
  const unit: SubjectTaskUnit = {
    id: params.id,
    discipline: params.discipline,
    tier: params.tier,
    topic: params.topic,
    title: params.title,
    stimulus: params.stimulus,
  };

  const builtQuestions: SubjectQuestion[] = params.questions.map((q, idx) => {
    if ("options" in q) {
      return {
        ...q,
        unitId: unit.id,
        unitTitle: unit.title,
        discipline: unit.discipline,
        tier: unit.tier,
        topic: unit.topic,
      };
    }

    const { options, answer } = buildShuffledOptions(
      q.correctText,
      q.distractors
    );
    const sig = `${unit.tier}:${unit.discipline}:${q.key}:${q.correctText}`;

    return {
      id: `${unit.id}-q${idx + 1}-${Math.random().toString(36).slice(2, 6)}`,
      signature: sig,
      unitId: unit.id,
      unitTitle: unit.title,
      discipline: unit.discipline,
      tier: unit.tier,
      topic: unit.topic,
      prompt: q.prompt,
      extraBlocks: q.extraBlocks,
      options,
      answer,
      explanation: q.explanation,
    };
  });

  return { unit, questions: builtQuestions };
}
