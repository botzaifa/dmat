import test from "node:test";
import assert from "node:assert/strict";
import { add, c, mul, sub, v } from "../expr";
import {
  generateMathEquationQuestion,
  generateMathSessionQuestions,
} from "../generator";
import { MATH_RULE_TEMPLATES } from "../rules";
import {
  OPTION_LABELS,
  QUESTIONS_PER_SESSION,
  type Difficulty,
} from "../types";
import { verifyQuestionIndependently } from "../verifier";

test("independent verifier rejects ambiguous, inconsistent, and wrong-answer systems", () => {
  // 1. Inconsistent system: x + y = 10, x + y = 12
  const inconsistent = verifyQuestionIndependently({
    variables: ["x", "y"],
    equations: [
      { lhs: add(v("x"), v("y")), rhs: c(10) },
      { lhs: add(v("x"), v("y")), rhs: c(12) },
    ],
    targetExpr: v("x"),
    expectedValue: 5,
    positiveIntegersOnly: false,
  });
  assert.equal(inconsistent.valid, false);

  // 2. Underdetermined / ambiguous target: x + y = 10, ask for x
  const ambiguous = verifyQuestionIndependently({
    variables: ["x", "y"],
    equations: [{ lhs: add(v("x"), v("y")), rhs: c(10) }],
    targetExpr: v("x"),
    expectedValue: 4,
    positiveIntegersOnly: false,
  });
  assert.equal(ambiguous.valid, false);

  // 3. Nonlinear symmetric ambiguity: x * y = 12, x + y = 7, ask for x (3 or 4!)
  const nonlinearAmbiguous = verifyQuestionIndependently({
    variables: ["x", "y"],
    equations: [
      { lhs: mul(v("x"), v("y")), rhs: c(12) },
      { lhs: add(v("x"), v("y")), rhs: c(7) },
    ],
    targetExpr: v("x"),
    expectedValue: 3,
    positiveIntegersOnly: true,
  });
  assert.equal(nonlinearAmbiguous.valid, false);

  // 4. Wrong expected value on valid linear system: x + y = 10, x - y = 2 -> x = 6 (not 7)
  const wrongVal = verifyQuestionIndependently({
    variables: ["x", "y"],
    equations: [
      { lhs: add(v("x"), v("y")), rhs: c(10) },
      { lhs: sub(v("x"), v("y")), rhs: c(2) },
    ],
    targetExpr: v("x"),
    expectedValue: 7,
    positiveIntegersOnly: false,
  });
  assert.equal(wrongVal.valid, false);

  // 5. Underdetermined system where linear combination IS uniquely determined
  const validCombo = verifyQuestionIndependently({
    variables: ["x", "y", "z"],
    equations: [
      { lhs: add(add(v("x"), mul(c(2), v("y"))), v("z")), rhs: c(15) },
      { lhs: sub(add(mul(c(2), v("x")), v("y")), v("z")), rhs: c(12) },
    ],
    targetExpr: add(v("x"), v("y")),
    expectedValue: 9,
    positiveIntegersOnly: false,
  });
  assert.equal(validCombo.valid, true);
  assert.equal(validCombo.method, "linear_rref");
});

for (const difficulty of ["easy", "medium", "hard"] as Difficulty[]) {
  test(`Every eligible rule template generates independently verified ${difficulty} questions`, () => {
    const eligible = MATH_RULE_TEMPLATES.filter((t) =>
      t.difficulties.includes(difficulty)
    );
    assert.ok(eligible.length >= 4);

    for (const template of eligible) {
      for (let run = 0; run < 25; run++) {
        const q = generateMathEquationQuestion(difficulty, {
          preferredTemplate: template,
        });

        assert.equal(q.difficulty, difficulty);
        assert.equal(q.options.length, 5);
        assert.equal(new Set(q.options).size, 5, "Options must be distinct");
        assert.ok(q.formattedEquations.length >= 2);
        assert.ok(q.steps.length >= 1);

        const expectedVarCount =
          difficulty === "easy" ? 2 : difficulty === "medium" ? 3 : 4;
        assert.equal(q.variables.length, expectedVarCount);
        for (const opt of q.options) {
          assert.ok(opt >= 1 && opt <= 20, `Option ${opt} must be in 1..20`);
        }
        for (const eqText of q.formattedEquations) {
          assert.equal(/[²()]/.test(eqText), false, `Unexpected parens/pow2 in "${eqText}"`);
        }

        const ansIdx = OPTION_LABELS.indexOf(q.answer);
        assert.ok(ansIdx >= 0 && ansIdx < 5);
        assert.equal(q.options[ansIdx], q.correctValue);

        // Independently verify the generated question
        const check = verifyQuestionIndependently({
          variables: q.variables,
          equations: q.equations,
          targetExpr: q.targetExpr,
          expectedValue: q.correctValue,
          positiveIntegersOnly: q.positiveIntegersOnly,
        });
        assert.equal(
          check.valid,
          true,
          `Verification failed for ${q.ruleFamily}: ${check.reason}`
        );
      }
    }
  });

  test(`generateMathSessionQuestions(${difficulty}) produces 20 varied, non-repeating verified questions`, () => {
    const start = performance.now();
    const questions = generateMathSessionQuestions(difficulty);
    const elapsedMs = performance.now() - start;

    assert.equal(questions.length, QUESTIONS_PER_SESSION);

    const sigs = new Set<string>();
    const families = new Set<string>();

    for (const q of questions) {
      assert.equal(sigs.has(q.signature), false);
      sigs.add(q.signature);
      families.add(q.ruleFamily);
      assert.equal(new Set(q.options).size, 5);

      const check = verifyQuestionIndependently({
        variables: q.variables,
        equations: q.equations,
        targetExpr: q.targetExpr,
        expectedValue: q.correctValue,
        positiveIntegersOnly: q.positiveIntegersOnly,
      });
      assert.equal(check.valid, true);
    }

    assert.ok(
      families.size >= 4,
      `Expected >=4 rule families in ${difficulty}, got ${families.size}`
    );

    console.log(
      `  [math-equations:${difficulty}] 20 questions in ${elapsedMs.toFixed(
        1
      )}ms | ruleFamilies=${families.size}`
    );
    assert.ok(elapsedMs < 1500);
  });
}

test("consecutive math equation sessions do not repeat questions when passing seenSignatures", () => {
  const s1 = generateMathSessionQuestions("medium");
  const seen = new Set(s1.map((q) => q.signature));
  const s2 = generateMathSessionQuestions("medium", seen);

  assert.equal(s2.length, QUESTIONS_PER_SESSION);
  for (const q of s2) {
    assert.equal(seen.has(q.signature), false);
  }
});
