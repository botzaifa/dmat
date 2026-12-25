import type { MathEquation, MathExpr } from "./types";

export const c = (value: number): MathExpr => ({ kind: "const", value });
export const v = (name: string): MathExpr => ({ kind: "var", name });
export const neg = (expr: MathExpr): MathExpr => ({ kind: "neg", expr });
export const add = (left: MathExpr, right: MathExpr): MathExpr => ({
  kind: "add",
  left,
  right,
});
export const sub = (left: MathExpr, right: MathExpr): MathExpr => ({
  kind: "sub",
  left,
  right,
});
export const mul = (left: MathExpr, right: MathExpr): MathExpr => ({
  kind: "mul",
  left,
  right,
});
export const div = (left: MathExpr, right: MathExpr): MathExpr => ({
  kind: "div",
  left,
  right,
});
export const pow2 = (expr: MathExpr): MathExpr => ({ kind: "pow2", expr });

/** Helper for coefficient * variable, cleanly handling 1, -1, 0 */
export function term(coef: number, varName: string): MathExpr {
  if (coef === 0) return c(0);
  if (coef === 1) return v(varName);
  if (coef === -1) return neg(v(varName));
  return mul(c(coef), v(varName));
}

/**
 * Formats a linear combination of variables with clean algebraic notation,
 * e.g. `3x − 2y + z`.
 */
export function linearExpr(
  terms: readonly { coef: number; name: string }[],
  constant: number = 0
): MathExpr {
  const nonZero = terms.filter((t) => t.coef !== 0);
  if (nonZero.length === 0) return c(constant);

  let expr: MathExpr = term(nonZero[0].coef, nonZero[0].name);
  for (let i = 1; i < nonZero.length; i++) {
    const { coef, name } = nonZero[i];
    if (coef > 0) {
      expr = add(expr, term(coef, name));
    } else {
      expr = sub(expr, term(-coef, name));
    }
  }

  if (constant > 0) {
    expr = add(expr, c(constant));
  } else if (constant < 0) {
    expr = sub(expr, c(-constant));
  }

  return expr;
}

function needsParens(expr: MathExpr, parentKind: string, isRight: boolean): boolean {
  if (expr.kind === "const" || expr.kind === "var" || expr.kind === "pow2") {
    return false;
  }
  if (parentKind === "pow2") {
    return true;
  }
  if (parentKind === "mul") {
    return expr.kind === "add" || expr.kind === "sub" || expr.kind === "div";
  }
  if (parentKind === "div") {
    if (!isRight) return expr.kind === "add" || expr.kind === "sub";
    return true;
  }
  if (parentKind === "sub" && isRight) {
    return expr.kind === "add" || expr.kind === "sub";
  }
  if (parentKind === "neg") {
    return expr.kind === "add" || expr.kind === "sub";
  }
  return false;
}

/**
 * Formats a MathExpr into clean, human-readable mathematical notation
 * using true minus (`−`), multiplication (`×`), division (`÷`), and superscript `²`.
 */
export function formatExpr(expr: MathExpr): string {
  switch (expr.kind) {
    case "const":
      return expr.value < 0 ? `−${Math.abs(expr.value)}` : String(expr.value);

    case "var":
      return expr.name;

    case "neg": {
      const inner = formatExpr(expr.expr);
      return needsParens(expr.expr, "neg", false) ? `−(${inner})` : `−${inner}`;
    }

    case "add": {
      const l = formatExpr(expr.left);
      if (expr.right.kind === "neg") {
        return `${l} − ${formatExpr(expr.right.expr)}`;
      }
      if (expr.right.kind === "const" && expr.right.value < 0) {
        return `${l} − ${Math.abs(expr.right.value)}`;
      }
      return `${l} + ${formatExpr(expr.right)}`;
    }

    case "sub": {
      const l = formatExpr(expr.left);
      const r = formatExpr(expr.right);
      const rWrapped = needsParens(expr.right, "sub", true) ? `(${r})` : r;
      return `${l} − ${rWrapped}`;
    }

    case "mul": {
      // Format `const * var` explicitly with `×` (e.g. `3 × C`, `2 × B`) per dMAT notation
      if (
        expr.left.kind === "const" &&
        (expr.right.kind === "var" ||
          expr.right.kind === "pow2" ||
          expr.right.kind === "add" ||
          expr.right.kind === "sub")
      ) {
        const coef = expr.left.value;
        const r = formatExpr(expr.right);
        if (expr.right.kind === "add" || expr.right.kind === "sub") {
          if (coef === 1) return `(${r})`;
          if (coef === -1) return `−(${r})`;
          return `${formatExpr(c(coef))} × (${r})`;
        }
        if (coef === 1) return r;
        if (coef === -1) return `−${r}`;
        return `${formatExpr(c(coef))} × ${r}`;
      }

      const lRaw = formatExpr(expr.left);
      const rRaw = formatExpr(expr.right);
      const l = needsParens(expr.left, "mul", false) ? `(${lRaw})` : lRaw;
      const r = needsParens(expr.right, "mul", true) ? `(${rRaw})` : rRaw;
      return `${l} × ${r}`;
    }

    case "div": {
      const lRaw = formatExpr(expr.left);
      const rRaw = formatExpr(expr.right);
      const l = needsParens(expr.left, "div", false) ? `(${lRaw})` : lRaw;
      const r = needsParens(expr.right, "div", true) ? `(${rRaw})` : rRaw;
      return `${l} ÷ ${r}`;
    }

    case "pow2": {
      const inner = formatExpr(expr.expr);
      return needsParens(expr.expr, "pow2", false)
        ? `(${inner})²`
        : `${inner}²`;
    }
  }
}

export function formatEquation(eq: MathEquation): string {
  return `${formatExpr(eq.lhs)} = ${formatExpr(eq.rhs)}`;
}

export function serializeExpr(expr: MathExpr): string {
  switch (expr.kind) {
    case "const":
      return `c(${expr.value})`;
    case "var":
      return `v(${expr.name})`;
    case "neg":
      return `-(${serializeExpr(expr.expr)})`;
    case "add":
      return `(${serializeExpr(expr.left)}+${serializeExpr(expr.right)})`;
    case "sub":
      return `(${serializeExpr(expr.left)}-${serializeExpr(expr.right)})`;
    case "mul":
      return `(${serializeExpr(expr.left)}*${serializeExpr(expr.right)})`;
    case "div":
      return `(${serializeExpr(expr.left)}/${serializeExpr(expr.right)})`;
    case "pow2":
      return `(${serializeExpr(expr.expr)})^2`;
  }
}

export function serializeSystem(
  equations: readonly MathEquation[],
  targetExpr: MathExpr
): string {
  const eqKeys = equations.map(
    (e) => `${serializeExpr(e.lhs)}=${serializeExpr(e.rhs)}`
  );
  return `${eqKeys.join(";")}|?=${serializeExpr(targetExpr)}`;
}
