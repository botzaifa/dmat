import { add, c, div, formatEquation, mul, sub, v } from "./expr";
import type {
  Difficulty,
  MathEquation,
  MathExpr,
  ReasoningCategory,
} from "./types";

export interface GeneratedMathRuleOutput {
  ruleFamily: string;
  category: ReasoningCategory;
  variables: string[];
  equations: MathEquation[];
  targetExpr: MathExpr;
  assignment: Record<string, number>;
  correctValue: number;
  distractors: number[];
  domainNote: string | null;
  positiveIntegersOnly: boolean;
  steps: string[];
}

export interface MathRuleTemplate {
  family: string;
  category: ReasoningCategory;
  difficulties: readonly Difficulty[];
  build: (difficulty: Difficulty) => GeneratedMathRuleOutput;
}

const DOMAIN_NOTE = "Each letter represents an integer from 1 to 20.";

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffleCopy<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function clampedDistractors(values: readonly number[], correct: number): number[] {
  return values.filter(
    (n) => Number.isInteger(n) && n >= 1 && n <= 20 && n !== correct
  );
}

// ===========================================================================
// EASY (Low): 2 variables (A, B in 1..20), 2 equations
// Matches PDF pp. 17–18 Examples & Exercises 1–2
// ===========================================================================

const easyRepeatedSumProductRule: MathRuleTemplate = {
  family: "easy-repeated-sum-product",
  category: "substitution",
  difficulties: ["easy"],
  build() {
    const [anchor, target] = shuffleCopy(["A", "B"] as const);
    const k = pick([2, 3] as const);
    const anchorVal = randInt(2, Math.floor(19 / k));
    const targetVal = randInt(2, Math.min(20, Math.floor(80 / anchorVal)));

    const repeatedLhs =
      k === 2
        ? add(v(anchor), v(anchor))
        : add(add(v(anchor), v(anchor)), v(anchor));
    const eq1: MathEquation = {
      lhs: repeatedLhs,
      rhs: c(k * anchorVal),
    };

    const useProduct = Math.random() < 0.6;
    const eq2: MathEquation = useProduct
      ? {
          lhs: mul(v("A"), v("B")),
          rhs: c(anchorVal * targetVal),
        }
      : {
          lhs:
            anchorVal > targetVal
              ? sub(mul(c(2), v(anchor)), v(target))
              : add(v(anchor), v(target)),
          rhs: c(
            anchorVal > targetVal
              ? 2 * anchorVal - targetVal
              : anchorVal + targetVal
          ),
        };

    const sumText = k === 2 ? `${anchor} + ${anchor}` : `${anchor} + ${anchor} + ${anchor}`;
    const steps = [
      `From equation (1), ${sumText} = ${k * anchorVal}, which means ${k} × ${anchor} = ${k * anchorVal}, so ${anchor} = ${anchorVal}.`,
      useProduct
        ? `Substitute ${anchor} = ${anchorVal} into equation (2): ${anchorVal} × ${target} = ${anchorVal * targetVal}, so ${target} = ${targetVal}.`
        : anchorVal > targetVal
        ? `Substitute ${anchor} = ${anchorVal} into equation (2): 2 × ${anchorVal} − ${target} = ${2 * anchorVal - targetVal}, so ${target} = ${targetVal}.`
        : `Substitute ${anchor} = ${anchorVal} into equation (2): ${anchorVal} + ${target} = ${anchorVal + targetVal}, so ${target} = ${targetVal}.`,
    ];

    return {
      ruleFamily: "easy-repeated-sum-product",
      category: "substitution",
      variables: ["A", "B"],
      equations: [eq1, eq2],
      targetExpr: v(target),
      assignment: { [anchor]: anchorVal, [target]: targetVal },
      correctValue: targetVal,
      distractors: clampedDistractors(
        [anchorVal, targetVal + 1, targetVal - 1, targetVal + 2, targetVal * 2],
        targetVal
      ),
      domainNote: DOMAIN_NOTE,
      positiveIntegersOnly: true,
      steps,
    };
  },
};

