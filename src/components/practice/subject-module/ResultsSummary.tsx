"use client";

import { useState } from "react";
import Link from "next/link";
import {
  formatDisciplineLabel,
  formatTierLabel,
} from "@/lib/subject-module/storage";
import {
  SUBJECT_DISCIPLINE_LABELS,
  SUBJECT_OPTION_LABELS,
  type AnsweredSubjectQuestion,
  type SubjectDisciplineFilter,
  type SubjectTaskUnit,
  type SubjectTierFilter,
} from "@/lib/subject-module/types";
import { StimulusRenderer } from "./StimulusRenderer";
import { SubjectDiagramSvg } from "./SubjectDiagramSvg";

interface ResultsSummaryProps {
  tier: SubjectTierFilter;
  discipline: SubjectDisciplineFilter;
  units: SubjectTaskUnit[];
  answers: AnsweredSubjectQuestion[];
  onStartNewSet: () => void;
  onChangeSettings: () => void;
}

export function ResultsSummary({
  tier,
  discipline,
  units,
  answers,
  onStartNewSet,
  onChangeSettings,
}: ResultsSummaryProps) {
  const total = answers.length;
  const correctCount = answers.filter((a) => a.isCorrect).length;
  const incorrectCount = total - correctCount;
  const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : 0;

  const firstIncorrectIdx = answers.findIndex((a) => !a.isCorrect);
  const [selectedReviewIdx, setSelectedReviewIdx] = useState<number>(
    firstIncorrectIdx !== -1 ? firstIncorrectIdx : 0
  );

  const reviewedItem = answers[selectedReviewIdx];
  const reviewedUnit = reviewedItem
    ? units.find((u) => u.id === reviewedItem.question.unitId) ?? null
    : null;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 animate-fade-in">
      {/* Main Score Card */}
      <section className="rounded-xl border border-border-strong bg-surface p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-5">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Subject Module Results
            </h1>
          </div>
          <span className="rounded-md border border-border bg-surface-muted px-3 py-1 text-xs font-medium text-foreground">
            {formatTierLabel(tier)} · {formatDisciplineLabel(discipline)} ·{" "}
            {total} Questions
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
            onClick={onStartNewSet}
            className="inline-flex items-center gap-2 rounded-md bg-accent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover cursor-pointer"
          >
            <span>Start Another Set</span>
            <span aria-hidden="true">→</span>
          </button>
          <button
            type="button"
            onClick={onChangeSettings}
            className="inline-flex items-center rounded-md border border-border-strong bg-surface px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-surface-muted cursor-pointer"
          >
            Change Subject / Tier
          </button>
          <Link
            href="/"
            className="ml-auto text-sm font-medium text-muted transition-colors hover:text-foreground"
          >
            Back to Overview
          </Link>
        </div>
      </section>

      {/* Item Review */}
      {reviewedItem && (
        <section className="rounded-xl border border-border bg-surface p-6 sm:p-8">
          <h2 className="text-base font-semibold text-foreground">
            Question Review
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            Select any item below to inspect its reference material and
            explanation.
          </p>

          <div
            role="tablist"
            aria-label="Questions in this session"
            className="mt-4 flex flex-wrap gap-1.5"
          >
            {answers.map((item, idx) => {
              const isSelected = idx === selectedReviewIdx;
              return (
                <button
                  key={item.question.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedReviewIdx(idx)}
                  className={`flex h-9 w-9 items-center justify-center rounded-md border font-mono text-xs font-semibold transition-all cursor-pointer ${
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

          <div className="mt-6 space-y-5 border-t border-border pt-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-semibold text-muted">
                  Question {selectedReviewIdx + 1} of {total}
                </span>
                <span className="rounded bg-surface-muted px-2 py-0.5 text-xs font-medium text-foreground">
                  {SUBJECT_DISCIPLINE_LABELS[reviewedItem.question.discipline]} ·{" "}
                  {reviewedItem.question.tier === "basic" ? "Basic" : "Advanced"}
                </span>
              </div>
              <span
                className={`rounded-md px-2.5 py-0.5 text-xs font-medium ${
                  reviewedItem.isCorrect
                    ? "bg-success-soft text-success"
                    : "bg-danger-soft text-danger"
                }`}
              >
                {reviewedItem.isCorrect ? "Correct" : "Incorrect"}
              </span>
            </div>

            {reviewedUnit && (
              <details className="rounded-lg border border-border bg-background p-4">
                <summary className="cursor-pointer text-xs font-semibold text-accent">
                  Reference Passage: {reviewedUnit.title}
                </summary>
                <div className="mt-3 border-t border-border pt-3">
                  <StimulusRenderer blocks={reviewedUnit.stimulus} compact />
                </div>
              </details>
            )}

            <p className="text-sm font-medium leading-relaxed text-foreground sm:text-base">
              {reviewedItem.question.prompt}
            </p>

            {reviewedItem.question.extraBlocks && (
              <StimulusRenderer
                blocks={reviewedItem.question.extraBlocks}
                compact
              />
            )}

            <div className="grid gap-2">
              {SUBJECT_OPTION_LABELS.map((label, optIdx) => {
                const isSelected = reviewedItem.selectedAnswer === label;
                const isCorrectOpt = reviewedItem.question.answer === label;
                const diag = reviewedItem.question.optionDiagrams?.[optIdx];

                let optStyle = "border-border bg-background text-muted";
                if (isCorrectOpt) {
                  optStyle =
                    "border-success bg-success-soft/50 text-foreground font-medium";
                } else if (isSelected && !reviewedItem.isCorrect) {
                  optStyle = "border-danger bg-danger-soft/50 text-danger";
                }

                return (
                  <div
                    key={label}
                    className={`rounded-lg border px-4 py-2.5 text-sm ${optStyle}`}
                  >
                    <div className="flex items-start gap-2.5">
                      <span className="font-mono font-semibold">{label})</span>
                      <div className="flex-1 space-y-2">
                        <span>{reviewedItem.question.options[optIdx]}</span>
                        {diag && <SubjectDiagramSvg spec={diag} />}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="rounded-lg border border-border bg-background p-4">
              <p className="text-xs font-semibold text-foreground">
                Solution Explanation
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-foreground/90">
                {reviewedItem.question.explanation}
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
