import { ADVANCED_ENG_BUILDERS } from "./advanced-eng";
import { ADVANCED_STEM_BUILDERS } from "./advanced-stem";
import { BASIC_UNIT_BUILDERS } from "./basic-tasks";
import { shuffleCopy } from "./helpers";
import type {
  SubjectDisciplineFilter,
  SubjectQuestion,
  SubjectTaskUnit,
  SubjectTierFilter,
  SubjectUnitBundle,
} from "./types";

type UnitBuilder = () => SubjectUnitBundle;

const ALL_UNIT_BUILDERS: readonly UnitBuilder[] = [
  ...BASIC_UNIT_BUILDERS,
  ...ADVANCED_STEM_BUILDERS,
  ...ADVANCED_ENG_BUILDERS,
];

function matchesFilters(
  bundle: SubjectUnitBundle,
  tier: SubjectTierFilter,
  discipline: SubjectDisciplineFilter
): boolean {
  if (tier !== "mixed" && bundle.unit.tier !== tier) return false;
  if (discipline !== "all" && bundle.unit.discipline !== discipline) return false;
  return true;
}

export const DEFAULT_SUBJECT_PRACTICE_COUNT = 15;
export const SUBJECT_MOCK_DURATION_MINUTES = 90;
export const SUBJECT_MOCK_QUESTION_COUNT = 30;

export interface GeneratedSubjectSet {
  units: SubjectTaskUnit[];
  questions: SubjectQuestion[];
}

/**
 * Generates a cohesive set of Subject Module questions organized by their
 * shared stimulus task units (passages, tables, formulas, and SVG diagrams),
 * matching the requested tier ('basic' | 'advanced' | 'mixed') and discipline.
 */
export function generateSubjectSessionData(params: {
  tier: SubjectTierFilter;
  discipline: SubjectDisciplineFilter;
  targetQuestionCount?: number;
  seenSignatures?: ReadonlySet<string>;
}): GeneratedSubjectSet {
  const {
    tier,
    discipline,
    targetQuestionCount = DEFAULT_SUBJECT_PRACTICE_COUNT,
    seenSignatures = new Set<string>(),
  } = params;

  // Probe builders to identify those matching filters cleanly
  const matchingBuilders = ALL_UNIT_BUILDERS.filter((builder) =>
    matchesFilters(builder(), tier, discipline)
  );

  const poolBuilders =
    matchingBuilders.length > 0 ? matchingBuilders : ALL_UNIT_BUILDERS;

  const units: SubjectTaskUnit[] = [];
  const questions: SubjectQuestion[] = [];
  const localSeen = new Set<string>(seenSignatures);
  const usedUnitTopics = new Set<string>();

  const orderedBuilders = shuffleCopy(poolBuilders);
  let cycle = 0;

  while (questions.length < targetQuestionCount && cycle < 6) {
    const round = cycle === 0 ? orderedBuilders : shuffleCopy(poolBuilders);
    for (const builder of round) {
      if (questions.length >= targetQuestionCount) break;

      const bundle = builder();
      const topicKey = `${bundle.unit.tier}:${bundle.unit.topic}`;
      if (cycle === 0 && usedUnitTopics.has(topicKey)) continue;

      // Pick fresh questions not recently seen when possible, falling back to full bundle
      const freshQs = bundle.questions.filter((q) => !localSeen.has(q.signature));
      const selectedQs =
        freshQs.length >= 2 ? freshQs : bundle.questions;

      const remaining = targetQuestionCount - questions.length;
      const sliced = selectedQs.slice(0, Math.min(selectedQs.length, remaining));
      if (sliced.length === 0) continue;

      // Make question IDs unique across multi-round fills
      const unitId = `${bundle.unit.id}-c${cycle}`;
      const unit: SubjectTaskUnit = { ...bundle.unit, id: unitId };
      units.push(unit);
      usedUnitTopics.add(topicKey);

      for (const q of sliced) {
        localSeen.add(q.signature);
        questions.push({
          ...q,
          id: `${unitId}-q${questions.length + 1}`,
          unitId,
        });
      }
    }
    cycle++;
  }

  return { units, questions };
}