const easyQuotientDifferenceRule: MathRuleTemplate = {
  family: "easy-quotient-difference",
  category: "multi_operation",
  difficulties: ["easy"],
  build() {
    // PDF Ex. 2 style: B ÷ d = A and B - A = diff (with randomized A/B order)
    const [small, big] = shuffleCopy(["A", "B"] as const);
    const d = pick([2, 3, 4] as const);
    const smallVal = randInt(2, Math.floor(20 / d));
    const bigVal = d * smallVal;

    const eq1: MathEquation = {
      lhs: div(v(big), c(d)),
      rhs: v(small),
    };

    const useSum = Math.random() < 0.4;
    const eq2: MathEquation = useSum
      ? { lhs: add(v(big), v(small)), rhs: c(bigVal + smallVal) }
      : { lhs: sub(v(big), v(small)), rhs: c(bigVal - smallVal) };

    const askSmall = Math.random() < 0.5;
    const targetVar = askSmall ? small : big;
    const targetVal = askSmall ? smallVal : bigVal;

    const steps = useSum
      ? [
          `From equation (1), ${big} ÷ ${d} = ${small}, so ${big} = ${d} × ${small}.`,
          `Substitute into equation (2): ${d} × ${small} + ${small} = ${bigVal + smallVal}, so ${d + 1} × ${small} = ${bigVal + smallVal} and ${small} = ${smallVal}.`,
          `Then ${big} = ${d} × ${smallVal} = ${bigVal}. Therefore, ${targetVar} = ${targetVal}.`,
        ]
      : [
          `From equation (1), ${big} ÷ ${d} = ${small}, so ${big} = ${d} × ${small}.`,
          `Substitute into equation (2): ${d} × ${small} − ${small} = ${bigVal - smallVal}, so ${d - 1} × ${small} = ${bigVal - smallVal} and ${small} = ${smallVal}.`,
          `Then ${big} = ${d} × ${smallVal} = ${bigVal}. Therefore, ${targetVar} = ${targetVal}.`,
        ];

    return {
      ruleFamily: "easy-quotient-difference",
      category: "multi_operation",
      variables: ["A", "B"],
      equations: [eq1, eq2],
      targetExpr: v(targetVar),
      assignment: { [small]: smallVal, [big]: bigVal },
      correctValue: targetVal,
      distractors: clampedDistractors(
        [
          askSmall ? bigVal : smallVal,
          targetVal + d,
          targetVal - d,
          targetVal + 1,
          targetVal - 2,
        ],
        targetVal
      ),
      domainNote: DOMAIN_NOTE,
      positiveIntegersOnly: true,
      steps,
    };
  },
};

const easyScalarSumDiffRule: MathRuleTemplate = {
  family: "easy-scalar-sum-diff",
  category: "variable_relationships",
  difficulties: ["easy"],
  build() {
    const [small, big] = shuffleCopy(["A", "B"] as const);
    const k = pick([2, 3, 4] as const);
    const smallVal = randInt(2, Math.floor(20 / k));
    const bigVal = k * smallVal;
    const extraOffset = randInt(1, 5);
    const addExtra = Math.random() < 0.5 && bigVal + extraOffset <= 20;

    const eq1: MathEquation = addExtra
      ? { lhs: add(mul(c(k), v(small)), c(extraOffset)), rhs: v(big) }
      : { lhs: mul(c(k), v(small)), rhs: v(big) };
    const actualBig = addExtra ? bigVal + extraOffset : bigVal;

    const eq2: MathEquation = {
      lhs: add(v("A"), v("B")),
      rhs: c(actualBig + smallVal),
    };

    const askBig = Math.random() < 0.5;
    const targetVar = askBig ? big : small;
    const targetVal = askBig ? actualBig : smallVal;

    const steps = addExtra
      ? [
          `From equation (1), ${big} = ${k} × ${small} + ${extraOffset}.`,
          `Substitute into equation (2): ${k} × ${small} + ${extraOffset} + ${small} = ${actualBig + smallVal}, so ${k + 1} × ${small} = ${actualBig + smallVal - extraOffset}, giving ${small} = ${smallVal}.`,
          `Then ${big} = ${k} × ${smallVal} + ${extraOffset} = ${actualBig}. Therefore, ${targetVar} = ${targetVal}.`,
        ]
      : [
          `From equation (1), ${big} = ${k} × ${small}.`,
          `Substitute into equation (2): ${k} × ${small} + ${small} = ${actualBig + smallVal}, so ${k + 1} × ${small} = ${actualBig + smallVal}, giving ${small} = ${smallVal}.`,
          `Then ${big} = ${k} × ${smallVal} = ${actualBig}. Therefore, ${targetVar} = ${targetVal}.`,
        ];

    return {
      ruleFamily: "easy-scalar-sum-diff",
      category: "variable_relationships",
      variables: ["A", "B"],
      equations: [eq1, eq2],
      targetExpr: v(targetVar),
      assignment: { [small]: smallVal, [big]: actualBig },
      correctValue: targetVal,
      distractors: clampedDistractors(
        [
          askBig ? smallVal : actualBig,
          targetVal + 1,
          targetVal - 1,
          targetVal + 2,
          targetVal - 2,
        ],
        targetVal
      ),
      domainNote: DOMAIN_NOTE,
      positiveIntegersOnly: true,
      steps,
    };
  },
};

