import {
  add,
  c,
  div,
  formatEquation,
  formatExpr,
  linearExpr,
  mul,
  pow2,
  sub,
  term,
  v,
} from "./expr";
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

const VAR_SETS: readonly (readonly [string, string, string])[] = [
  ["x", "y", "z"],
  ["a", "b", "c"],
  ["p", "q", "r"],
  ["m", "n", "k"],
];

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickVars(count: 2 | 3): string[] {
  const triple = pick(VAR_SETS);
  return count === 2 ? [triple[0], triple[1]] : [triple[0], triple[1], triple[2]];
}

// ---------------------------------------------------------------------------
// 1. EASY: TWO-STEP SUBSTITUTION
// ---------------------------------------------------------------------------
const twoStepSubstitutionRule: MathRuleTemplate = {
  family: "two-step-substitution",
  category: "substitution",
  difficulties: ["easy"],
  build() {
    const [x, y] = pickVars(2);
    const xVal = randInt(3, 12);
    const yVal = randInt(3, 14);
    const k1 = pick([2, 3, 4]);
    const offset = randInt(2, 9);
    const addOffset = Math.random() < 0.5;
    const rhs1 = addOffset ? k1 * xVal + offset : k1 * xVal - offset;
    const eq1: MathEquation = {
      lhs: addOffset ? add(term(k1, x), c(offset)) : sub(term(k1, x), c(offset)),
      rhs: c(rhs1),
    };

    const k2 = pick([1, 2, 3]);
    const useSub = Math.random() < 0.45 && k2 * xVal > yVal;
    const rhs2 = useSub ? k2 * xVal - yVal : k2 * xVal + yVal;
    const eq2: MathEquation = {
      lhs: useSub ? sub(term(k2, x), v(y)) : add(term(k2, x), v(y)),
      rhs: c(rhs2),
    };

    const askDiff = Math.random() < 0.35 && xVal !== yVal;
    const targetExpr = askDiff ? add(v(x), v(y)) : v(y);
    const correctValue = askDiff ? xVal + yVal : yVal;

    const k1xVal = k1 * xVal;
    const k2xVal = k2 * xVal;
    const steps = [
      `From the first equation (${formatEquation(eq1)}), ${
        addOffset
          ? `subtract ${offset} from ${rhs1}`
          : `add ${offset} to ${rhs1}`
      } to get ${formatExpr(term(k1, x))} = ${k1xVal}, so ${x} = ${xVal}.`,
      `Substitute ${x} = ${xVal} into ${formatEquation(eq2)}: ${k2xVal} ${
        useSub ? "−" : "+"
      } ${y} = ${rhs2}, which gives ${y} = ${yVal}.`,
      ...(askDiff
        ? [`Therefore, ${x} + ${y} = ${xVal} + ${yVal} = ${correctValue}.`]
        : []),
    ];

    const distractors = [
      xVal,
      yVal + offset,
      yVal - 2,
      k2xVal + rhs2,
      askDiff ? Math.abs(xVal - yVal) : xVal + yVal,
      yVal + 2,
    ];

    return {
      ruleFamily: this.family,
      category: this.category,
      variables: [x, y],
      equations: [eq1, eq2],
      targetExpr,
      assignment: { [x]: xVal, [y]: yVal },
      correctValue,
      distractors,
      domainNote: null,
      positiveIntegersOnly: false,
      steps,
    };
  },
};

