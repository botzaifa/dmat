import test from "node:test";
import assert from "node:assert/strict";
import { ADVANCED_ENG_BUILDERS } from "../advanced-eng";
import { ADVANCED_STEM_BUILDERS } from "../advanced-stem";
import { BASIC_UNIT_BUILDERS } from "../basic-tasks";
import { generateSubjectSessionData } from "../generator";
import {
  SUBJECT_DISCIPLINES,
  SUBJECT_OPTION_LABELS,
} from "../types";

const ALL_BUILDERS = [
  ...BASIC_UNIT_BUILDERS,
  ...ADVANCED_STEM_BUILDERS,
  ...ADVANCED_ENG_BUILDERS,
];

test("All 15 Subject Module unit builders generate valid stimuli and 4 distinct options (a-d)", () => {
  assert.equal(ALL_BUILDERS.length, 15);

  for (const build of ALL_BUILDERS) {
    for (let run = 0; run < 10; run++) {
      const bundle = build();
      assert.ok(bundle.unit.title.length > 5);
      assert.ok(bundle.unit.stimulus.length >= 1);
      assert.ok(bundle.questions.length >= 4);

      for (const q of bundle.questions) {
        assert.equal(q.options.length, 4);
        assert.equal(
          new Set(q.options).size,
          4,
          `Duplicate options in ${q.id}: ${q.options.join(" | ")}`
        );
        assert.ok(SUBJECT_OPTION_LABELS.includes(q.answer));
        assert.ok(q.prompt.length > 10);
        assert.ok(q.explanation.length > 10);
        assert.equal(q.unitId, bundle.unit.id);
        if (q.optionDiagrams) {
          assert.equal(q.optionDiagrams.length, 4);
        }
      }
    }
  }
});

test("generateSubjectSessionData generates cohesive bundles for basic, advanced, and mixed modes", () => {
  const basicSet = generateSubjectSessionData({
    tier: "basic",
    discipline: "all",
    targetQuestionCount: 20,
  });
  assert.equal(basicSet.questions.length, 20);
  const unitIds = new Set(basicSet.units.map((u) => u.id));
  for (const q of basicSet.questions) {
    assert.equal(q.tier, "basic");
    assert.ok(unitIds.has(q.unitId));
  }

  for (const disc of SUBJECT_DISCIPLINES) {
    const advSet = generateSubjectSessionData({
      tier: "advanced",
      discipline: disc,
      targetQuestionCount: 10,
    });
    assert.equal(advSet.questions.length, 10);
    for (const q of advSet.questions) {
      assert.equal(q.tier, "advanced");
      assert.equal(q.discipline, disc);
    }
  }

  const fullMixed = generateSubjectSessionData({
    tier: "mixed",
    discipline: "all",
    targetQuestionCount: 30,
  });
  assert.equal(fullMixed.questions.length, 30);
});
