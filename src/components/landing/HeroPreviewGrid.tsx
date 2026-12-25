"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FigureSvg } from "@/components/practice/figure-sequences/FigureSvg";
import { SubjectDiagramSvg } from "@/components/practice/subject-module/SubjectDiagramSvg";
import type { MatrixSpec } from "@/lib/figure-sequences/types";
import type { LatinSymbol } from "@/lib/latin-squares/types";
import type { SubjectDiagramSpec } from "@/lib/subject-module/types";

interface PreviewSection {
  id: string;
  title: string;
  meta: string;
  href: string;
}

const PREVIEW_SECTIONS: readonly PreviewSection[] = [
  {
    id: "figure-sequences",
    title: "Figure Sequences",
    meta: "4×4 · 2 missing",
    href: "/practice/figure-sequences",
  },
  {
    id: "mathematical-equations",
    title: "Mathematical Equations",
    meta: "A–C · 1–20",
    href: "/practice/mathematical-equations",
  },
  {
    id: "latin-squares",
    title: "Latin Squares",
    meta: "5×5 · A–E",
    href: "/practice/latin-squares",
  },
  {
    id: "subject-module",
    title: "Subject Module",
    meta: "5 STEM fields · a–d",
    href: "/practice/subject-module",
  },
];

const ROTATION_INTERVAL_MS = 3800;

const SAMPLE_FIGURES: readonly MatrixSpec[] = [
  {
    figures: [
      { shape: "triangle", color: "pink", row: 1, col: 0, angle: 90 },
      { shape: "circle", color: "black", row: 3, col: 3, angle: 0 },
    ],
  },
  {
    figures: [
      { shape: "triangle", color: "yellow", row: 1, col: 1, angle: 180 },
      { shape: "circle", color: "green", row: 3, col: 2, angle: 0 },
    ],
  },
  {
    figures: [
      { shape: "triangle", color: "pink", row: 1, col: 2, angle: 270 },
      { shape: "circle", color: "black", row: 3, col: 1, angle: 0 },
    ],
  },
  {
    figures: [
      { shape: "triangle", color: "yellow", row: 1, col: 3, angle: 0 },
      { shape: "circle", color: "green", row: 3, col: 0, angle: 0 },
    ],
  },
];

const SAMPLE_LATIN_GRID: (LatinSymbol | null)[][] = [
  ["A", null, "C", null, "E"],
  [null, "C", null, "E", null],
  ["C", "D", null, null, "B"],
  [null, null, "A", null, "C"],
  [null, "A", null, "C", null],
];

const LATIN_TARGET_ROW = 2;
const LATIN_TARGET_COL = 2;

const SAMPLE_CIRCUIT: SubjectDiagramSpec = {
  kind: "circuit_parallel",
  resistors: [30, 60],
};