const easyTwoStepBalanceRule: MathRuleTemplate = {
  family: "easy-two-step-balance",
  category: "elimination",
  difficulties: ["easy"],
  build() {
    const [aVal, bVal] = [randInt(3, 18), randInt(3, 18)];
    const askA = Math.random() < 0.5;
    const targetVar = askA ? "A" : "B";
    const targetVal = askA ? aVal : bVal;

    const c1 = pick([1, 2] as const);
    const c2 = pick([1, 2] as const);
    const rhs1 = c1 * aVal + c2 * bVal;
    const eq1: MathEquation = {
      lhs: add(
        c1 === 1 ? v("A") : mul(c(c1), v("A")),
        c2 === 1 ? v("B") : mul(c(c2), v("B"))
      ),
      rhs: c(rhs1),
    };

    // Ensure second equation cleanly swaps sign so system is full rank
    const diff = aVal - bVal;
    const eq2: MathEquation =
      diff >= 0
        ? { lhs: sub(v("A"), v("B")), rhs: c(diff) }
        : { lhs: sub(v("B"), v("A")), rhs: c(-diff) };

    const larger = diff >= 0 ? "A" : "B";
    const smaller = diff >= 0 ? "B" : "A";
    const absDiff = Math.abs(diff);
    const smallerCoeff = (diff >= 0 ? c2 : c1) + (diff >= 0 ? c1 : c2);
    const largerCoeff = diff >= 0 ? c1 : c2;
    const largerVal = diff >= 0 ? aVal : bVal;
    const smallerVal = diff >= 0 ? bVal : aVal;

    const steps = [
      `From equation (2), ${larger} = ${smaller} + ${absDiff}.`,
      `Substitute into equation (1): ${
        largerCoeff === 1
          ? `${smaller} + ${absDiff}`
          : `${largerCoeff} × ${smaller} + ${largerCoeff * absDiff}`
      } + ${
        (diff >= 0 ? c2 : c1) === 1
          ? smaller
          : `${diff >= 0 ? c2 : c1} × ${smaller}`
      } = ${rhs1}, so ${smallerCoeff} × ${smaller} = ${rhs1 - largerCoeff * absDiff} and ${smaller} = ${smallerVal}.`,
      `Then ${larger} = ${smallerVal} + ${absDiff} = ${largerVal}. Therefore, ${targetVar} = ${targetVal}.`,
    ];

    return {
      ruleFamily: "easy-two-step-balance",
      category: "elimination",
      variables: ["A", "B"],
      equations: [eq1, eq2],
      targetExpr: v(targetVar),
      assignment: { A: aVal, B: bVal },
      correctValue: targetVal,
      distractors: clampedDistractors(
        [
          askA ? bVal : aVal,
          targetVal + 1,
          targetVal - 1,
          targetVal + 2,
          targetVal - 2,
        ],
        targetVal
      ),
      domainNote: DOMAIN_NOTE,
      positiveIntegersOnly: true,
      steps,
    };
  },
};

// ===========================================================================
// MEDIUM: 3 variables (A, B, C in 1..20), 3 equations
// Matches PDF pp. 18 & 21 Exercises 3–4
// ===========================================================================

const mediumRatioSumTripleRule: MathRuleTemplate = {
  family: "medium-ratio-sum-triple",
  category: "variable_relationships",
  difficulties: ["medium"],
  build() {
    // PDF Ex. 3 style: 3×C = A, 2×B = 4×C (or equivalent scalar pair), A + B + C = total
    const [x, y, z] = shuffleCopy(["A", "B", "C"] as const);
    const zVal = randInt(2, 6);
    const k1 = pick([2, 3, 4] as const); // x = k1 * z
    const k2Mult = pick([2, 3] as const); // m * y = (m * k2Mult) * z
    const m = pick([2, 3] as const);
    const xVal = k1 * zVal;
    const yVal = k2Mult * zVal;
    if (xVal > 20 || yVal > 20 || k1 === k2Mult) {
      // Fall back to safe deterministic PDF-like numbers
      return mediumRatioSumTripleRule.build("medium");
    }

    const eq1: MathEquation = { lhs: mul(c(k1), v(z)), rhs: v(x) };
    const eq2: MathEquation = {
      lhs: mul(c(m), v(y)),
      rhs: mul(c(m * k2Mult), v(z)),
    };
    const total = xVal + yVal + zVal;
    const eq3: MathEquation = {
      lhs: add(add(v("A"), v("B")), v("C")),
      rhs: c(total),
    };

    const askVar = pick(["A", "B", "C"] as const);
    const map: Record<string, number> = { [x]: xVal, [y]: yVal, [z]: zVal };
    const targetVal = map[askVar];

    const equations = shuffleCopy([eq1, eq2, eq3]);
    const steps = [
      `From ${formatEquation(eq1)}, ${x} = ${k1} × ${z}.`,
      `From ${formatEquation(eq2)}, dividing both sides by ${m} gives ${y} = ${k2Mult} × ${z}.`,
      `Substitute into A + B + C = ${total}: ${k1} × ${z} + ${k2Mult} × ${z} + ${z} = ${total}, so ${k1 + k2Mult + 1} × ${z} = ${total} and ${z} = ${zVal}.`,
      `Then ${x} = ${xVal} and ${y} = ${yVal}. Therefore, ${askVar} = ${targetVal}.`,
    ];

    return {
      ruleFamily: "medium-ratio-sum-triple",
      category: "variable_relationships",
      variables: ["A", "B", "C"],
      equations,
      targetExpr: v(askVar),
      assignment: { A: map.A, B: map.B, C: map.C },
      correctValue: targetVal,
      distractors: clampedDistractors(
        [xVal, yVal, zVal, targetVal + 1, targetVal - 1, targetVal + 2],
        targetVal
      ),
      domainNote: DOMAIN_NOTE,
      positiveIntegersOnly: true,
      steps,
    };
  },
};

