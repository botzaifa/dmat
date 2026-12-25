"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { formatExamDifficulty } from "@/lib/exam/storage";
import { formatElapsedReadable } from "@/lib/exam/timer";
import type {
  CompletedExamResult,
  ExamModuleId,
} from "@/lib/exam/types";
import { formatFigurePairDisplay } from "@/lib/figure-sequences/types";
import { ExamQuestionView } from "./ExamQuestionView";

interface ExamResultsProps {
  result: CompletedExamResult;
  onRetry: () => void;
  retryLabel: string;
  secondaryAction?: { label: string; onClick: () => void };
}

type ReviewFilter = "all" | "incorrect" | "unanswered" | "marked";

export function ExamResults({
  result,
  onRetry,
  retryLabel,
  secondaryAction,
}: ExamResultsProps) {
  const [filter, setFilter] = useState<ReviewFilter>("all");
  const [sectionFilter, setSectionFilter] = useState<ExamModuleId | "all">(
    "all"
  );

  const filteredItems = useMemo(() => {
    return result.gradedQuestions.filter((item) => {
      if (
        sectionFilter !== "all" &&
        item.question.sectionId !== sectionFilter
      ) {
        return false;
      }
      if (filter === "incorrect") {
        return item.isAttempted && !item.isCorrect;
      }
      if (filter === "unanswered") {
        return !item.isAttempted;
      }
      if (filter === "marked") {
        return item.isMarked;
      }
      return true;
    });
  }, [result.gradedQuestions, filter, sectionFilter]);

  const firstInterestingIdx = useMemo(() => {
    const firstMissed = result.gradedQuestions.find(
      (g) => !g.isCorrect
    );
    return firstMissed
      ? firstMissed.question.globalIndex
      : result.gradedQuestions[0]?.question.globalIndex ?? 0;
  }, [result.gradedQuestions]);

  const [selectedGlobalIdx, setSelectedGlobalIdx] =
    useState<number>(firstInterestingIdx);

  const reviewedItem =
    filteredItems.find(
      (g) => g.question.globalIndex === selectedGlobalIdx
    ) ??
    filteredItems[0] ??
    null;

  const isMultiSection = result.sectionPerformance.length > 1;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 animate-fade-in">
      {/* Main Results Summary Card */}
      <section className="rounded-xl border border-border-strong bg-surface p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-accent">
              {result.mode === "core_mock"
                ? "Core Module Mock Examination"
                : "Timed Practice"}
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
              {result.title} Results
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-border bg-surface-muted px-3 py-1 text-xs font-medium text-foreground">
              {formatExamDifficulty(result.difficulty)} · {result.totalQuestions}{" "}
              Questions
            </span>
            {result.autoSubmitted && (
              <span className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800">
                Auto-Submitted (Time Expired)
              </span>
            )}
          </div>
        </div>

        {/* 6 Required Key Metrics */}
        <div className="mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-lg border border-border bg-background p-3.5">
            <p className="text-xs font-medium text-muted">Attempted</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-foreground">
              {result.attemptedCount}
              <span className="text-xs font-normal text-muted">
                /{result.totalQuestions}
              </span>
            </p>
          </div>
          <div className="rounded-lg border border-border bg-background p-3.5">
            <p className="text-xs font-medium text-muted">Correct</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-success">
              {result.correctCount}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-background p-3.5">
            <p className="text-xs font-medium text-muted">Incorrect</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-danger">
              {result.incorrectCount}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-background p-3.5">
            <p className="text-xs font-medium text-muted">Unanswered</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-muted">
              {result.unansweredCount}
            </p>
          </div>
          <div className="rounded-lg border border-accent-border bg-accent-soft/50 p-3.5">
            <p className="text-xs font-medium text-accent">Accuracy</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-foreground">
              {result.accuracy}%
            </p>
          </div>
          <div className="rounded-lg border border-border bg-background p-3.5">
            <p className="text-xs font-medium text-muted">Time Taken</p>
            <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-foreground">
              {formatElapsedReadable(result.timeTakenMs)}
            </p>
          </div>
        </div>

        {/* Section-Wise Performance Breakdown */}
        {isMultiSection && (
          <div className="mt-7 border-t border-border pt-6">
            <h2 className="text-sm font-semibold text-foreground">
              Section-Wise Performance
            </h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {result.sectionPerformance.map((sec) => (
                <div
                  key={sec.sectionId}
                  className="rounded-lg border border-border bg-background p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-foreground">
                      {sec.sectionTitle}
                    </p>
                    <span className="font-mono text-sm font-semibold text-accent">
                      {sec.accuracy}%
                    </span>
                  </div>
                  <div className="mt-2.5 grid grid-cols-3 gap-2 border-t border-border/70 pt-2.5 text-xs">
                    <div>
                      <span className="text-muted">Correct</span>
                      <p className="font-mono font-semibold text-success">
                        {sec.correctCount}/{sec.totalQuestions}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted">Wrong</span>
                      <p className="font-mono font-semibold text-danger">
                        {sec.incorrectCount}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted">Skipped</span>
                      <p className="font-mono font-semibold text-muted">
                        {sec.unansweredCount}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Primary Actions */}
        <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-border pt-6">
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 rounded-md bg-accent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 cursor-pointer"
          >
            <span>{retryLabel}</span>
            <span aria-hidden="true">→</span>
          </button>
          {secondaryAction && (
            <button
              type="button"
              onClick={secondaryAction.onClick}
              className="inline-flex items-center rounded-md border border-border-strong bg-surface px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-surface-muted cursor-pointer"
            >
              {secondaryAction.label}
            </button>
          )}
          <Link
            href="/"
            className="ml-auto text-sm font-medium text-muted transition-colors hover:text-foreground"
          >
            Return to Dashboard
          </Link>
        </div>
      </section>

      {/* Question-by-Question Review */}
      <section className="rounded-xl border border-border bg-surface p-6 sm:p-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Question-by-Question Review
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              Inspect every item, your selected response, the correct answer,
              and its explanation.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "all", label: `All (${result.totalQuestions})` },
                {
                  id: "incorrect",
                  label: `Incorrect (${result.incorrectCount})`,
                },
                {
                  id: "unanswered",
                  label: `Skipped (${result.unansweredCount})`,
                },
                {
                  id: "marked",
                  label: `Marked (${
                    result.gradedQuestions.filter((g) => g.isMarked).length
                  })`,
                },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  filter === f.id
                    ? "border-accent bg-accent-soft text-accent"
                    : "border-border bg-background text-muted hover:text-foreground"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {isMultiSection && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSectionFilter("all")}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                sectionFilter === "all"
                  ? "bg-foreground text-surface"
                  : "bg-surface-muted text-muted hover:text-foreground"
              }`}
            >
              All Sections
            </button>
            {result.sectionPerformance.map((sec) => (
              <button
                key={sec.sectionId}
                type="button"
                onClick={() => setSectionFilter(sec.sectionId)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  sectionFilter === sec.sectionId
                    ? "bg-foreground text-surface"
                    : "bg-surface-muted text-muted hover:text-foreground"
                }`}
              >
                {sec.sectionTitle}
              </button>
            ))}
          </div>
        )}

        {filteredItems.length === 0 ? (
          <div className="mt-6 rounded-lg border border-border bg-background p-6 text-center text-sm text-muted">
            No questions match this filter.
          </div>
        ) : (
          <>
            <div
              role="tablist"
              aria-label="Questions for review"
              className="mt-4 grid grid-cols-10 gap-1.5"
            >
              {filteredItems.map((item) => {
                const gIdx = item.question.globalIndex;
                const isSelected = reviewedItem?.question.globalIndex === gIdx;

                let tileClass =
                  "border-border bg-surface-muted text-muted hover:border-border-strong";
                if (item.isCorrect) {
                  tileClass = isSelected
                    ? "border-success bg-success text-white"
                    : "border-success-border bg-success-soft text-success hover:border-success";
                } else if (item.isAttempted) {
                  tileClass = isSelected
                    ? "border-danger bg-danger text-white"
                    : "border-danger-border bg-danger-soft text-danger hover:border-danger";
                } else if (isSelected) {
                  tileClass = "border-foreground bg-foreground text-surface";
                }

                return (
                  <button
                    key={item.question.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setSelectedGlobalIdx(gIdx)}
                    className={`relative flex h-8 items-center justify-center rounded-md border font-mono text-xs font-semibold transition-all cursor-pointer ${tileClass}`}
                  >
                    {gIdx + 1}
                    {item.isMarked && (
                      <span
                        aria-hidden="true"
                        className="absolute right-0.5 top-0.5 h-1.5 w-1.5 rounded-full bg-amber-500"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {reviewedItem && (
              <div className="mt-6 space-y-5 border-t border-border pt-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-muted">
                      QUESTION {reviewedItem.question.globalIndex + 1} OF{" "}
                      {result.totalQuestions}
                    </span>
                    <span className="rounded bg-surface-muted px-2 py-0.5 text-xs font-medium text-foreground">
                      {reviewedItem.question.sectionTitle}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-muted">
                      Your choice:{" "}
                      <span className="font-mono font-semibold text-foreground">
                        {reviewedItem.question.kind === "figure-sequences"
                          ? reviewedItem.selectedAnswer
                            ? formatFigurePairDisplay(reviewedItem.selectedAnswer)
                            : "Unanswered"
                          : reviewedItem.selectedAnswer ?? "Unanswered"}
                      </span>
                    </span>
                    <span className="text-xs text-muted">·</span>
                    <span className="text-xs text-muted">
                      Correct:{" "}
                      <span className="font-mono font-semibold text-success">
                        {reviewedItem.question.kind === "figure-sequences"
                          ? formatFigurePairDisplay(
                              reviewedItem.question.correctAnswer
                            )
                          : reviewedItem.question.correctAnswer}
                      </span>
                    </span>
                    <span
                      className={`ml-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        reviewedItem.isCorrect
                          ? "bg-success-soft text-success"
                          : reviewedItem.isAttempted
                          ? "bg-danger-soft text-danger"
                          : "bg-surface-muted text-muted"
                      }`}
                    >
                      {reviewedItem.isCorrect
                        ? "Correct"
                        : reviewedItem.isAttempted
                        ? "Incorrect"
                        : "Unanswered"}
                    </span>
                  </div>
                </div>

                <ExamQuestionView
                  key={reviewedItem.question.id}
                  question={reviewedItem.question}
                  selectedAnswer={reviewedItem.selectedAnswer}
                  revealSolution={true}
                />
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
