import type { MathEquation, MathExpr } from "./types";

export interface Fraction {
  num: number;
  den: number;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x === 0 ? 1 : x;
}

export function frac(num: number, den: number = 1): Fraction {
  if (den === 0) throw new Error("Division by zero in Fraction");
  if (num === 0) return { num: 0, den: 1 };
  const sign = den < 0 ? -1 : 1;
  const n = num * sign;
  const d = Math.abs(den);
  const g = gcd(n, d);
  return { num: n / g, den: d / g };
}

export function fAdd(a: Fraction, b: Fraction): Fraction {
  return frac(a.num * b.den + b.num * a.den, a.den * b.den);
}

export function fSub(a: Fraction, b: Fraction): Fraction {
  return frac(a.num * b.den - b.num * a.den, a.den * b.den);
}

export function fMul(a: Fraction, b: Fraction): Fraction {
  return frac(a.num * b.num, a.den * b.den);
}

export function fDiv(a: Fraction, b: Fraction): Fraction | null {
  if (b.num === 0) return null;
  return frac(a.num * b.den, a.den * b.num);
}

export function fNeg(a: Fraction): Fraction {
  return { num: -a.num, den: a.den };
}

export function fEq(a: Fraction, b: Fraction): boolean {
  return a.num === b.num && a.den === b.den;
}

export function fIsZero(a: Fraction): boolean {
  return a.num === 0;
}

export function evaluateExpr(
  expr: MathExpr,
  env: Record<string, number>
): Fraction | null {
  switch (expr.kind) {
    case "const":
      return frac(expr.value);
    case "var": {
      const val = env[expr.name];
      return val === undefined ? null : frac(val);
    }
    case "neg": {
      const inner = evaluateExpr(expr.expr, env);
      return inner ? fNeg(inner) : null;
    }
    case "add": {
      const l = evaluateExpr(expr.left, env);
      const r = evaluateExpr(expr.right, env);
      return l && r ? fAdd(l, r) : null;
    }
    case "sub": {
      const l = evaluateExpr(expr.left, env);
      const r = evaluateExpr(expr.right, env);
      return l && r ? fSub(l, r) : null;
    }
    case "mul": {
      const l = evaluateExpr(expr.left, env);
      const r = evaluateExpr(expr.right, env);
      return l && r ? fMul(l, r) : null;
    }
    case "div": {
      const l = evaluateExpr(expr.left, env);
      const r = evaluateExpr(expr.right, env);
      return l && r ? fDiv(l, r) : null;
    }
    case "pow2": {
      const inner = evaluateExpr(expr.expr, env);
      return inner ? fMul(inner, inner) : null;
    }
  }
}

interface LinearForm {
  coeffs: Fraction[];
  constant: Fraction;
}

function zeroLinear(n: number): LinearForm {
  return {
    coeffs: Array.from({ length: n }, () => frac(0)),
    constant: frac(0),
  };
}

function extractLinearForm(
  expr: MathExpr,
  varIndex: Map<string, number>
): LinearForm | null {
  const n = varIndex.size;

  switch (expr.kind) {
    case "const": {
      const lf = zeroLinear(n);
      lf.constant = frac(expr.value);
      return lf;
    }
    case "var": {
      const idx = varIndex.get(expr.name);
      if (idx === undefined) return null;
      const lf = zeroLinear(n);
      lf.coeffs[idx] = frac(1);
      return lf;
    }
    case "neg": {
      const inner = extractLinearForm(expr.expr, varIndex);
      if (!inner) return null;
      return {
        coeffs: inner.coeffs.map(fNeg),
        constant: fNeg(inner.constant),
      };
    }
    case "add": {
      const l = extractLinearForm(expr.left, varIndex);
      const r = extractLinearForm(expr.right, varIndex);
      if (!l || !r) return null;
      return {
        coeffs: l.coeffs.map((c, i) => fAdd(c, r.coeffs[i])),
        constant: fAdd(l.constant, r.constant),
      };
    }
    case "sub": {
      const l = extractLinearForm(expr.left, varIndex);
      const r = extractLinearForm(expr.right, varIndex);
      if (!l || !r) return null;
      return {
        coeffs: l.coeffs.map((c, i) => fSub(c, r.coeffs[i])),
        constant: fSub(l.constant, r.constant),
      };
    }
    case "mul": {
      const l = extractLinearForm(expr.left, varIndex);
      const r = extractLinearForm(expr.right, varIndex);
      if (!l || !r) return null;
      const lIsConst = l.coeffs.every(fIsZero);
      const rIsConst = r.coeffs.every(fIsZero);
      if (!lIsConst && !rIsConst) return null;
      if (lIsConst) {
        return {
          coeffs: r.coeffs.map((c) => fMul(l.constant, c)),
          constant: fMul(l.constant, r.constant),
        };
      }
      return {
        coeffs: l.coeffs.map((c) => fMul(r.constant, c)),
        constant: fMul(l.constant, r.constant),
      };
    }
    case "div": {
      const l = extractLinearForm(expr.left, varIndex);
      const r = extractLinearForm(expr.right, varIndex);
      if (!l || !r) return null;
      const rIsConst = r.coeffs.every(fIsZero);
      if (!rIsConst || fIsZero(r.constant)) return null;
      const coeffs: Fraction[] = [];
      for (const c of l.coeffs) {
        const q = fDiv(c, r.constant);
        if (!q) return null;
        coeffs.push(q);
      }
      const constant = fDiv(l.constant, r.constant);
      if (!constant) return null;
      return { coeffs, constant };
    }
    case "pow2":
      return null;
  }
}