const mediumQuotientOffsetSumRule: MathRuleTemplate = {
  family: "medium-quotient-offset-sum",
  category: "multi_operation",
  difficulties: ["medium"],
  build() {
    // PDF Ex. 4 style: A ÷ C = q, B - C = d, A + B + C = total
    const [x, y, z] = shuffleCopy(["A", "B", "C"] as const);
    const q = pick([2, 3, 4] as const);
    const zVal = randInt(2, Math.floor(19 / q));
    const xVal = q * zVal;
    const d = randInt(2, Math.min(8, 20 - zVal));
    const yVal = zVal + d;

    const eq1: MathEquation = { lhs: div(v(x), v(z)), rhs: c(q) };
    const eq2: MathEquation = { lhs: sub(v(y), v(z)), rhs: c(d) };
    const total = xVal + yVal + zVal;
    const eq3: MathEquation = {
      lhs: add(add(v("A"), v("B")), v("C")),
      rhs: c(total),
    };

    const askVar = pick(["A", "B", "C"] as const);
    const map: Record<string, number> = { [x]: xVal, [y]: yVal, [z]: zVal };
    const targetVal = map[askVar];

    const equations = shuffleCopy([eq1, eq2, eq3]);
    const steps = [
      `From ${formatEquation(eq1)}, ${x} = ${q} × ${z}.`,
      `From ${formatEquation(eq2)}, ${y} = ${z} + ${d}.`,
      `Substitute into A + B + C = ${total}: ${q} × ${z} + ${z} + ${d} + ${z} = ${total}, so ${q + 2} × ${z} = ${total - d} and ${z} = ${zVal}.`,
      `Then ${x} = ${xVal} and ${y} = ${yVal}. Therefore, ${askVar} = ${targetVal}.`,
    ];

    return {
      ruleFamily: "medium-quotient-offset-sum",
      category: "multi_operation",
      variables: ["A", "B", "C"],
      equations,
      targetExpr: v(askVar),
      assignment: { A: map.A, B: map.B, C: map.C },
      correctValue: targetVal,
      distractors: clampedDistractors(
        [xVal, yVal, zVal, targetVal + 2, targetVal - 2, targetVal + 1],
        targetVal
      ),
      domainNote: DOMAIN_NOTE,
      positiveIntegersOnly: true,
      steps,
    };
  },
};

const mediumThreeVarProductChainRule: MathRuleTemplate = {
  family: "medium-three-var-product-chain",
  category: "arithmetic_relationships",
  difficulties: ["medium"],
  build() {
    // x + x = y (or k * x = y), x * y = k * x^2 (unique for x in 1..20!), y + z = sum
    const [x, y, z] = shuffleCopy(["A", "B", "C"] as const);
    const k = pick([2, 3] as const);
    const xVal = randInt(2, Math.floor(20 / k));
    const yVal = k * xVal;
    const zVal = randInt(2, 18);

    const eq1: MathEquation =
      k === 2
        ? { lhs: add(v(x), v(x)), rhs: v(y) }
        : { lhs: mul(c(k), v(x)), rhs: v(y) };
    const eq2: MathEquation = {
      lhs: mul(v(x), v(y)),
      rhs: c(xVal * yVal),
    };
    const sumYZ = yVal + zVal;
    const eq3: MathEquation = {
      lhs: add(v(y), v(z)),
      rhs: c(sumYZ),
    };

    const askVar = z;
    const map: Record<string, number> = { [x]: xVal, [y]: yVal, [z]: zVal };
    const equations = shuffleCopy([eq1, eq2, eq3]);
    const steps = [
      `From ${formatEquation(eq1)}, ${y} = ${k} × ${x}.`,
      `Substitute into ${formatEquation(eq2)}: ${k} × ${x} × ${x} = ${xVal * yVal}, so ${x} × ${x} = ${xVal * xVal}. Since all letters are positive integers (1–20), ${x} = ${xVal}.`,
      `Then ${y} = ${k} × ${xVal} = ${yVal}.`,
      `Finally, from ${formatEquation(eq3)}, ${yVal} + ${z} = ${sumYZ}, so ${z} = ${zVal}.`,
    ];

    return {
      ruleFamily: "medium-three-var-product-chain",
      category: "arithmetic_relationships",
      variables: ["A", "B", "C"],
      equations,
      targetExpr: v(askVar),
      assignment: { A: map.A, B: map.B, C: map.C },
      correctValue: zVal,
      distractors: clampedDistractors(
        [xVal, yVal, zVal + 1, zVal - 1, zVal + 2, sumYZ],
        zVal
      ),
      domainNote: DOMAIN_NOTE,
      positiveIntegersOnly: true,
      steps,
    };
  },
};