// ---------------------------------------------------------------------------
// 2. EASY: SUM & DIFFERENCE
// ---------------------------------------------------------------------------
const sumAndDifferenceRule: MathRuleTemplate = {
  family: "sum-and-difference",
  category: "arithmetic_relationships",
  difficulties: ["easy"],
  build() {
    const [x, y] = pickVars(2);
    const yVal = randInt(3, 14);
    const diff = randInt(2, 12);
    const xVal = yVal + diff;
    const sum = xVal + yVal;

    const eq1: MathEquation = { lhs: add(v(x), v(y)), rhs: c(sum) };
    const eq2: MathEquation = { lhs: sub(v(x), v(y)), rhs: c(diff) };

    const variant = pick(["x", "y", "prod", "2y"] as const);
    let targetExpr: MathExpr = v(x);
    let correctValue = xVal;
    let finalStep = "";

    if (variant === "x") {
      targetExpr = v(x);
      correctValue = xVal;
      finalStep = `Adding both equations gives 2${x} = ${sum} + ${diff} = ${
        sum + diff
      }, so ${x} = ${xVal}.`;
    } else if (variant === "y") {
      targetExpr = v(y);
      correctValue = yVal;
      finalStep = `Subtracting the second equation from the first gives 2${y} = ${sum} − ${diff} = ${
        sum - diff
      }, so ${y} = ${yVal}.`;
    } else if (variant === "2y") {
      targetExpr = term(2, y);
      correctValue = 2 * yVal;
      finalStep = `Subtracting the second equation from the first directly gives 2${y} = ${sum} − ${diff} = ${
        2 * yVal
      }.`;
    } else {
      targetExpr = mul(v(x), v(y));
      correctValue = xVal * yVal;
      finalStep = `Thus ${x} = ${xVal} and ${y} = ${yVal}, so ${x} × ${y} = ${correctValue}.`;
    }

    const steps =
      variant === "x" || variant === "y" || variant === "2y"
        ? [finalStep]
        : [
            `Add the two equations: 2${x} = ${sum + diff}, so ${x} = ${xVal}.`,
            `Substitute ${x} = ${xVal} into ${formatEquation(eq1)}: ${y} = ${sum} − ${xVal} = ${yVal}.`,
            finalStep,
          ];

    const distractors = [
      xVal,
      yVal,
      sum + diff,
      Math.floor(sum / 2),
      variant === "prod" ? xVal * (yVal + 1) : xVal + diff,
      variant === "2y" ? yVal : 2 * yVal,
    ];

    return {
      ruleFamily: this.family,
      category: this.category,
      variables: [x, y],
      equations: [eq1, eq2],
      targetExpr,
      assignment: { [x]: xVal, [y]: yVal },
      correctValue,
      distractors,
      domainNote: null,
      positiveIntegersOnly: false,
      steps,
    };
  },
};

// ---------------------------------------------------------------------------
// 3. EASY: PROPORTIONAL / RATIO PAIR (× and ÷)
// ---------------------------------------------------------------------------
const proportionalRatioRule: MathRuleTemplate = {
  family: "proportional-ratio",
  category: "variable_relationships",
  difficulties: ["easy"],
  build() {
    const [x, y] = pickVars(2);
    const ratio = pick([2, 3, 4, 5]);
    const yVal = randInt(3, 11);
    const xVal = ratio * yVal;

    const useDiv = Math.random() < 0.5;
    const eq1: MathEquation = useDiv
      ? { lhs: div(v(x), v(y)), rhs: c(ratio) }
      : { lhs: v(x), rhs: term(ratio, y) };

    const useSum = Math.random() < 0.55;
    const rhs2 = useSum ? xVal + yVal : xVal - yVal;
    const eq2: MathEquation = {
      lhs: useSum ? add(v(x), v(y)) : sub(v(x), v(y)),
      rhs: c(rhs2),
    };

    const askX = Math.random() < 0.5;
    const targetExpr = askX ? v(x) : useSum ? sub(v(x), v(y)) : add(v(x), v(y));
    const correctValue = askX ? xVal : useSum ? xVal - yVal : xVal + yVal;

    const combinedCoef = useSum ? ratio + 1 : ratio - 1;
    const steps = [
      `From ${formatEquation(eq1)}, we have ${x} = ${ratio}${y}.`,
      `Substitute into ${formatEquation(eq2)}: ${ratio}${y} ${
        useSum ? "+" : "−"
      } ${y} = ${rhs2}, so ${combinedCoef}${y} = ${rhs2} and ${y} = ${yVal}.`,
      `Then ${x} = ${ratio} × ${yVal} = ${xVal}${
        askX
          ? "."
          : `, so ${formatExpr(targetExpr)} = ${correctValue}.`
      }`,
    ];

    const distractors = [
      yVal,
      xVal,
      Math.floor(rhs2 / ratio),
      xVal + yVal,
      xVal - yVal,
      correctValue + ratio,
    ];

    return {
      ruleFamily: this.family,
      category: this.category,
      variables: [x, y],
      equations: [eq1, eq2],
      targetExpr,
      assignment: { [x]: xVal, [y]: yVal },
      correctValue,
      distractors,
      domainNote: null,
      positiveIntegersOnly: false,
      steps,
    };
  },
};

