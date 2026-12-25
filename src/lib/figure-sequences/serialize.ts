import { MATRIX_SIZE, type MatrixFigure, type MatrixSpec } from "./types";

export function normalizeQuarterAngle(deg: number): 0 | 90 | 180 | 270 {
  const norm = (((Math.round(deg / 90) * 90) % 360) + 360) % 360;
  if (norm === 90 || norm === 180 || norm === 270) return norm;
  return 0;
}

export function hasOverlap(figures: readonly MatrixFigure[]): boolean {
  const seen = new Set<number>();
  for (const fig of figures) {
    if (
      fig.row < 0 ||
      fig.row >= MATRIX_SIZE ||
      fig.col < 0 ||
      fig.col >= MATRIX_SIZE
    ) {
      return true;
    }
    const cell = fig.row * MATRIX_SIZE + fig.col;
    if (seen.has(cell)) return true;
    seen.add(cell);
  }
  return false;
}

export function serializeMatrix(spec: MatrixSpec): string {
  const sorted = [...spec.figures].sort((a, b) => {
    const cellA = a.row * MATRIX_SIZE + a.col;
    const cellB = b.row * MATRIX_SIZE + b.col;
    if (cellA !== cellB) return cellA - cellB;
    if (a.shape !== b.shape) return a.shape.localeCompare(b.shape);
    if (a.color !== b.color) return a.color.localeCompare(b.color);
    return a.angle - b.angle;
  });

  return sorted
    .map(
      (f) =>
        `${f.row},${f.col}:${f.shape},${f.color},${normalizeQuarterAngle(
          f.angle
        )}`
    )
    .join("|");
}

export const serializeFigure = serializeMatrix;
