"use client";

import { useState } from "react";
import { SequenceStrip } from "@/components/practice/figure-sequences/SequenceStrip";
import { LatinSquareGrid } from "@/components/practice/latin-squares/LatinSquareGrid";
import {
  EquationDisplay,
  MathFormula,
} from "@/components/practice/math-equations/EquationDisplay";
import { StimulusRenderer } from "@/components/practice/subject-module/StimulusRenderer";
import { SubjectDiagramSvg } from "@/components/practice/subject-module/SubjectDiagramSvg";
import type { ExamQuestionItem } from "@/lib/exam/types";
import { SYMBOLS, formatCellCoordinate } from "@/lib/latin-squares/types";
import { OPTION_LABELS } from "@/lib/math-equations/types";
import {
  SUBJECT_DISCIPLINE_LABELS,
  SUBJECT_OPTION_LABELS,
} from "@/lib/subject-module/types";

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
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <span>
            Choose the correct continuation matrix (1–3) for both{" "}
            <strong className="font-semibold text-foreground">Image 1</strong>{" "}
            and{" "}
            <strong className="font-semibold text-foreground">Image 2</strong>.
          </span>
          <span className="font-mono">4 given · 2 missing</span>
        </div>

        <SequenceStrip
          sequence={q.sequence}
          targets={q.targets}
          image1Options={q.image1Options}
          image2Options={q.image2Options}
          selectedAnswer={selectedAnswer}
          correctAnswer={q.answer}
          onSelectAnswer={onSelectAnswer}
          isConfirmed={revealSolution}
        />

        {revealSolution && (
          <div className="rounded-lg border border-border bg-background p-4">
            <p className="text-xs font-semibold text-foreground">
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

  if (question.kind === "subject-module") {
    const q = question.payload;
    const unit = question.unit;

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <div className="flex items-center gap-2">
            <span className="rounded border border-border bg-surface-muted px-2 py-0.5 font-medium text-foreground">
              {q.tier === "basic" ? "Basic Task" : "Advanced Task"}
            </span>
            <span className="font-medium text-foreground">
              {SUBJECT_DISCIPLINE_LABELS[q.discipline]}
            </span>
            <span>· {unit.topic}</span>
          </div>
          <span className="font-mono">Options a–d</span>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
          {/* Reference Stimulus Pane */}
          <div className="rounded-lg border border-border bg-background p-4 sm:p-5 lg:col-span-6 lg:max-h-[540px] lg:overflow-y-auto">
            <p className="mb-3 text-sm font-semibold text-foreground border-b border-border pb-2">
              {unit.title}
            </p>
            <StimulusRenderer blocks={unit.stimulus} compact />
          </div>

          {/* Question & Options Pane */}
          <div className="space-y-4 lg:col-span-6">
            <p className="text-sm font-medium leading-relaxed text-foreground sm:text-base">
              {q.prompt}
            </p>

            {q.extraBlocks && q.extraBlocks.length > 0 && (
              <div className="rounded-lg border border-border bg-background p-3.5">
                <StimulusRenderer blocks={q.extraBlocks} compact />
              </div>
            )}

            <div
              role="radiogroup"
              aria-label="Answer options"
              className={
                q.optionDiagrams
                  ? "grid grid-cols-1 gap-2.5 sm:grid-cols-2"
                  : "space-y-2.5"
              }
            >
              {SUBJECT_OPTION_LABELS.map((label, idx) => {
                const optionText = q.options[idx];
                const optionDiagram = q.optionDiagrams
                  ? q.optionDiagrams[idx]
                  : null;
                const isSelected = selectedAnswer === label;
                const isCorrectOption = q.answer === label;

                let btnClass =
                  "border-border-strong bg-background text-foreground hover:border-accent hover:bg-surface";
                let badgeClass =
                  "border-border-strong bg-surface text-foreground";

                if (!revealSolution) {
                  if (isSelected) {
                    btnClass =
                      "border-accent bg-accent-soft/75 text-foreground ring-1 ring-accent";
                    badgeClass = "border-accent bg-accent text-white";
                  }
                } else {
                  if (isCorrectOption) {
                    btnClass =
                      "border-success bg-success-soft text-foreground ring-1 ring-success";
                    badgeClass = "border-success bg-success text-white";
                  } else if (isSelected && !isCorrect) {
                    btnClass =
                      "border-danger bg-danger-soft text-foreground ring-1 ring-danger";
                    badgeClass = "border-danger bg-danger text-white";
                  } else {
                    btnClass =
                      "border-border bg-surface-muted/50 text-muted opacity-65";
                    badgeClass = "border-border bg-surface text-muted";
                  }
                }

                return (
                  <button
                    key={label}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    disabled={revealSolution}
                    onClick={() => onSelectAnswer?.(label)}
                    className={`flex w-full rounded-lg border p-3 text-left transition-all ${
                      optionDiagram
                        ? "flex-col items-stretch gap-2.5"
                        : "items-start gap-3"
                    } ${btnClass} ${
                      revealSolution ? "cursor-default" : "cursor-pointer"
                    } focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1`}
                  >
                    <div className="flex w-full items-start gap-2.5">
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded border font-mono text-xs font-bold ${badgeClass}`}
                      >
                        {label})
                      </span>
                      <span className="flex-1 pt-0.5 text-sm leading-snug">
                        {optionText}
                      </span>
                    </div>

                    {optionDiagram && (
                      <div className="w-full rounded border border-border bg-surface p-2">
                        <SubjectDiagramSvg spec={optionDiagram} />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {revealSolution && (
              <div className="rounded-lg border border-border bg-background p-4">
                <p className="text-xs font-semibold text-foreground">
                  Solution Explanation
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-foreground">
                  {q.explanation}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (question.kind === "mathematical-equations") {
    const q = question.payload;

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between text-xs text-muted">
          <span>Determine the unknown integer value (1–20) from the equations below.</span>
          <span className="font-mono">
            {q.variables.length} vars · {q.equations.length} equations
          </span>
        </div>

        <EquationDisplay
          equations={q.formattedEquations}
          target={q.formattedTarget}
          domainNote={q.domainNote}
        />

        <div>
          <p className="text-center text-xs font-medium text-muted">
            {revealSolution ? "Answer options for " : "Select the value of "}
            <MathFormula
              text={q.formattedTarget}
              className="text-sm font-semibold"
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
            <p className="text-xs font-semibold text-foreground">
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
        <span className="font-mono">
          {puzzle.analysis.clueCount} clues · Target{" "}
          {formatCellCoordinate(puzzle.target.row, puzzle.target.col)}
        </span>
      </div>

      <div className="flex flex-col items-center justify-center gap-6 sm:flex-row sm:items-center sm:gap-10">
        <LatinSquareGrid
          puzzle={puzzle}
          isConfirmed={revealSolution}
          isCorrect={isCorrect}
          showSolutionSteps={revealSolution}
          showFullSolution={revealSolution && showFullLatinSolution}
        />

        <div className="w-full sm:w-auto">
          <p className="text-center text-xs font-medium text-muted sm:text-left">
            {revealSolution ? "Options" : "Select symbol for ?"}
          </p>

          <div
            role="radiogroup"
            aria-label="Possible symbols"
            className="mx-auto mt-2.5 grid max-w-md grid-cols-5 gap-2.5 sm:mx-0 sm:w-20 sm:grid-cols-1 sm:gap-2"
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
                  className={`flex h-11 items-center justify-center rounded-lg border font-mono text-base font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
                    revealSolution ? "cursor-default" : "cursor-pointer"
                  } ${btnClass}`}
                >
                  {sym}
                </button>
              );
            })}
          </div>
        </div>
      </div>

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

      {revealSolution && (
        <div className="rounded-lg border border-border bg-background p-4 text-sm text-foreground">
          <p className="text-xs font-semibold text-foreground">
            Solution Path
          </p>
          {puzzle.analysis.steps && puzzle.analysis.steps.length > 0 ? (
            <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-foreground">
              {puzzle.analysis.steps.map((step, idx) => (
                <li key={idx} className="leading-relaxed">
                  {step}
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-1.5">
              Cell{" "}
              <span className="font-mono font-semibold">
                {formatCellCoordinate(puzzle.target.row, puzzle.target.col)}
              </span>{" "}
              is uniquely determined to be{" "}
              <span className="font-mono font-semibold text-success">
                {puzzle.answer}
              </span>{" "}
              by row and column uniqueness of symbols A–E.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