const mediumLinkedBalanceThreeRule: MathRuleTemplate = {
  family: "medium-linked-balance-three",
  category: "system_of_equations",
  difficulties: ["medium"],
  build() {
    // System: A - B + C = r1, k * C = A, B + C = r2
    const [x, y, z] = shuffleCopy(["A", "B", "C"] as const);
    const k = pick([2, 3, 4] as const);
    const zVal = randInt(2, Math.floor(20 / k));
    const xVal = k * zVal;
    const yVal = randInt(3, 18);

    const r1 = xVal - yVal + zVal;
    const r2 = yVal + zVal;

    const eq1: MathEquation = {
      lhs: add(sub(v(x), v(y)), v(z)),
      rhs: c(r1),
    };
    const eq2: MathEquation = {
      lhs: mul(c(k), v(z)),
      rhs: v(x),
    };
    const eq3: MathEquation = {
      lhs: add(v(y), v(z)),
      rhs: c(r2),
    };

    const askVar = pick(["A", "B", "C"] as const);
    const map: Record<string, number> = { [x]: xVal, [y]: yVal, [z]: zVal };
    const targetVal = map[askVar];
    const equations = shuffleCopy([eq1, eq2, eq3]);

    const steps = [
      `Add ${formatEquation(eq1)} and ${formatEquation(eq3)}: (${x} − ${y} + ${z}) + (${y} + ${z}) = ${r1 + r2}, which simplifies to ${x} + 2 × ${z} = ${r1 + r2}.`,
      `Substitute ${x} = ${k} × ${z} from ${formatEquation(eq2)}: ${k + 2} × ${z} = ${r1 + r2}, so ${z} = ${zVal}.`,
      `Then ${x} = ${k} × ${zVal} = ${xVal} and ${y} = ${r2} − ${zVal} = ${yVal}. Therefore, ${askVar} = ${targetVal}.`,
    ];

    return {
      ruleFamily: "medium-linked-balance-three",
      category: "system_of_equations",
      variables: ["A", "B", "C"],
      equations,
      targetExpr: v(askVar),
      assignment: { A: map.A, B: map.B, C: map.C },
      correctValue: targetVal,
      distractors: clampedDistractors(
        [xVal, yVal, zVal, targetVal + 1, targetVal - 1, targetVal + 3],
        targetVal
      ),
      domainNote: DOMAIN_NOTE,
      positiveIntegersOnly: true,
      steps,
    };
  },
};

// ===========================================================================
// HARD: 4 variables (A, B, C, D in 1..20), 4 equations
// Matches PDF pp. 19 & 22 Exercises 5–6
// ===========================================================================

const hardFourVarAnchorSubstitutionRule: MathRuleTemplate = {
  family: "hard-four-var-anchor-substitution",
  category: "system_of_equations",
  difficulties: ["hard"],
  build() {
    // PDF Ex. 5 style:
    // A - B + C - D = r1
    // p * anchor = V1
    // q * anchor = V2
    // k * D = anchor + V1   (so all 4 vars simplify cleanly into equation 1!)
    const [a, b, cVar, d] = shuffleCopy(["A", "B", "C", "D"] as const);
    const p = pick([2, 3] as const);
    const q = p === 2 ? 3 : 4;
    const k = pick([2, 3, 4] as const);

    const anchorVal = randInt(2, Math.floor(20 / q));
    const v1Val = p * anchorVal;
    const v2Val = q * anchorVal;
    const sumForD = anchorVal + v1Val;
    if (sumForD % k !== 0 || v1Val > 20 || v2Val > 20) {
      // Deterministic safe fallback scaling via anchor divisible by k
      const mult = k;
      const bVal = mult * randInt(1, Math.floor(20 / (q * mult)));
      const finalB = Math.max(2, bVal);
      const safeP = 2;
      const safeQ = 3;
      const safeK = 3;
      // If safeB is odd/even, scale cleanly: 1*B + 2*B = 3*B so divisible by 3!
      const cVal = safeP * finalB;
      const aVal = safeQ * finalB;
      const dVal = (finalB + cVal) / safeK;
      if (aVal <= 20 && cVal <= 20 && dVal >= 1 && dVal <= 20) {
        return buildEx5Output(a, b, cVar, d, aVal, finalB, cVal, dVal, safeP, safeQ, safeK);
      }
      return buildEx5Output(a, b, cVar, d, 12, 4, 8, 4, 2, 3, 3);
    }

    const dVal = sumForD / k;
    if (dVal < 1 || dVal > 20) {
      return buildEx5Output(a, b, cVar, d, 12, 4, 8, 4, 2, 3, 3);
    }

    return buildEx5Output(a, b, cVar, d, v2Val, anchorVal, v1Val, dVal, p, q, k);
  },
};

