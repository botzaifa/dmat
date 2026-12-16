import test from "node:test";
import assert from "node:assert/strict";
import {
  generateFigureSequenceQuestion,
  generateFigureSessionQuestions,
} from "../generator";
import { isOptionSetDistinct, RULE_TEMPLATES } from "../rules";
import { serializeFigure } from "../serialize";
import {
  OPTION_LABELS,
  QUESTIONS_PER_SESSION,
  SEQUENCE_LENGTH,
  type Difficulty,
  type FigureSpec,
} from "../types";

function assertValidFigureSpec(fig: FigureSpec): void {
  switch (fig.schema) {
    case "orbit":
      assert.ok(fig.tokens.length >= 1 && fig.tokens.length <= 3);
      for (const t of fig.tokens) {
        const mod = fig.track === "perimeter" ? 8 : 9;
        assert.ok(t.slot >= 0 && t.slot < mod, `Invalid slot ${t.slot}`);
      }
      break;
    case "transform":
      assert.equal(fig.rotation % 45, 0);
      assert.ok(fig.rotation >= 0 && fig.rotation < 360);
      if (fig.satelliteSlot !== null) {
        assert.ok(fig.satelliteSlot >= 0 && fig.satelliteSlot < 8);
      }
      break;
    case "collection":
      assert.ok(fig.count >= 1 && fig.count <= 6, `Invalid count ${fig.count}`);
      break;
    case "grid_cells":
      assert.equal(fig.cells.length, 9);
      assert.ok(fig.cells.some((c) => c !== null));
      if (fig.cornerMarker !== null) {
        assert.ok(fig.cornerMarker >= 0 && fig.cornerMarker < 8);
      }
      break;
  }
}

for (const difficulty of ["easy", "medium", "hard"] as Difficulty[]) {
  test(`Every eligible rule template produces valid distinct options for ${difficulty}`, () => {
    const eligible = RULE_TEMPLATES.filter((t) =>
      t.difficulties.includes(difficulty)
    );
    assert.ok(eligible.length >= 5);

    for (const template of eligible) {
      for (let run = 0; run < 20; run++) {
        const q = generateFigureSequenceQuestion(difficulty, {
          preferredTemplate: template,
        });

        assert.equal(q.difficulty, difficulty);
        assert.equal(q.sequence.length, SEQUENCE_LENGTH);
        assert.ok(q.missingIndex >= 2 && q.missingIndex <= 4);
        assert.equal(q.options.length, 5);
        assert.ok(q.explanation.length > 10);

        for (const fig of q.sequence) assertValidFigureSpec(fig);
        for (const opt of q.options) assertValidFigureSpec(opt);

        const correctFig = q.sequence[q.missingIndex];
        assert.equal(
          isOptionSetDistinct(correctFig, q.options),
          true,
          `Duplicate or missing option in ${template.family} (${difficulty})`
        );

        const ansIdx = OPTION_LABELS.indexOf(q.answer);
        assert.ok(ansIdx >= 0 && ansIdx < 5);
        assert.equal(
          serializeFigure(q.options[ansIdx]),
          serializeFigure(correctFig)
        );
      }
    }
  });

  test(`generateFigureSessionQuestions(${difficulty}) produces 20 varied, non-repeating questions`, () => {
    const start = performance.now();
    const questions = generateFigureSessionQuestions(difficulty);
    const elapsedMs = performance.now() - start;

    assert.equal(questions.length, QUESTIONS_PER_SESSION);

    const sigs = new Set<string>();
    const families = new Set<string>();

    for (const q of questions) {
      assert.equal(sigs.has(q.signature), false);
      sigs.add(q.signature);
      families.add(q.ruleFamily);

      const correctFig = q.sequence[q.missingIndex];
      assert.equal(isOptionSetDistinct(correctFig, q.options), true);
    }

    assert.ok(
      families.size >= 4,
      `Expected >=4 distinct rule families in ${difficulty}, got ${families.size}`
    );

    console.log(
      `  [figure-sequences:${difficulty}] 20 questions in ${elapsedMs.toFixed(
        1
      )}ms | ruleFamilies=${families.size}`
    );
    assert.ok(elapsedMs < 500);
  });
}

test("consecutive figure sequence sessions avoid repeating seen signatures", () => {
  const s1 = generateFigureSessionQuestions("medium");
  const seen = new Set(s1.map((q) => q.signature));
  const s2 = generateFigureSessionQuestions("medium", seen);

  assert.equal(s2.length, QUESTIONS_PER_SESSION);
  for (const q of s2) {
    assert.equal(seen.has(q.signature), false);
  }
});
