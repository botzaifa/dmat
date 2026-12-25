"use client";

import { useState } from "react";
import Link from "next/link";
import { getDifficultyLabel } from "@/lib/latin-squares/storage";
import {
  formatCellCoordinate,
  type AnsweredQuestion,
  type Difficulty,
} from "@/lib/latin-squares/types";
import { LatinSquareGrid } from "./LatinSquareGrid";

interface ResultsSummaryProps {
  difficulty: Difficulty;
  answers: AnsweredQuestion[];
  onStartNewSet: (difficulty: Difficulty) => void;
  onChangeDifficulty: () => void;
}

export function ResultsSummary({
  difficulty,
  answers,
  onStartNewSet,
  onChangeDifficulty,
}: ResultsSummaryProps) {
  const total = answers.length;
  const correctCount = answers.filter((a) => a.isCorrect).length;
  const incorrectCount = total - correctCount;
  const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : 0;

  const firstIncorrectIdx = answers.findIndex((a) => !a.isCorrect);
  const [selectedReviewIdx, setSelectedReviewIdx] = useState<number>(
    firstIncorrectIdx !== -1 ? firstIncorrectIdx : 0
  );
  const [showFullSolution, setShowFullSolution] = useState(false);

  const reviewedItem = answers[selectedReviewIdx];

  return (
    <div className="mx-auto w-full max-w-3xl space-y-8 animate-fade-in">
      {/* Main Score Card */}
      <section className="rounded-xl border border-border-strong bg-surface p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-accent">
              Session Complete
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
              Latin Squares Results
            </h1>
          </div>
          <span className="rounded-full border border-border bg-surface-muted px-3 py-1 text-xs font-medium text-foreground">
            {getDifficultyLabel(difficulty)} · {total} Questions
          </span>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-border bg-background p-4">
            <p className="text-xs font-medium text-muted">Correct Answers</p>
            <p className="mt-1.5 font-mono text-3xl font-semibold tabular-nums text-success">
              {correctCount}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-background p-4">
            <p className="text-xs font-medium text-muted">Incorrect Answers</p>
            <p className="mt-1.5 font-mono text-3xl font-semibold tabular-nums text-danger">
              {incorrectCount}
            </p>
          </div>
          <div className="rounded-lg border border-accent-border bg-accent-soft/50 p-4">
            <p className="text-xs font-medium text-accent">Overall Accuracy</p>
            <p className="mt-1.5 font-mono text-3xl font-semibold tabular-nums text-foreground">
              {accuracy}%
            </p>
          </div>
        </div>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onStartNewSet(difficulty)}
            className="inline-flex items-center gap-2 rounded-md bg-accent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 cursor-pointer"
          >
            <span>Attempt Another Set of 20 Questions</span>
            <span aria-hidden="true">→</span>
          </button>
          <button
            type="button"
            onClick={onChangeDifficulty}
            className="inline-flex items-center rounded-md border border-border-strong bg-surface px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-surface-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 cursor-pointer"
          >
            Change Difficulty
          </button>
          <Link
            href="/"
            className="ml-auto text-sm font-medium text-muted transition-colors hover:text-foreground"
          >
            Back to Overview
          </Link>
        </div>
      </section>

      {/* Item-by-Item Review */}
      {reviewedItem && (
        <section className="rounded-xl border border-border bg-surface p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Question Review
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                Select any question number below to inspect the grid and answer.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-muted cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showFullSolution}
                onChange={(e) => setShowFullSolution(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-border-strong accent-accent"
              />
              Show complete 5×5 solution
            </label>
          </div>

          <div
            role="tablist"
            aria-label="Questions in this session"
            className="mt-4 grid grid-cols-10 gap-1.5"
          >
            {answers.map((item, idx) => {
              const isSelected = idx === selectedReviewIdx;
              return (
                <button
                  key={item.puzzle.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedReviewIdx(idx)}
                  className={`flex h-9 items-center justify-center rounded-md border font-mono text-xs font-semibold transition-all cursor-pointer ${
                    item.isCorrect
                      ? isSelected
                        ? "border-success bg-success text-white"
                        : "border-success-border bg-success-soft text-success hover:border-success"
                      : isSelected
                      ? "border-danger bg-danger text-white"
                      : "border-danger-border bg-danger-soft text-danger hover:border-danger"
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="mt-6 grid gap-6 border-t border-border pt-6 sm:grid-cols-12 sm:items-center">
            <div className="sm:col-span-7">
              <LatinSquareGrid
                puzzle={reviewedItem.puzzle}
                isConfirmed={true}
                isCorrect={reviewedItem.isCorrect}
                size="compact"
                showFullSolution={showFullSolution}
              />
            </div>

            <div className="space-y-3 sm:col-span-5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-muted">
                  QUESTION {selectedReviewIdx + 1} OF {total}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    reviewedItem.isCorrect
                      ? "bg-success-soft text-success"
                      : "bg-danger-soft text-danger"
                  }`}
                >
                  {reviewedItem.isCorrect ? "Correct" : "Incorrect"}
                </span>
              </div>

              <div className="rounded-lg border border-border bg-background p-4 space-y-2.5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted">Your Answer</span>
                  <span
                    className={`font-mono font-semibold ${
                      reviewedItem.isCorrect ? "text-success" : "text-danger"
                    }`}
                  >
                    {reviewedItem.selectedAnswer}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-border pt-2">
                  <span className="text-muted">Correct Answer</span>
                  <span className="font-mono font-semibold text-success">
                    {reviewedItem.puzzle.answer}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-border pt-2 text-xs text-muted">
                  <span>Prefilled Clues · Target</span>
                  <span className="font-mono">
                    {reviewedItem.puzzle.analysis.clueCount} / 25 ·{" "}
                    {formatCellCoordinate(
                      reviewedItem.puzzle.target.row,
                      reviewedItem.puzzle.target.col
                    )}
                  </span>
                </div>
              </div>

              {reviewedItem.puzzle.analysis.steps &&
                reviewedItem.puzzle.analysis.steps.length > 0 && (
                  <div className="rounded-lg border border-border bg-background p-4 text-xs sm:text-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                      Solution Path
                    </p>
                    <ol className="mt-2 list-decimal space-y-1 pl-4 text-foreground">
                      {reviewedItem.puzzle.analysis.steps.map((step, idx) => (
                        <li key={idx} className="leading-relaxed">
                          {step}
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