function buildEx5Output(
  a: string,
  b: string,
  cVar: string,
  d: string,
  aVal: number,
  bVal: number,
  cVal: number,
  dVal: number,
  p: number,
  q: number,
  k: number
): GeneratedMathRuleOutput {
  const balance = aVal - bVal + cVal - dVal;
  const eq1: MathEquation = {
    lhs: sub(add(sub(v(a), v(b)), v(cVar)), v(d)),
    rhs: c(balance),
  };
  const eq2: MathEquation = { lhs: mul(c(p), v(b)), rhs: v(cVar) };
  const eq3: MathEquation = { lhs: mul(c(q), v(b)), rhs: v(a) };
  const eq4: MathEquation = {
    lhs: mul(c(k), v(d)),
    rhs: add(v(b), v(cVar)),
  };

  const askVar = pick(["A", "B", "C", "D"] as const);
  const map: Record<string, number> = {
    [a]: aVal,
    [b]: bVal,
    [cVar]: cVal,
    [d]: dVal,
  };
  const targetVal = map[askVar];
  const dFactorNum = 1 + p;
  const equations = shuffleCopy([eq1, eq2, eq3, eq4]);

  const steps = [
    `From the structural equations: ${cVar} = ${p} × ${b}, ${a} = ${q} × ${b}, and ${k} × ${d} = ${b} + ${p} × ${b} = ${dFactorNum} × ${b} (so ${d} = ${dFactorNum / k} × ${b}).`,
    `Substitute into ${formatEquation(eq1)}: ${q} × ${b} − ${b} + ${p} × ${b} − ${
      dFactorNum / k === 1 ? b : `${dFactorNum / k} × ${b}`
    } = ${balance}, which gives ${q - 1 + p - dFactorNum / k} × ${b} = ${balance}, so ${b} = ${bVal}.`,
    `Back-substitute to find ${a} = ${aVal}, ${cVar} = ${cVal}, and ${d} = ${dVal}. Therefore, ${askVar} = ${targetVal}.`,
  ];

  return {
    ruleFamily: "hard-four-var-anchor-substitution",
    category: "system_of_equations",
    variables: ["A", "B", "C", "D"],
    equations,
    targetExpr: v(askVar),
    assignment: { A: map.A, B: map.B, C: map.C, D: map.D },
    correctValue: targetVal,
    distractors: clampedDistractors(
      [aVal, bVal, cVal, dVal, targetVal + 1, targetVal - 1],
      targetVal
    ),
    domainNote: DOMAIN_NOTE,
    positiveIntegersOnly: true,
    steps,
  };
}

const hardFourVarQuotientCascadeRule: MathRuleTemplate = {
  family: "hard-four-var-quotient-cascade",
  category: "multi_operation",
  difficulties: ["hard"],
  build() {
    // PDF Ex. 6 style:
    // 2 * B = A - C
    // C ÷ k = D
    // A - m1 = C + m2   (=> A - C = m1 + m2 = 2 * B)
    // B + n * D = A - diff
    const [a, b, cVar, d] = shuffleCopy(["A", "B", "C", "D"] as const);
    const k = pick([2, 3, 4] as const);
    const dVal = randInt(2, Math.floor(14 / k));
    const cVal = k * dVal;
    const bVal = randInt(2, Math.min(8, Math.floor((20 - cVal) / 2)));
    const gap = 2 * bVal; // A - C = 2 * B
    const aVal = cVal + gap;

    const m1 = randInt(1, Math.max(1, gap - 1));
    const m2 = gap - m1;
    const nCoef = pick([1, 2] as const);
    const diff = aVal - (bVal + nCoef * dVal);
    if (diff <= 0 || aVal > 20) {
      return buildEx6Fallback(a, b, cVar, d);
    }

    const eq1: MathEquation = {
      lhs: mul(c(2), v(b)),
      rhs: sub(v(a), v(cVar)),
    };
    const eq2: MathEquation = {
      lhs: div(v(cVar), c(k)),
      rhs: v(d),
    };
    const eq3: MathEquation = {
      lhs: sub(v(a), c(m1)),
      rhs: add(v(cVar), c(m2)),
    };
    const eq4: MathEquation = {
      lhs: add(v(b), nCoef === 1 ? v(d) : mul(c(nCoef), v(d))),
      rhs: sub(v(a), c(diff)),
    };

    const askVar = pick(["A", "B", "C", "D"] as const);
    const map: Record<string, number> = {
      [a]: aVal,
      [b]: bVal,
      [cVar]: cVal,
      [d]: dVal,
    };
    const targetVal = map[askVar];
    const equations = shuffleCopy([eq1, eq2, eq3, eq4]);

    const steps = [
      `From ${formatEquation(eq3)}, ${a} − ${cVar} = ${m1} + ${m2} = ${gap}.`,
      `Substitute ${a} − ${cVar} = ${gap} into ${formatEquation(eq1)}: 2 × ${b} = ${gap}, so ${b} = ${bVal}.`,
      `From ${formatEquation(eq2)}, ${cVar} = ${k} × ${d}, so ${a} = ${k} × ${d} + ${gap}.`,
      `Substitute into ${formatEquation(eq4)}: ${bVal} + ${
        nCoef === 1 ? d : `${nCoef} × ${d}`
      } = ${k} × ${d} + ${gap} − ${diff}, giving ${k - nCoef} × ${d} = ${
        bVal - gap + diff
      }, so ${d} = ${dVal}, ${cVar} = ${cVal}, and ${a} = ${aVal}. Therefore, ${askVar} = ${targetVal}.`,
    ];

    return {
      ruleFamily: "hard-four-var-quotient-cascade",
      category: "multi_operation",
      variables: ["A", "B", "C", "D"],
      equations,
      targetExpr: v(askVar),
      assignment: { A: map.A, B: map.B, C: map.C, D: map.D },
      correctValue: targetVal,
      distractors: clampedDistractors(
        [aVal, bVal, cVal, dVal, targetVal + 1, targetVal - 1],
        targetVal
      ),
      domainNote: DOMAIN_NOTE,
      positiveIntegersOnly: true,
      steps,
    };
  },
};

