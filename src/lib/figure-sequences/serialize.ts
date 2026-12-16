import type { FigureSpec } from "./types";

export function normalizeAngle(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

export function normalizeSlot(slot: number, mod: number): number {
  return ((slot % mod) + mod) % mod;
}

/**
 * Produces a deterministic, canonical string key for any FigureSpec so
 * visually identical figures always produce identical strings.
 */
export function serializeFigure(fig: FigureSpec): string {
  switch (fig.schema) {
    case "orbit": {
      const mod = fig.track === "perimeter" ? 8 : 9;
      const tokensKey = [...fig.tokens]
        .map((t) => ({
          slot: normalizeSlot(t.slot, mod),
          shape: t.shape,
          fill: t.fill,
          size: t.size,
          accent: Boolean(t.accent),
        }))
        .sort((a, b) => {
          if (a.slot !== b.slot) return a.slot - b.slot;
          if (a.shape !== b.shape) return a.shape.localeCompare(b.shape);
          if (a.fill !== b.fill) return a.fill.localeCompare(b.fill);
          if (a.size !== b.size) return a.size.localeCompare(b.size);
          return Number(a.accent) - Number(b.accent);
        })
        .map(
          (t) =>
            `${t.slot}:${t.shape}:${t.fill}:${t.size}:${t.accent ? 1 : 0}`
        )
        .join("|");
      return `orbit:${fig.track}:${tokensKey}`;
    }

    case "transform": {
      const rot = normalizeAngle(fig.rotation);
      const sat =
        fig.satelliteSlot === null ? "x" : normalizeSlot(fig.satelliteSlot, 8);
      return `transform:${fig.shape}:${rot}:${fig.fill}:${fig.size}:${fig.innerMark}:${sat}`;
    }

    case "collection": {
      const alt = fig.alternateSecondFill ?? "none";
      return `collection:${fig.count}:${fig.shape}:${fig.fill}:${fig.size}:${alt}`;
    }

    case "grid_cells": {
      const cellsKey = fig.cells.map((c) => c ?? ".").join(",");
      const marker =
        fig.cornerMarker === null ? "x" : normalizeSlot(fig.cornerMarker, 8);
      return `grid_cells:${cellsKey}:${marker}`;
    }
  }
}

export function areFiguresEqual(a: FigureSpec, b: FigureSpec): boolean {
  return serializeFigure(a) === serializeFigure(b);
}
