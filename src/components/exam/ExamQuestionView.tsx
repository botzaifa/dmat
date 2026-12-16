"use client";

import { useState } from "react";
import { FigureSvg } from "@/components/practice/figure-sequences/FigureSvg";
import { SequenceStrip } from "@/components/practice/figure-sequences/SequenceStrip";
import { LatinSquareGrid } from "@/components/practice/latin-squares/LatinSquareGrid";
import {
  EquationDisplay,
  MathFormula,
} from "@/components/practice/math-equations/EquationDisplay";
import type { ExamQuestionItem } from "@/lib/exam/types";
import { OPTION_LABELS } from "@/lib/figure-sequences/types";
import { SYMBOLS } from "@/lib/latin-squares/types";

interface ExamQuestionViewProps {
  question: ExamQuestionItem;
  selectedAnswer: string | null;
  onSelectAnswer?: (answer: string) => void;
  /** Strictly false during active exam/timed practice; true only after submission */
  revealSolution?: boolean;
}

function formatNumberOption(val: number): string {
  return val < 0 ? `−${Math.abs(val)}` : String(val);
}

export function ExamQuestionView({
  question,
  selectedAnswer,
  onSelectAnswer,
  revealSolution = false,
}: ExamQuestionViewProps) {
  const [showFullLatinSolution, setShowFullLatinSolution] = useState(false);

  const isCorrect =
    revealSolution &&
    selectedAnswer !== null &&
    selectedAnswer === question.correctAnswer;

  if (question.kind === "figure-sequences") {
    const q = question.payload;

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between text-xs text-muted">
          <span>Identify the figure that completes the sequence.</span>
          <span className="font-mono">Position {q.missingIndex + 1} of 5</span>
        </div>

        <SequenceStrip
          sequence={q.sequence}
          missingIndex={q.missingIndex}
          isConfirmed={revealSolution}
          isCorrect={isCorrect}
        />

        <div>
          <p className="text-center text-xs font-medium uppercase tracking-wider text-muted">
            {revealSolution ? "Answer Options" : "Select the missing figure for ?"}
          </p>

          <div
            role="radiogroup"
            aria-label="Answer options"
            className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-5 sm:gap-3"
          >
            {OPTION_LABELS.map((label, idx) => {
              const fig = q.options[idx];
              const isSelected = selectedAnswer === label;
              const isCorrectOption = q.answer === label;

              let btnClass =
                "border-border-strong bg-surface hover:border-accent hover:bg-accent-soft/25";
              let badgeClass = "bg-surface-muted text-muted";

              if (!revealSolution) {
                if (isSelected) {
                  btnClass =
                    "border-accent bg-accent-soft/45 ring-2 ring-accent";
                  badgeClass = "bg-accent text-white";
                }
              } else {
                if (isCorrectOption) {
                  btnClass =
                    "border-success bg-success-soft/45 ring-2 ring-success";
                  badgeClass = "bg-success text-white";
                } else if (isSelected && !isCorrect) {
                  btnClass =
                    "border-danger bg-danger-soft/45 ring-2 ring-danger";
                  badgeClass = "bg-danger text-white";
                } else {
                  btnClass = "border-border bg-surface-muted/40 opacity-60";
                }
              }

              return (
                <button
                  key={label}
                  type="button"
                  role="radio"
                  aria-label={`Option ${label}`}
                  aria-checked={isSelected}
                  disabled={revealSolution}
                  onClick={() => onSelectAnswer?.(label)}
                  className={`relative flex aspect-square flex-col items-center justify-center rounded-xl border p-2 pt-5 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 sm:p-2.5 sm:pt-6 ${
                    revealSolution ? "cursor-default" : "cursor-pointer"
                  } ${btnClass}`}
                >
                  <span
                    className={`absolute left-1.5 top-1.5 inline-flex h-5 w-5 items-center justify-center rounded font-mono text-[11px] font-semibold transition-colors ${badgeClass}`}
                  >
                    {label}
                  </span>
                  <FigureSvg figure={fig} className="h-full w-full" />
                </button>
              );
            })}
          </div>
        </div>

        {revealSolution && (
          <div className="rounded-lg border border-border bg-background p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">
              Pattern Explanation
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-foreground">
              {q.explanation}
            </p>
          </div>
        )}
      </div>
    );
  }

  if (question.kind === "mathematical-equations") {
    const q = question.payload;

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between text-xs text-muted">
          <span>Solve for the target expression using the equations below.</span>
          <span className="font-mono">{q.equations.length} equations</span>
        </div>

        <EquationDisplay
          equations={q.formattedEquations}
          target={q.formattedTarget}
          domainNote={q.domainNote}
        />

        <div>
          <p className="text-center text-xs font-medium tracking-wider text-muted">
            <span className="uppercase">
              {revealSolution ? "Answer Options for" : "Select the value of"}
            </span>{" "}
            <MathFormula
              text={q.formattedTarget}
              className="text-sm font-semibold normal-case"
            />
          </p>

          <div
            role="radiogroup"
            aria-label="Answer options"
            className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-5 sm:gap-3"
          >
            {OPTION_LABELS.map((label, idx) => {
              const optionValue = q.options[idx];
              const isSelected = selectedAnswer === label;
              const isCorrectOption = q.answer === label;

              let btnClass =
                "border-border-strong bg-surface text-foreground hover:border-accent hover:bg-accent-soft/25";
              let badgeClass = "bg-surface-muted text-muted";

              if (!revealSolution) {
                if (isSelected) {
                  btnClass =
                    "border-accent bg-accent-soft/45 text-accent ring-2 ring-accent";
                  badgeClass = "bg-accent text-white";
                }
              } else {
                if (isCorrectOption) {
                  btnClass =
                    "border-success bg-success-soft/45 text-success ring-2 ring-success";
                  badgeClass = "bg-success text-white";
                } else if (isSelected && !isCorrect) {
                  btnClass =
                    "border-danger bg-danger-soft/45 text-danger ring-2 ring-danger";
                  badgeClass = "bg-danger text-white";
                } else {
                  btnClass =
                    "border-border bg-surface-muted/40 text-muted opacity-60";
                }
              }

              return (
                <button
                  key={label}
                  type="button"
                  role="radio"
                  aria-label={`Option ${label}: ${optionValue}`}
                  aria-checked={isSelected}
                  disabled={revealSolution}
                  onClick={() => onSelectAnswer?.(label)}
                  className={`relative flex h-16 flex-col items-center justify-center rounded-xl border pt-4 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 sm:h-18 ${
                    revealSolution ? "cursor-default" : "cursor-pointer"
                  } ${btnClass}`}
                >
                  <span
                    className={`absolute left-1.5 top-1.5 inline-flex h-5 w-5 items-center justify-center rounded font-mono text-[11px] font-semibold transition-colors ${badgeClass}`}
                  >
                    {label}
                  </span>
                  <span className="font-mono text-lg font-semibold tabular-nums sm:text-xl">
                    {formatNumberOption(optionValue)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {revealSolution && (
          <div className="rounded-lg border border-border bg-background p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">
              Step-by-Step Solution
            </p>
            <ol className="mt-2 space-y-1.5 text-sm leading-relaxed text-foreground tabular-nums">
              {q.steps.map((step, i) => (
                <li key={i} className="flex gap-2">
                  <span className="font-mono text-xs font-semibold text-muted pt-0.5">
                    {i + 1}.
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    );
  }

  // Latin Squares
  const puzzle = question.payload;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between text-xs text-muted">
        <span>Each symbol A–E appears once per row and column.</span>
        <span className="font-mono">{puzzle.analysis.clueCount} clues</span>
      </div>

      <LatinSquareGrid
        puzzle={puzzle}
        isConfirmed={revealSolution}
        isCorrect={isCorrect}
        showFullSolution={revealSolution && showFullLatinSolution}
      />

      {revealSolution && (
        <div className="flex justify-center">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-muted cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showFullLatinSolution}
              onChange={(e) => setShowFullLatinSolution(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-border-strong accent-accent"
            />
            Show complete 5×5 solution
          </label>
        </div>
      )}

      <div>
        <p className="text-center text-xs font-medium uppercase tracking-wider text-muted">
          {revealSolution ? "Answer Options" : "Select the missing symbol for ?"}
        </p>

        <div
          role="radiogroup"
          aria-label="Possible symbols"
          className="mx-auto mt-3 grid max-w-md grid-cols-5 gap-2.5 sm:gap-3"
        >
          {SYMBOLS.map((sym) => {
            const isSelected = selectedAnswer === sym;
            const isCorrectOption = puzzle.answer === sym;

            let btnClass =
              "border-border-strong bg-surface text-foreground hover:border-accent hover:bg-accent-soft/40";

            if (!revealSolution) {
              if (isSelected) {
                btnClass =
                  "border-accent bg-accent-soft text-accent ring-2 ring-accent";
              }
            } else {
              if (isCorrectOption) {
                btnClass =
                  "border-success bg-success-soft text-success ring-2 ring-success";
              } else if (isSelected && !isCorrect) {
                btnClass =
                  "border-danger bg-danger-soft text-danger ring-2 ring-danger";
              } else {
                btnClass =
                  "border-border bg-surface-muted/50 text-muted opacity-65";
              }
            }

            return (
              <button
                key={sym}
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={revealSolution}
                onClick={() => onSelectAnswer?.(sym)}
                className={`flex h-12 items-center justify-center rounded-lg border font-mono text-lg font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 sm:h-13 ${
                  revealSolution ? "cursor-default" : "cursor-pointer"
                } ${btnClass}`}
              >
                {sym}
              </button>
            );
          })}
        </div>
      </div>

      {revealSolution && (
        <div className="rounded-lg border border-border bg-background p-4 text-sm text-foreground">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            Solution Note
          </p>
          <p className="mt-1.5">
            Row {puzzle.target.row + 1}, Column {puzzle.target.col + 1} is
            uniquely determined to be{" "}
            <span className="font-mono font-semibold text-success">
              {puzzle.answer}
            </span>{" "}
            by row and column uniqueness of symbols A–E.
          </p>
        </div>
      )}
    </div>
  );
}