function buildEx6Fallback(
  a: string,
  b: string,
  cVar: string,
  d: string
): GeneratedMathRuleOutput {
  const aVal = 17;
  const bVal = 4;
  const cVal = 9;
  const dVal = 3;
  const eq1: MathEquation = { lhs: mul(c(2), v(b)), rhs: sub(v(a), v(cVar)) };
  const eq2: MathEquation = { lhs: div(v(cVar), c(3)), rhs: v(d) };
  const eq3: MathEquation = { lhs: sub(v(a), c(3)), rhs: add(v(cVar), c(5)) };
  const eq4: MathEquation = {
    lhs: add(v(b), mul(c(2), v(d))),
    rhs: sub(v(a), c(7)),
  };
  const askVar = pick(["A", "B", "C", "D"] as const);
  const map: Record<string, number> = { [a]: aVal, [b]: bVal, [cVar]: cVal, [d]: dVal };
  const targetVal = map[askVar];
  return {
    ruleFamily: "hard-four-var-quotient-cascade",
    category: "multi_operation",
    variables: ["A", "B", "C", "D"],
    equations: shuffleCopy([eq1, eq2, eq3, eq4]),
    targetExpr: v(askVar),
    assignment: { A: map.A, B: map.B, C: map.C, D: map.D },
    correctValue: targetVal,
    distractors: clampedDistractors([17, 4, 9, 3, 10, 6], targetVal),
    domainNote: DOMAIN_NOTE,
    positiveIntegersOnly: true,
    steps: [
      `From ${formatEquation(eq3)}, ${a} − ${cVar} = 8.`,
      `Substitute into ${formatEquation(eq1)}: 2 × ${b} = 8, so ${b} = 4.`,
      `From ${formatEquation(eq2)}, ${cVar} = 3 × ${d}, and ${a} = 3 × ${d} + 8.`,
      `Substitute into ${formatEquation(eq4)}: 4 + 2 × ${d} = 3 × ${d} + 8 − 7, so ${d} = 3, ${cVar} = 9, ${a} = 17. Therefore, ${askVar} = ${targetVal}.`,
    ],
  };
}

const hardFourVarPairwiseChainRule: MathRuleTemplate = {
  family: "hard-four-var-pairwise-chain",
  category: "substitution",
  difficulties: ["hard"],
  build() {
    // 4 equations in A, B, C, D:
    // A + B + C + D = total
    // A ÷ k1 = D (so A = k1 * D)
    // B - C = diff
    // C + offset = k2 * D (or C - offset = k2 * D)
    const [a, b, cVar, d] = shuffleCopy(["A", "B", "C", "D"] as const);
    const k1 = pick([2, 3, 4] as const);
    const k2 = pick([1, 2, 3] as const);
    const dVal = randInt(2, Math.floor(20 / Math.max(k1, k2)));
    const aVal = k1 * dVal;
    const offset = randInt(1, 4);
    const cVal = k2 * dVal + offset;
    const diff = randInt(1, 4);
    const bVal = cVal + diff;

    if (bVal > 20 || cVal > 20) {
      return hardFourVarPairwiseChainRule.build("hard");
    }

    const total = aVal + bVal + cVal + dVal;
    const eq1: MathEquation = {
      lhs: add(add(v("A"), v("B")), add(v("C"), v("D"))),
      rhs: c(total),
    };
    const eq2: MathEquation = { lhs: div(v(a), c(k1)), rhs: v(d) };
    const eq3: MathEquation = { lhs: sub(v(b), v(cVar)), rhs: c(diff) };
    const eq4: MathEquation = {
      lhs: sub(v(cVar), c(offset)),
      rhs: k2 === 1 ? v(d) : mul(c(k2), v(d)),
    };

    const askVar = pick(["A", "B", "C", "D"] as const);
    const map: Record<string, number> = { [a]: aVal, [b]: bVal, [cVar]: cVal, [d]: dVal };
    const targetVal = map[askVar];
    const equations = shuffleCopy([eq1, eq2, eq3, eq4]);

    const coeffSum = k1 + 2 * k2 + 1;
    const constSum = 2 * offset + diff;

    const steps = [
      `Express each variable in terms of ${d}: ${a} = ${k1} × ${d}, ${cVar} = ${
        k2 === 1 ? d : `${k2} × ${d}`
      } + ${offset}, and ${b} = ${cVar} + ${diff} = ${
        k2 === 1 ? d : `${k2} × ${d}`
      } + ${offset + diff}.`,
      `Substitute into A + B + C + D = ${total}: ${coeffSum} × ${d} + ${constSum} = ${total}, so ${coeffSum} × ${d} = ${total - constSum} and ${d} = ${dVal}.`,
      `Then ${a} = ${aVal}, ${cVar} = ${cVal}, and ${b} = ${bVal}. Therefore, ${askVar} = ${targetVal}.`,
    ];

    return {
      ruleFamily: "hard-four-var-pairwise-chain",
      category: "substitution",
      variables: ["A", "B", "C", "D"],
      equations,
      targetExpr: v(askVar),
      assignment: { A: map.A, B: map.B, C: map.C, D: map.D },
      correctValue: targetVal,
      distractors: clampedDistractors(
        [aVal, bVal, cVal, dVal, targetVal + 1, targetVal - 2],
        targetVal
      ),
      domainNote: DOMAIN_NOTE,
      positiveIntegersOnly: true,
      steps,
    };
  },
};