function collectExprVars(expr: MathExpr, out: Set<string>): void {
  switch (expr.kind) {
    case "const":
      return;
    case "var":
      out.add(expr.name);
      return;
    case "neg":
    case "pow2":
      collectExprVars(expr.expr, out);
      return;
    case "add":
    case "sub":
    case "mul":
    case "div":
      collectExprVars(expr.left, out);
      collectExprVars(expr.right, out);
      return;
  }
}

export interface VerificationResult {
  valid: boolean;
  method: "linear_rref" | "bounded_nonlinear" | "failed";
  reason?: string;
}

/**
 * Independently verifies that:
 * 1. Every equation is mathematically satisfied by `expectedAssignment` (if provided).
 * 2. The system uniquely determines the value of `targetExpr` as `expectedValue`.
 */
export function verifyQuestionIndependently(params: {
  variables: readonly string[];
  equations: readonly MathEquation[];
  targetExpr: MathExpr;
  expectedValue: number;
  expectedAssignment?: Record<string, number>;
  positiveIntegersOnly: boolean;
}): VerificationResult {
  const {
    variables,
    equations,
    targetExpr,
    expectedValue,
    expectedAssignment,
    positiveIntegersOnly,
  } = params;

  if (!Number.isInteger(expectedValue)) {
    return { valid: false, method: "failed", reason: "Non-integer expected value" };
  }

  // 1. Direct substitution check if expectedAssignment is supplied
  if (expectedAssignment) {
    for (const varName of variables) {
      const val = expectedAssignment[varName];
      if (val === undefined || !Number.isInteger(val)) {
        return { valid: false, method: "failed", reason: `Invalid variable ${varName}` };
      }
      if (positiveIntegersOnly && val <= 0) {
        return {
          valid: false,
          method: "failed",
          reason: `Expected positive integer for ${varName}, got ${val}`,
        };
      }
    }
    for (const eq of equations) {
      const l = evaluateExpr(eq.lhs, expectedAssignment);
      const r = evaluateExpr(eq.rhs, expectedAssignment);
      if (!l || !r || !fEq(l, r)) {
        return { valid: false, method: "failed", reason: "Equation failed substitution" };
      }
    }
    const targetEval = evaluateExpr(targetExpr, expectedAssignment);
    if (!targetEval || !fEq(targetEval, frac(expectedValue))) {
      return { valid: false, method: "failed", reason: "Target evaluation mismatch" };
    }
  }

  // 2. Try Exact Rational Gauss-Jordan RREF
  const varIndex = new Map<string, number>();
  variables.forEach((name, idx) => varIndex.set(name, idx));
  const n = variables.length;

  const matrix: Fraction[][] = [];
  let allLinear = true;

  for (const eq of equations) {
    const l = extractLinearForm(eq.lhs, varIndex);
    const r = extractLinearForm(eq.rhs, varIndex);
    if (!l || !r) {
      allLinear = false;
      break;
    }
    // (l.coeffs - r.coeffs) * x = r.constant - l.constant
    const row: Fraction[] = l.coeffs.map((c, i) => fSub(c, r.coeffs[i]));
    row.push(fSub(r.constant, l.constant));
    matrix.push(row);
  }

  if (allLinear) {
    // Perform Gauss-Jordan RREF
    const m = matrix.length;
    const pivotRowForCol = new Map<number, number>();
    let r = 0;

    for (let col = 0; col < n && r < m; col++) {
      let pivot = -1;
      for (let i = r; i < m; i++) {
        if (!fIsZero(matrix[i][col])) {
          pivot = i;
          break;
        }
      }
      if (pivot === -1) continue;

      [matrix[r], matrix[pivot]] = [matrix[pivot], matrix[r]];
      const divBy = matrix[r][col];
      for (let j = col; j <= n; j++) {
        matrix[r][j] = fDiv(matrix[r][j], divBy)!;
      }

      for (let i = 0; i < m; i++) {
        if (i === r || fIsZero(matrix[i][col])) continue;
        const factor = matrix[i][col];
        for (let j = col; j <= n; j++) {
          matrix[i][j] = fSub(matrix[i][j], fMul(factor, matrix[r][j]));
        }
      }

      pivotRowForCol.set(col, r);
      r++;
    }

    // Check consistency
    for (let i = 0; i < m; i++) {
      const allZeroVars = matrix[i].slice(0, n).every(fIsZero);
      if (allZeroVars && !fIsZero(matrix[i][n])) {
        return { valid: false, method: "failed", reason: "Inconsistent linear system" };
      }
    }

    // Check whether targetExpr is linear
    const targetLinear = extractLinearForm(targetExpr, varIndex);
    if (targetLinear) {
      const rem = [...targetLinear.coeffs];
      let val = targetLinear.constant;

      for (const [col, pRow] of pivotRowForCol.entries()) {
        const weight = rem[col];
        if (!fIsZero(weight)) {
          val = fAdd(val, fMul(weight, matrix[pRow][n]));
          for (let j = 0; j < n; j++) {
            rem[j] = fSub(rem[j], fMul(weight, matrix[pRow][j]));
          }
        }
      }

      const uniquelyDetermined = rem.every(fIsZero);
      if (!uniquelyDetermined) {
        return {
          valid: false,
          method: "failed",
          reason: "Target expression is not uniquely determined by linear system",
        };
      }
      if (!fEq(val, frac(expectedValue))) {
        return {
          valid: false,
          method: "failed",
          reason: `RREF got ${val.num}/${val.den}, expected ${expectedValue}`,
        };
      }
      if (positiveIntegersOnly && pivotRowForCol.size === n) {
        for (let col = 0; col < n; col++) {
          const pRow = pivotRowForCol.get(col)!;
          const v = matrix[pRow][n];
          if (v.den !== 1 || v.num < 1 || v.num > 20) {
            return {
              valid: false,
              method: "failed",
              reason: `Solved ${variables[col]} outside integer range 1..20`,
            };
          }
        }
      }
      return { valid: true, method: "linear_rref" };
    }

    // Nonlinear target on a full-rank linear system (or positive integer domain check)
    if (pivotRowForCol.size === n) {
      const solvedEnv: Record<string, number> = {};
      for (let col = 0; col < n; col++) {
        const pRow = pivotRowForCol.get(col)!;
        const val = matrix[pRow][n];
        if (val.den !== 1) {
          return { valid: false, method: "failed", reason: "Non-integer variable in linear RREF" };
        }
        if (positiveIntegersOnly && (val.num < 1 || val.num > 20)) {
          return { valid: false, method: "failed", reason: `Variable ${variables[col]}=${val.num} outside [1..20]` };
        }
        solvedEnv[variables[col]] = val.num;
      }
      const targetVal = evaluateExpr(targetExpr, solvedEnv);
      if (!targetVal || !fEq(targetVal, frac(expectedValue))) {
        return { valid: false, method: "failed", reason: "Full-rank nonlinear target mismatch" };
      }
      return { valid: true, method: "linear_rref" };
    }
  }

  // 3. Independent Bounded Nonlinear Constraint Search (1..20 for dMAT domain)
  const eqMetadata = equations.map((eq) => {
    const vars = new Set<string>();
    collectExprVars(eq.lhs, vars);
    collectExprVars(eq.rhs, vars);
    return { eq, vars: [...vars] };
  });

  const minBound = positiveIntegersOnly ? 1 : -40;
  const maxBound = positiveIntegersOnly ? 20 : 40;
  const effectiveMin = n >= 3 && !positiveIntegersOnly ? -25 : minBound;
  const effectiveMax = n >= 3 && !positiveIntegersOnly ? 25 : maxBound;

  const env: Record<string, number> = {};
  const assigned = new Set<string>();
  const targetValuesFound = new Set<string>();
  let solutionCount = 0;

  function search(idx: number): boolean {
    if (idx === n) {
      const targetVal = evaluateExpr(targetExpr, env);
      if (!targetVal) return true;
      solutionCount++;
      targetValuesFound.add(`${targetVal.num}/${targetVal.den}`);
      // Abort early if two distinct target values exist -> ambiguous!
      if (targetValuesFound.size > 1) return false;
      return true;
    }

    const varName = variables[idx];
    assigned.add(varName);

    const readyEqs = eqMetadata.filter(
      (meta) =>
        meta.vars.includes(varName) &&
        meta.vars.every((vn) => assigned.has(vn))
    );

    for (let val = effectiveMin; val <= effectiveMax; val++) {
      env[varName] = val;
      let ok = true;
      for (const meta of readyEqs) {
        const l = evaluateExpr(meta.eq.lhs, env);
        const r = evaluateExpr(meta.eq.rhs, env);
        if (!l || !r || !fEq(l, r)) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      if (!search(idx + 1)) return false;
    }

    delete env[varName];
    assigned.delete(varName);
    return true;
  }

  const unambiguous = search(0);
  if (!unambiguous || targetValuesFound.size !== 1 || solutionCount === 0) {
    return {
      valid: false,
      method: "failed",
      reason: `Nonlinear uniqueness check failed (solutions=${solutionCount}, distinctTargets=${targetValuesFound.size})`,
    };
  }

  const onlyVal = [...targetValuesFound][0];
  const expectedKey = `${expectedValue}/1`;
  if (onlyVal !== expectedKey) {
    return {
      valid: false,
      method: "failed",
      reason: `Nonlinear solver found ${onlyVal}, expected ${expectedKey}`,
    };
  }

  return { valid: true, method: "bounded_nonlinear" };
}
