import test from "node:test";
import assert from "node:assert/strict";
import {
  generateFigureSequenceQuestion,
  generateFigureSessionQuestions,
} from "../generator";
import { isThreeOptionSetDistinct, RULE_TEMPLATES } from "../rules";
import { hasOverlap, serializeMatrix } from "../serialize";
import {
  GIVEN_SEQUENCE_LENGTH,
  MATRIX_SIZE,
  QUESTIONS_PER_SESSION,
  isCompleteFigurePair,
  parseFigurePairAnswer,
  type Difficulty,
  type MatrixSpec,
} from "../types";

function assertValidMatrixSpec(matrix: MatrixSpec): void {
  assert.ok(
    matrix.figures.length >= 1 && matrix.figures.length <= 4,
    `Expected 1..4 figures per matrix, got ${matrix.figures.length}`
  );
  assert.equal(
    hasOverlap(matrix.figures),
    false,
    "Two figures must never share the same 4x4 cell or sit out of bounds"
  );
  for (const fig of matrix.figures) {
    assert.ok(fig.row >= 0 && fig.row < MATRIX_SIZE);
    assert.ok(fig.col >= 0 && fig.col < MATRIX_SIZE);
    assert.equal(fig.angle % 90, 0);
  }
}

for (const difficulty of ["easy", "medium", "hard"] as Difficulty[]) {
  test(`Every eligible rule template produces valid 4x4 double-target sequences for ${difficulty}`, () => {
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
        assert.equal(q.sequence.length, GIVEN_SEQUENCE_LENGTH);
        assert.equal(q.targets.length, 2);
        assert.equal(q.image1Options.length, 3);
        assert.equal(q.image2Options.length, 3);
        assert.ok(q.explanation.length > 10);
        assert.equal(isCompleteFigurePair(q.answer), true);

        for (const m of q.sequence) assertValidMatrixSpec(m);
        for (const m of q.targets) assertValidMatrixSpec(m);
        for (const m of q.image1Options) assertValidMatrixSpec(m);
        for (const m of q.image2Options) assertValidMatrixSpec(m);

        assert.equal(
          isThreeOptionSetDistinct(q.targets[0], q.image1Options),
          true,
          `Image 1 options not distinct/missing target in ${template.family}`
        );
        assert.equal(
          isThreeOptionSetDistinct(q.targets[1], q.image2Options),
          true,
          `Image 2 options not distinct/missing target in ${template.family}`
        );

        const parsed = parseFigurePairAnswer(q.answer);
        assert.ok(parsed.image1 && parsed.image2);
        assert.equal(
          serializeMatrix(q.image1Options[Number(parsed.image1) - 1]),
          serializeMatrix(q.targets[0])
        );
        assert.equal(
          serializeMatrix(q.image2Options[Number(parsed.image2) - 1]),
          serializeMatrix(q.targets[1])
        );
      }
    }
  });

  test(`generateFigureSessionQuestions(${difficulty}) produces 20 varied, non-repeating 4x4 questions`, () => {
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

      assert.equal(isThreeOptionSetDistinct(q.targets[0], q.image1Options), true);
      assert.equal(isThreeOptionSetDistinct(q.targets[1], q.image2Options), true);
    }

    assert.ok(
      families.size >= 4,
      `Expected >=4 rule families in ${difficulty}, got ${families.size}`
    );

    console.log(
      `  [figure-sequences:${difficulty}] 20 questions in ${elapsedMs.toFixed(
        1
      )}ms | ruleFamilies=${families.size}`
    );
    assert.ok(elapsedMs < 1500);
  });
}

test("consecutive figure sessions do not repeat questions when passing seenSignatures", () => {
  const s1 = generateFigureSessionQuestions("medium");
  const seen = new Set(s1.map((q) => q.signature));
  const s2 = generateFigureSessionQuestions("medium", seen);

  assert.equal(s2.length, QUESTIONS_PER_SESSION);
  for (const q of s2) {
    assert.equal(seen.has(q.signature), false);
  }
});