const hardFourVarProductBridgeRule: MathRuleTemplate = {
  family: "hard-four-var-product-bridge",
  category: "arithmetic_relationships",
  difficulties: ["hard"],
  build() {
    // 4 variables A, B, C, D in 1..20 using explicit product + linear relations:
    // k * D = A
    // A × D = k * D^2  (strictly unique over 1..20!)
    // B = A + m
    // C + D = B + n  (or A + C = B + D + offset)
    const [a, b, cVar, d] = shuffleCopy(["A", "B", "C", "D"] as const);
    const k = pick([2, 3, 4] as const);
    const dVal = randInt(2, Math.floor(20 / k));
    const aVal = k * dVal;
    const m = randInt(1, Math.min(6, 20 - aVal));
    const bVal = aVal + m;
    const cVal = randInt(2, 18);

    const eq1: MathEquation = { lhs: mul(c(k), v(d)), rhs: v(a) };
    const eq2: MathEquation = { lhs: mul(v(a), v(d)), rhs: c(aVal * dVal) };
    const eq3: MathEquation = { lhs: sub(v(b), v(a)), rhs: c(m) };
    const eq4: MathEquation = {
      lhs: add(v(cVar), v(d)),
      rhs: c(cVal + dVal),
    };

    const askVar = pick([b, cVar] as const);
    const map: Record<string, number> = { [a]: aVal, [b]: bVal, [cVar]: cVal, [d]: dVal };
    const targetVal = map[askVar];
    const equations = shuffleCopy([eq1, eq2, eq3, eq4]);

    const steps = [
      `Substitute ${a} = ${k} × ${d} from ${formatEquation(eq1)} into ${formatEquation(eq2)}: ${k} × ${d} × ${d} = ${aVal * dVal}, so ${d} × ${d} = ${dVal * dVal} and ${d} = ${dVal}.`,
      `Then ${a} = ${k} × ${dVal} = ${aVal}.`,
      `From ${formatEquation(eq3)}, ${b} = ${aVal} + ${m} = ${bVal}, and from ${formatEquation(eq4)}, ${cVar} = ${cVal + dVal} − ${dVal} = ${cVal}. Therefore, ${askVar} = ${targetVal}.`,
    ];

    return {
      ruleFamily: "hard-four-var-product-bridge",
      category: "arithmetic_relationships",
      variables: ["A", "B", "C", "D"],
      equations,
      targetExpr: v(askVar),
      assignment: { A: map.A, B: map.B, C: map.C, D: map.D },
      correctValue: targetVal,
      distractors: clampedDistractors(
        [aVal, bVal, cVal, dVal, targetVal + 1, targetVal - 1],
        targetVal
      ),
      domainNote: DOMAIN_NOTE,
      positiveIntegersOnly: true,
      steps,
    };
  },
};

export const MATH_RULE_TEMPLATES: readonly MathRuleTemplate[] = [
  // Easy (Low: 2 vars A, B)
  easyRepeatedSumProductRule,
  easyQuotientDifferenceRule,
  easyScalarSumDiffRule,
  easyTwoStepBalanceRule,
  // Medium (3 vars A, B, C)
  mediumRatioSumTripleRule,
  mediumQuotientOffsetSumRule,
  mediumThreeVarProductChainRule,
  mediumLinkedBalanceThreeRule,
  // Hard (4 vars A, B, C, D)
  hardFourVarAnchorSubstitutionRule,
  hardFourVarQuotientCascadeRule,
  hardFourVarPairwiseChainRule,
  hardFourVarProductBridgeRule,
];