// ---------------------------------------------------------------------------
// 4. EASY: SIMPLE ELIMINATION
// ---------------------------------------------------------------------------
const simpleEliminationRule: MathRuleTemplate = {
  family: "simple-elimination",
  category: "elimination",
  difficulties: ["easy"],
  build() {
    const [x, y] = pickVars(2);
    const xVal = randInt(3, 12);
    const yVal = randInt(2, 11);
    const c1 = pick([2, 3, 4]);
    const c2 = 1;
    const rhs1 = c1 * xVal + yVal;
    const rhs2 = c2 * xVal + yVal;

    const eq1: MathEquation = {
      lhs: linearExpr([
        { coef: c1, name: x },
        { coef: 1, name: y },
      ]),
      rhs: c(rhs1),
    };
    const eq2: MathEquation = {
      lhs: linearExpr([
        { coef: c2, name: x },
        { coef: 1, name: y },
      ]),
      rhs: c(rhs2),
    };

    const targetExpr = pick([v(y), add(v(x), v(y)), term(2, y)] as const);
    const correctValue =
      targetExpr.kind === "var"
        ? yVal
        : targetExpr.kind === "add"
        ? xVal + yVal
        : 2 * yVal;

    const diffCoef = c1 - c2;
    const diffRhs = rhs1 - rhs2;
    const steps = [
      `Subtract ${formatEquation(eq2)} from ${formatEquation(eq1)} to eliminate ${y}: ${
        diffCoef === 1 ? x : `${diffCoef}${x}`
      } = ${diffRhs}, giving ${x} = ${xVal}.`,
      `Substitute ${x} = ${xVal} into ${formatEquation(eq2)}: ${y} = ${rhs2} − ${xVal} = ${yVal}.`,
      ...(targetExpr.kind !== "var"
        ? [`Evaluate ${formatExpr(targetExpr)} = ${correctValue}.`]
        : []),
    ];

    const distractors = [
      xVal,
      yVal,
      diffRhs,
      xVal + yVal,
      Math.abs(xVal - yVal),
      correctValue + 2,
    ];

    return {
      ruleFamily: this.family,
      category: this.category,
      variables: [x, y],
      equations: [eq1, eq2],
      targetExpr,
      assignment: { [x]: xVal, [y]: yVal },
      correctValue,
      distractors,
      domainNote: null,
      positiveIntegersOnly: false,
      steps,
    };
  },
};

// ---------------------------------------------------------------------------
// 5. MEDIUM: WEIGHTED 2x2 ELIMINATION
// ---------------------------------------------------------------------------
const weightedEliminationRule: MathRuleTemplate = {
  family: "weighted-elimination-2x2",
  category: "elimination",
  difficulties: ["medium"],
  build() {
    const [x, y] = pickVars(2);
    const xVal = randInt(2, 11);
    const yVal = randInt(2, 11);

    const a1 = pick([2, 3, 4]);
    const b1 = pick([2, 3, -2]);
    let a2 = pick([2, 3, 5]);
    let b2 = pick([2, 3, 4, -3]);
    while (a1 * b2 - a2 * b1 === 0 || (a1 === a2 && b1 === b2)) {
      a2 = pick([2, 3, 4, 5]);
      b2 = pick([2, 3, 4, -3]);
    }

    const rhs1 = a1 * xVal + b1 * yVal;
    const rhs2 = a2 * xVal + b2 * yVal;

    const eq1: MathEquation = {
      lhs: linearExpr([
        { coef: a1, name: x },
        { coef: b1, name: y },
      ]),
      rhs: c(rhs1),
    };
    const eq2: MathEquation = {
      lhs: linearExpr([
        { coef: a2, name: x },
        { coef: b2, name: y },
      ]),
      rhs: c(rhs2),
    };

    const targets: { expr: MathExpr; val: number }[] = [
      { expr: add(v(x), v(y)), val: xVal + yVal },
      { expr: sub(term(2, x), v(y)), val: 2 * xVal - yVal },
      { expr: mul(v(x), v(y)), val: xVal * yVal },
      { expr: sub(term(3, y), v(x)), val: 3 * yVal - xVal },
    ];
    const chosen = pick(targets);

    const steps = [
      `Multiply the first equation by ${Math.abs(a2)} and the second by ${Math.abs(
        a1
      )} to match the ${x} coefficients (${a1 * a2}${x}).`,
      `Eliminating ${x} yields ${y} = ${yVal}; substituting back gives ${x} = ${xVal}.`,
      `Compute ${formatExpr(chosen.expr)} = ${chosen.val}.`,
    ];

    const distractors = [
      xVal,
      yVal,
      xVal + yVal,
      xVal - yVal,
      2 * xVal + yVal,
      chosen.val + 3,
      chosen.val - 2,
    ];

    return {
      ruleFamily: this.family,
      category: this.category,
      variables: [x, y],
      equations: [eq1, eq2],
      targetExpr: chosen.expr,
      assignment: { [x]: xVal, [y]: yVal },
      correctValue: chosen.val,
      distractors,
      domainNote: null,
      positiveIntegersOnly: false,
      steps,
    };
  },
};