export function HeroPreviewGrid() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % PREVIEW_SECTIONS.length);
    }, ROTATION_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [isPaused]);

  const current = PREVIEW_SECTIONS[activeIndex];

  return (
    <div
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
      className="rounded-xl border border-border bg-surface p-5 sm:p-6"
    >
      {/* Header */}
      <div className="mb-4 flex items-center justify-between border-b border-border pb-2.5">
        <Link
          href={current.href}
          className="text-xs font-semibold text-foreground transition-colors hover:text-accent"
        >
          {activeIndex + 1}. {current.title}
        </Link>
        <span className="font-mono text-[11px] text-muted">{current.meta}</span>
      </div>

      {/* Animated Fixed-Height Preview Viewport */}
      <div className="flex min-h-[212px] items-center justify-center">
        <div key={current.id} className="w-full animate-preview-enter">
          {current.id === "figure-sequences" && (
            <div
              role="img"
              aria-label="Sample Figure Sequences problem showing four 4 by 4 colored matrices followed by two question marks"
              className="space-y-3"
            >
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 sm:items-center">
                {SAMPLE_FIGURES.map((fig, idx) => (
                  <div
                    key={idx}
                    className="aspect-square w-full overflow-hidden rounded-md border border-border bg-surface p-0.5"
                  >
                    <FigureSvg figure={fig} className="h-full w-full" />
                  </div>
                ))}
                {[1, 2].map((targetNum) => (
                  <div
                    key={targetNum}
                    className="flex aspect-square w-full flex-col items-center justify-center rounded-md border border-dashed border-accent-border bg-accent-soft/55"
                  >
                    <span className="font-mono text-sm font-bold text-accent">
                      ?
                    </span>
                    <span className="text-[9px] font-medium text-accent">
                      Img {targetNum}
                    </span>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1 text-center font-mono text-[11px] text-muted">
                <div className="rounded border border-border bg-background py-1">
                  Matrix 1
                </div>
                <div className="rounded border border-accent bg-accent-soft/70 py-1 font-semibold text-accent">
                  Matrix 2
                </div>
                <div className="rounded border border-border bg-background py-1">
                  Matrix 3
                </div>
              </div>
            </div>
          )}

          {current.id === "mathematical-equations" && (
            <div
              role="img"
              aria-label="Sample Mathematical Equations problem with three equations in A, B, and C"
              className="mx-auto max-w-xs space-y-3"
            >
              <div className="rounded-lg border border-border bg-background px-4 py-3 font-mono text-sm text-foreground space-y-1.5">
                <div className="flex justify-between">
                  <span>3 × C = A</span>
                  <span className="text-xs text-muted">(1)</span>
                </div>
                <div className="flex justify-between">
                  <span>2 × B = 4 × C</span>
                  <span className="text-xs text-muted">(2)</span>
                </div>
                <div className="flex justify-between">
                  <span>A + B + C = 18</span>
                  <span className="text-xs text-muted">(3)</span>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-accent-border bg-accent-soft/55 px-3.5 py-2 text-xs">
                <span className="font-mono font-semibold text-foreground">
                  Find C:
                </span>
                <div className="flex items-center gap-1.5 font-mono">
                  {[2, 3, 4, 6, 9].map((val) => (
                    <span
                      key={val}
                      className={`flex h-6 w-6 items-center justify-center rounded border text-[11px] font-semibold ${
                        val === 3
                          ? "border-accent bg-accent text-white"
                          : "border-border bg-surface text-foreground"
                      }`}
                    >
                      {val}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {current.id === "latin-squares" && (
            <div
              role="img"
              aria-label="Sample 5 by 5 Latin Square puzzle with a question mark at row 3 column 3"
              className="mx-auto grid w-fit grid-cols-5 overflow-hidden rounded-lg border border-border-strong bg-border"
            >
              {SAMPLE_LATIN_GRID.map((row, r) =>
                row.map((cell, c) => {
                  const isTarget =
                    r === LATIN_TARGET_ROW && c === LATIN_TARGET_COL;
                  return (
                    <div
                      key={`${r}-${c}`}
                      className={`flex h-10 w-10 items-center justify-center border-[0.5px] border-border font-mono text-base font-semibold sm:h-10 sm:w-10 ${
                        isTarget
                          ? "bg-danger-soft/75 text-danger ring-2 ring-inset ring-danger"
                          : cell !== null
                          ? "bg-surface text-foreground"
                          : "bg-surface-muted/60 text-transparent"
                      }`}
                    >
                      {isTarget ? "?" : cell ?? "·"}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {current.id === "subject-module" && (
            <div
              role="img"
              aria-label="Sample Subject Module physics circuit diagram and question"
              className="space-y-3"
            >
              <div className="rounded-lg border border-border bg-background p-2.5">
                <SubjectDiagramSvg
                  spec={SAMPLE_CIRCUIT}
                  className="mx-auto h-24 w-auto"
                />
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-medium text-foreground">
                  Total parallel resistance R_eq of 30 Ω and 60 Ω:
                </p>
                <div className="grid grid-cols-4 gap-1.5 font-mono text-[11px]">
                  {[
                    { key: "a)", val: "15 Ω", active: false },
                    { key: "b)", val: "20 Ω", active: true },
                    { key: "c)", val: "45 Ω", active: false },
                    { key: "d)", val: "90 Ω", active: false },
                  ].map((opt) => (
                    <div
                      key={opt.key}
                      className={`rounded border px-2 py-1 text-center ${
                        opt.active
                          ? "border-accent bg-accent-soft font-semibold text-accent"
                          : "border-border bg-background text-muted"
                      }`}
                    >
                      {opt.key} {opt.val}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Section Switcher Controls */}
      <div
        role="tablist"
        aria-label="Preview dMAT modules"
        className="mt-4 grid grid-cols-4 gap-1.5 border-t border-border pt-3"
      >
        {PREVIEW_SECTIONS.map((sec, idx) => {
          const isActive = idx === activeIndex;
          const shortLabels = ["Figures", "Maths", "Latin", "Subject"];
          return (
            <button
              key={sec.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveIndex(idx)}
              className={`rounded-md px-2 py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
                isActive
                  ? "bg-accent-soft text-accent border border-accent-border font-semibold"
                  : "text-muted hover:bg-surface-muted hover:text-foreground border border-transparent"
              }`}
            >
              {idx + 1}. {shortLabels[idx]}
            </button>
          );
        })}
      </div>
    </div>
  );
}