// ---------------------------------------------------------------------------
// 6. MEDIUM: THREE-VARIABLE SUBSTITUTION CHAIN
// ---------------------------------------------------------------------------
const threeVariableChainRule: MathRuleTemplate = {
  family: "three-variable-chain",
  category: "multi_step_deduction",
  difficulties: ["medium"],
  build() {
    const [a, b, z] = pickVars(3);
    const zVal = randInt(2, 9);
    const mult = pick([2, 3]);
    const bVal = mult * zVal;
    const aVal = zVal + randInt(3, 10);

    const eq1: MathEquation = {
      lhs: add(v(a), v(b)),
      rhs: c(aVal + bVal),
    };
    const eq2: MathEquation =
      Math.random() < 0.5
        ? { lhs: v(b), rhs: term(mult, z) }
        : { lhs: div(v(b), v(z)), rhs: c(mult) };
    const eq3: MathEquation = {
      lhs: sub(v(a), v(z)),
      rhs: c(aVal - zVal),
    };

    const targets: { expr: MathExpr; val: number }[] = [
      { expr: add(add(v(a), v(b)), v(z)), val: aVal + bVal + zVal },
      { expr: sub(v(b), v(a)), val: bVal - aVal },
      { expr: add(term(2, a), v(z)), val: 2 * aVal + zVal },
    ];
    const chosen = pick(targets);

    const steps = [
      `From ${formatEquation(eq2)}, substitute ${b} = ${mult}${z} into ${formatEquation(
        eq1
      )} to get ${a} + ${mult}${z} = ${aVal + bVal}.`,
      `Subtract ${formatEquation(eq3)} (${a} − ${z} = ${aVal - zVal}) to obtain ${
        mult + 1
      }${z} = ${aVal + bVal - (aVal - zVal)}, so ${z} = ${zVal}.`,
      `Hence ${b} = ${bVal} and ${a} = ${aVal}, giving ${formatExpr(chosen.expr)} = ${
        chosen.val
      }.`,
    ];

    const distractors = [
      aVal,
      bVal,
      zVal,
      aVal + bVal,
      chosen.val + zVal,
      chosen.val - 2,
      aVal + bVal - zVal,
    ];

    return {
      ruleFamily: this.family,
      category: this.category,
      variables: [a, b, z],
      equations: [eq1, eq2, eq3],
      targetExpr: chosen.expr,
      assignment: { [a]: aVal, [b]: bVal, [z]: zVal },
      correctValue: chosen.val,
      distractors,
      domainNote: null,
      positiveIntegersOnly: false,
      steps,
    };
  },
};

// ---------------------------------------------------------------------------
// 7. MEDIUM: PAIRWISE CYCLIC SUMS
// ---------------------------------------------------------------------------
const pairwiseCyclicSumsRule: MathRuleTemplate = {
  family: "pairwise-cyclic-sums",
  category: "system_of_equations",
  difficulties: ["medium"],
  build() {
    const [x, y, z] = pickVars(3);
    const xVal = randInt(3, 13);
    let yVal = randInt(4, 14);
    let zVal = randInt(5, 16);
    while (yVal === xVal) yVal++;
    while (zVal === xVal || zVal === yVal) zVal++;

    const s1 = xVal + yVal;
    const s2 = yVal + zVal;
    const s3 = xVal + zVal;

    const eq1: MathEquation = { lhs: add(v(x), v(y)), rhs: c(s1) };
    const eq2: MathEquation = { lhs: add(v(y), v(z)), rhs: c(s2) };
    const eq3: MathEquation = { lhs: add(v(x), v(z)), rhs: c(s3) };

    const total = xVal + yVal + zVal;
    const targets: { expr: MathExpr; val: number }[] = [
      { expr: add(add(v(x), v(y)), v(z)), val: total },
      { expr: sub(v(z), v(x)), val: zVal - xVal },
      { expr: add(term(2, y), v(x)), val: 2 * yVal + xVal },
      { expr: mul(v(x), v(z)), val: xVal * zVal },
    ];
    const chosen = pick(targets);

    const steps = [
      `Add all three equations: 2(${x} + ${y} + ${z}) = ${s1} + ${s2} + ${s3} = ${
        2 * total
      }, so ${x} + ${y} + ${z} = ${total}.`,
      `Subtracting each pair equation gives ${x} = ${total} − ${s2} = ${xVal}, ${y} = ${total} − ${s3} = ${yVal}, and ${z} = ${total} − ${s1} = ${zVal}.`,
      `Therefore, ${formatExpr(chosen.expr)} = ${chosen.val}.`,
    ];

    const distractors = [
      2 * total,
      total,
      xVal + yVal,
      zVal,
      xVal - zVal,
      chosen.val + 2,
      chosen.val - 3,
    ];

    return {
      ruleFamily: this.family,
      category: this.category,
      variables: [x, y, z],
      equations: [eq1, eq2, eq3],
      targetExpr: chosen.expr,
      assignment: { [x]: xVal, [y]: yVal, [z]: zVal },
      correctValue: chosen.val,
      distractors,
      domainNote: null,
      positiveIntegersOnly: false,
      steps,
    };
  },
};

// ---------------------------------------------------------------------------
// 8. MEDIUM: LINEAR COMBINATION SHORTCUT (STRUCTURAL RELATIONSHIP)
// ---------------------------------------------------------------------------
const linearCombinationRule: MathRuleTemplate = {
  family: "linear-combination-shortcut",
  category: "variable_relationships",
  difficulties: ["medium"],
  build() {
    const [x, y, z] = pickVars(3);
    const xVal = randInt(3, 12);
    const yVal = randInt(3, 12);
    const zVal = randInt(2, 9);

    const useUnderdetermined3 = Math.random() < 0.45;
    if (useUnderdetermined3) {
      // x + 2y + z = r1 and 2x + y - z = r2 -> sum is 3(x + y) -> find x + y or 2(x + y)
      const r1 = xVal + 2 * yVal + zVal;
      const r2 = 2 * xVal + yVal - zVal;
      const eq1: MathEquation = {
        lhs: linearExpr([
          { coef: 1, name: x },
          { coef: 2, name: y },
          { coef: 1, name: z },
        ]),
        rhs: c(r1),
      };
      const eq2: MathEquation = {
        lhs: linearExpr([
          { coef: 2, name: x },
          { coef: 1, name: y },
          { coef: -1, name: z },
        ]),
        rhs: c(r2),
      };
      const mult = pick([1, 2]);
      const targetExpr =
        mult === 1 ? add(v(x), v(y)) : add(term(2, x), term(2, y));
      const correctValue = mult * (xVal + yVal);
      const sumRhs = r1 + r2;

      const steps = [
        `Add both equations directly to eliminate ${z}: 3${x} + 3${y} = ${r1} + ${r2} = ${sumRhs}.`,
        `Divide by 3: ${x} + ${y} = ${xVal + yVal}.`,
        ...(mult === 2
          ? [`Multiply by 2: 2${x} + 2${y} = ${correctValue}.`]
          : []),
      ];

      const distractors = [
        sumRhs,
        xVal + yVal,
        Math.abs(r1 - r2),
        correctValue + 3,
        correctValue - 2,
        2 * (xVal + yVal),
      ];

      return {
        ruleFamily: this.family,
        category: this.category,
        variables: [x, y, z],
        equations: [eq1, eq2],
        targetExpr,
        assignment: { [x]: xVal, [y]: yVal, [z]: zVal },
        correctValue,
        distractors,
        domainNote: null,
        positiveIntegersOnly: false,
        steps,
      };
    }

    // Symmetric coefficients: a*x + b*y = r1, b*x + a*y = r2 -> find x + y or 3(x + y)
    const a = pick([2, 3, 4]);
    const b = pick([5, 6, 7].filter((n) => n !== a));
    const r1 = a * xVal + b * yVal;
    const r2 = b * xVal + a * yVal;
    const eq1: MathEquation = {
      lhs: linearExpr([
        { coef: a, name: x },
        { coef: b, name: y },
      ]),
      rhs: c(r1),
    };
    const eq2: MathEquation = {
      lhs: linearExpr([
        { coef: b, name: x },
        { coef: a, name: y },
      ]),
      rhs: c(r2),
    };

    const askScaled = Math.random() < 0.45;
    const scale = askScaled ? pick([2, 3]) : 1;
    const targetExpr =
      scale === 1 ? add(v(x), v(y)) : add(term(scale, x), term(scale, y));
    const correctValue = scale * (xVal + yVal);
    const totalCoef = a + b;

    const steps = [
      `Add both equations: ${totalCoef}${x} + ${totalCoef}${y} = ${r1 + r2}.`,
      `Divide by ${totalCoef}: ${x} + ${y} = ${xVal + yVal}.`,
      ...(scale > 1
        ? [`Multiply by ${scale}: ${formatExpr(targetExpr)} = ${correctValue}.`]
        : []),
    ];

    const distractors = [
      xVal + yVal,
      r1 + r2,
      Math.abs(xVal - yVal),
      correctValue + scale,
      correctValue - 2,
      2 * (xVal + yVal),
    ];

    return {
      ruleFamily: this.family,
      category: this.category,
      variables: [x, y],
      equations: [eq1, eq2],
      targetExpr,
      assignment: { [x]: xVal, [y]: yVal },
      correctValue,
      distractors,
      domainNote: null,
      positiveIntegersOnly: false,
      steps,
    };
  },
};

// ---------------------------------------------------------------------------
// 9. HARD: FULL 3x3 LINEAR SYSTEM WITH MIXED COEFFICIENTS
// ---------------------------------------------------------------------------
const threeVarSystemRule: MathRuleTemplate = {
  family: "three-var-system",
  category: "system_of_equations",
  difficulties: ["hard"],
  build() {
    const [x, y, z] = pickVars(3);
    const xVal = randInt(2, 9);
    const yVal = randInt(-4, 9);
    const zVal = randInt(2, 9);

    // Invertible 3x3 template families with determinant != 0
    const templates = [
      [
        [2, 1, -1],
        [1, 2, 1],
        [3, -1, 2],
      ],
      [
        [1, 2, -1],
        [2, -1, 3],
        [3, 1, 1],
      ],
      [
        [2, -1, 1],
        [1, 3, -2],
        [3, 1, 2],
      ],
    ] as const;

    const coeffs = pick(templates);
    const equations: MathEquation[] = coeffs.map(([a, b, k]) => ({
      lhs: linearExpr([
        { coef: a, name: x },
        { coef: b, name: y },
        { coef: k, name: z },
      ]),
      rhs: c(a * xVal + b * yVal + k * zVal),
    }));

    const targets: { expr: MathExpr; val: number }[] = [
      { expr: sub(mul(v(x), v(z)), v(y)), val: xVal * zVal - yVal },
      { expr: add(sub(term(2, x), v(y)), term(3, z)), val: 2 * xVal - yVal + 3 * zVal },
      { expr: mul(add(v(x), v(y)), v(z)), val: (xVal + yVal) * zVal },
    ];
    const chosen = pick(targets);

    const steps = [
      `Eliminate ${z} between pairs of equations (${formatEquation(
        equations[0]
      )}, ${formatEquation(equations[1])}, ${formatEquation(
        equations[2]
      )}) to reduce to a 2-variable system in ${x} and ${y}.`,
      `Solving the reduced system gives ${x} = ${xVal} and ${y} = ${yVal}; substituting back gives ${z} = ${zVal}.`,
      `Evaluate ${formatExpr(chosen.expr)} = ${chosen.val}.`,
    ];

    const distractors = [
      xVal + yVal + zVal,
      xVal * zVal + yVal,
      chosen.val + 2,
      chosen.val - 3,
      2 * xVal + yVal + zVal,
      -chosen.val === chosen.val ? chosen.val + 5 : -chosen.val,
    ];

    return {
      ruleFamily: this.family,
      category: this.category,
      variables: [x, y, z],
      equations,
      targetExpr: chosen.expr,
      assignment: { [x]: xVal, [y]: yVal, [z]: zVal },
      correctValue: chosen.val,
      distractors,
      domainNote: null,
      positiveIntegersOnly: false,
      steps,
    };
  },
};

// ---------------------------------------------------------------------------
// 10. HARD: DIFFERENCE OF SQUARES / FACTORED COUPLED SYSTEM
// ---------------------------------------------------------------------------
const factoredCoupledRule: MathRuleTemplate = {
  family: "difference-of-squares-coupled",
  category: "multi_operation",
  difficulties: ["hard"],
  build() {
    const [x, y, z] = pickVars(3);
    const yVal = randInt(2, 8);
    const diff = randInt(2, 7);
    const xVal = yVal + diff;
    const sum = xVal + yVal;
    const product = sum * diff; // (x + y)(x - y)
    const zVal = randInt(3, 10);
    const k = pick([2, 3]);
    const rhs3 = k * yVal + zVal;

    const useSqDiff = Math.random() < 0.5;
    const eq1: MathEquation = useSqDiff
      ? { lhs: sub(pow2(v(x)), pow2(v(y))), rhs: c(product) }
      : { lhs: mul(add(v(x), v(y)), sub(v(x), v(y))), rhs: c(product) };
    const eq2: MathEquation = { lhs: sub(v(x), v(y)), rhs: c(diff) };
    const eq3: MathEquation = { lhs: add(term(k, y), v(z)), rhs: c(rhs3) };

    const targets: { expr: MathExpr; val: number }[] = [
      { expr: add(v(x), v(z)), val: xVal + zVal },
      { expr: sub(mul(v(x), v(z)), v(y)), val: xVal * zVal - yVal },
      { expr: add(term(2, z), v(x)), val: 2 * zVal + xVal },
    ];
    const chosen = pick(targets);

    const steps = [
      `${
        useSqDiff
          ? `Factor ${x}² − ${y}² = (${x} + ${y})(${x} − ${y}) = ${product}.`
          : `Use the product (${x} + ${y})(${x} − ${y}) = ${product}.`
      } Since ${x} − ${y} = ${diff}, dividing gives ${x} + ${y} = ${product} ÷ ${diff} = ${sum}.`,
      `Combining ${x} + ${y} = ${sum} and ${x} − ${y} = ${diff} yields ${x} = ${xVal} and ${y} = ${yVal}.`,
      `From ${formatEquation(eq3)}, ${k}(${yVal}) + ${z} = ${rhs3}, so ${z} = ${zVal}, giving ${formatExpr(
        chosen.expr
      )} = ${chosen.val}.`,
    ];

    const distractors = [
      sum,
      xVal + yVal + zVal,
      xVal * zVal + yVal,
      chosen.val + diff,
      chosen.val - 2,
      yVal + zVal,
    ];

    return {
      ruleFamily: this.family,
      category: this.category,
      variables: [x, y, z],
      equations: [eq1, eq2, eq3],
      targetExpr: chosen.expr,
      assignment: { [x]: xVal, [y]: yVal, [z]: zVal },
      correctValue: chosen.val,
      distractors,
      domainNote: null,
      positiveIntegersOnly: false,
      steps,
    };
  },
};

// ---------------------------------------------------------------------------
// 11. HARD: POSITIVE PRODUCT & RATIO SYSTEM
// ---------------------------------------------------------------------------
const positiveProductRatioRule: MathRuleTemplate = {
  family: "positive-product-ratio",
  category: "multi_operation",
  difficulties: ["hard"],
  build() {
    const [x, y, z] = pickVars(3);
    const ratio = pick([2, 3, 4]);
    const yVal = randInt(2, 7);
    const xVal = ratio * yVal;
    const zVal = randInt(3, 12);

    const eq1: MathEquation = { lhs: mul(v(x), v(y)), rhs: c(xVal * yVal) };
    const eq2: MathEquation = { lhs: div(v(x), v(y)), rhs: c(ratio) };
    const eq3: MathEquation = {
      lhs: sub(term(2, z), v(y)),
      rhs: c(2 * zVal - yVal),
    };

    const targets: { expr: MathExpr; val: number }[] = [
      { expr: add(v(x), v(z)), val: xVal + zVal },
      { expr: sub(mul(v(y), v(z)), v(x)), val: yVal * zVal - xVal },
      { expr: add(v(x), term(2, z)), val: xVal + 2 * zVal },
    ];
    const chosen = pick(targets);

    const steps = [
      `Multiply ${formatEquation(eq1)} and ${formatEquation(eq2)}: ${x}² = ${
        xVal * yVal
      } × ${ratio} = ${xVal * xVal}. Since variables are positive, ${x} = ${xVal}.`,
      `Then ${y} = ${xVal} ÷ ${ratio} = ${yVal}.`,
      `Substitute ${y} = ${yVal} into ${formatEquation(eq3)}: 2${z} = ${
        2 * zVal
      }, so ${z} = ${zVal}, and ${formatExpr(chosen.expr)} = ${chosen.val}.`,
    ];

    const distractors = [
      yVal + zVal,
      xVal + yVal,
      chosen.val + ratio,
      chosen.val - 2,
      yVal * zVal + xVal,
      xVal * zVal,
    ];

    return {
      ruleFamily: this.family,
      category: this.category,
      variables: [x, y, z],
      equations: [eq1, eq2, eq3],
      targetExpr: chosen.expr,
      assignment: { [x]: xVal, [y]: yVal, [z]: zVal },
      correctValue: chosen.val,
      distractors,
      domainNote: "Assume all variables are positive integers.",
      positiveIntegersOnly: true,
      steps,
    };
  },
};

// ---------------------------------------------------------------------------
// 12. HARD: GROUPED OPERATIONS & DIVISION SYSTEM
// ---------------------------------------------------------------------------
const groupedOperationsRule: MathRuleTemplate = {
  family: "grouped-operations-system",
  category: "multi_step_deduction",
  difficulties: ["hard"],
  build() {
    const [x, y, z] = pickVars(3);
    const d1 = pick([2, 3, 4]);
    const yVal = randInt(2, 8);
    // Guarantee clean integer quotient by constructing x + 2y divisible by d1
    const q1 = randInt(4, 11);
    const xValClean = d1 * q1 - 2 * yVal;
    const zVal = randInt(3, 10);
    const d2 = pick([2, 3]);

    const eq1: MathEquation = {
      lhs: div(add(v(x), term(2, y)), c(d1)),
      rhs: c(q1),
    };
    const eq2: MathEquation = {
      lhs: sub(v(x), v(y)),
      rhs: c(xValClean - yVal),
    };
    const eq3: MathEquation = {
      lhs: mul(add(v(y), v(z)), c(d2)),
      rhs: c((yVal + zVal) * d2),
    };

    const targets: { expr: MathExpr; val: number }[] = [
      { expr: sub(mul(v(x), v(z)), v(y)), val: xValClean * zVal - yVal },
      { expr: add(term(2, x), term(3, z)), val: 2 * xValClean + 3 * zVal },
      { expr: mul(add(v(x), v(z)), v(y)), val: (xValClean + zVal) * yVal },
    ];
    const chosen = pick(targets);

    const rhsSum = d1 * q1;
    const steps = [
      `Multiply ${formatEquation(eq1)} by ${d1}: ${x} + 2${y} = ${rhsSum}.`,
      `Subtract ${formatEquation(eq2)}: 3${y} = ${3 * yVal}, so ${y} = ${yVal} and ${x} = ${xValClean}.`,
      `Divide ${formatEquation(eq3)} by ${d2}: ${y} + ${z} = ${
        yVal + zVal
      }, so ${z} = ${zVal}. Thus ${formatExpr(chosen.expr)} = ${chosen.val}.`,
    ];

    const distractors = [
      xValClean + yVal + zVal,
      chosen.val + d1,
      chosen.val - d2,
      xValClean * zVal + yVal,
      (xValClean + zVal) * d2,
      chosen.val + 4,
    ];

    return {
      ruleFamily: this.family,
      category: this.category,
      variables: [x, y, z],
      equations: [eq1, eq2, eq3],
      targetExpr: chosen.expr,
      assignment: { [x]: xValClean, [y]: yVal, [z]: zVal },
      correctValue: chosen.val,
      distractors,
      domainNote: null,
      positiveIntegersOnly: false,
      steps,
    };
  },
};

export const MATH_RULE_TEMPLATES: readonly MathRuleTemplate[] = [
  twoStepSubstitutionRule,
  sumAndDifferenceRule,
  proportionalRatioRule,
  simpleEliminationRule,
  weightedEliminationRule,
  threeVariableChainRule,
  pairwiseCyclicSumsRule,
  linearCombinationRule,
  threeVarSystemRule,
  factoredCoupledRule,
  positiveProductRatioRule,
  groupedOperationsRule,
];
