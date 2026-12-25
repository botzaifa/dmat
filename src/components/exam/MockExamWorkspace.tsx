"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { createCoreMockExamSession } from "@/lib/exam/generator";
import { toHistorySummary } from "@/lib/exam/grading";
import {
  formatExamDifficulty,
  getExamServerSnapshot,
  getExamStorageSnapshot,
  saveActiveMockExamSession,
  saveExamHistorySummary,
  subscribeExamStorage,
} from "@/lib/exam/storage";
import { CORE_MODULE_BLUEPRINT } from "@/lib/exam/timer";
import type {
  CompletedExamResult,
  ExamDifficultyChoice,
} from "@/lib/exam/types";
import { ExamHistoryPanel } from "./ExamHistoryPanel";
import { ExamResults } from "./ExamResults";
import { ExamRunner } from "./ExamRunner";

const DIFFICULTY_CHOICES: {
  id: ExamDifficultyChoice;
  title: string;
  subtitle: string;
}[] = [
  {
    id: "mixed",
    title: "Mixed (Exam Standard)",
    subtitle: "Balanced progression of Easy, Medium, and Hard items per section.",
  },
  {
    id: "easy",
    title: "Easy",
    subtitle: "Foundational items across all three Core Module sections.",
  },
  {
    id: "medium",
    title: "Medium",
    subtitle: "Moderate multi-step deduction and algebraic reasoning.",
  },
  {
    id: "hard",
    title: "Hard",
    subtitle: "Challenging multi-transform patterns, systems, and sparse grids.",
  },
];

export function MockExamWorkspace() {
  const [selectedDifficulty, setSelectedDifficulty] =
    useState<ExamDifficultyChoice>("mixed");
  const [mockResult, setMockResult] = useState<CompletedExamResult | null>(
    null
  );

  const examSnapshot = useSyncExternalStore(
    subscribeExamStorage,
    getExamStorageSnapshot,
    getExamServerSnapshot
  );

  const activeMockExam = examSnapshot.activeMockExam;
  const mockHistory = examSnapshot.history.filter(
    (h) => h.mode === "core_mock"
  );
  const allExamAndTimedHistory = examSnapshot.history;

  const startMockExam = useCallback(
    (difficulty: ExamDifficultyChoice = selectedDifficulty) => {
      const session = createCoreMockExamSession({ difficulty });
      setMockResult(null);
      saveActiveMockExamSession(session);
    },
    [selectedDifficulty]
  );

  // Active Mock Exam takes full focus
  if (mockResult) {
    return (
      <ExamResults
        result={mockResult}
        onRetry={() => startMockExam(mockResult.difficulty)}
        retryLabel="Start Another Core Mock Examination"
        secondaryAction={{
          label: "Examination Overview & History",
          onClick: () => setMockResult(null),
        }}
      />
    );
  }

  if (activeMockExam) {
    return (
      <ExamRunner
        key={activeMockExam.id}
        initialSession={activeMockExam}
        onPersistSession={(updated) => saveActiveMockExamSession(updated)}
        onComplete={(result) => {
          saveExamHistorySummary(toHistorySummary(result));
          saveActiveMockExamSession(null);
          setMockResult(result);
        }}
      />
    );
  }

  const totalQuestions = CORE_MODULE_BLUEPRINT.sections.reduce(
    (acc, s) => acc + s.questionCount,
    0
  );

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 animate-fade-in">
      {/* Header & Breadcrumb */}
      <div>
        <nav aria-label="Breadcrumb" className="text-xs text-muted">
          <Link href="/" className="hover:text-foreground transition-colors">
            Overview
          </Link>
          <span className="mx-2">/</span>
          <span className="font-medium text-foreground">
            Core Module Mock Examination
          </span>
        </nav>

        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-accent">
              Examination Simulator
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              dMAT Core Module Mock Examination
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">
              Simulate the official 90-minute dMAT Core Module in a single
              timed examination combining Figure Sequences, Mathematical
              Equations, and Latin Squares.
            </p>
          </div>
          <span className="inline-flex w-fit items-center rounded-md border border-accent-border bg-accent-soft px-3 py-1 font-mono text-xs font-semibold text-accent">
            90 Minutes · {totalQuestions} Questions
          </span>
        </div>
      </div>

      {/* Examination Briefing & Launch Card */}
      <section className="rounded-xl border border-border-strong bg-surface p-6 sm:p-8">
        <div className="border-b border-border pb-5">
          <h2 className="text-base font-semibold text-foreground">
            Examination Structure
          </h2>
          <p className="mt-1 text-xs text-muted">
            All three sections share one continuous 90-minute countdown timer.
            You may navigate freely between questions and sections without
            pausing the clock.
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {CORE_MODULE_BLUEPRINT.sections.map((sec, idx) => (
              <div
                key={sec.moduleId}
                className="rounded-lg border border-border bg-background p-4"
              >
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Section {idx + 1}
                </p>
                <p className="mt-1 text-sm font-semibold text-foreground">
                  {sec.title}
                </p>
                <p className="mt-1 font-mono text-xs text-accent">
                  {sec.questionCount} Questions
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Difficulty Configuration */}
        <div className="mt-6">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-foreground">
              Select Question Difficulty Mix
            </h3>
            <span className="text-xs text-muted">
              Generated fresh on start
            </span>
          </div>

          <div
            role="radiogroup"
            aria-label="Examination difficulty mix"
            className="mt-3 grid gap-3 sm:grid-cols-2"
          >
            {DIFFICULTY_CHOICES.map((opt) => {
              const isSelected = selectedDifficulty === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setSelectedDifficulty(opt.id)}
                  className={`flex flex-col rounded-lg border p-4 text-left transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
                    isSelected
                      ? "border-accent bg-accent-soft/55 ring-1 ring-accent"
                      : "border-border bg-background hover:border-border-strong hover:bg-surface"
                  }`}
                >
                  <span className="text-sm font-semibold text-foreground">
                    {opt.title}
                  </span>
                  <span className="mt-1 text-xs leading-relaxed text-muted">
                    {opt.subtitle}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Examination Rules Summary */}
        <div className="mt-6 rounded-lg border border-border bg-background p-4 text-xs leading-relaxed text-muted">
          <p className="font-semibold text-foreground">Examination Rules</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-4">
            <li>
              Total duration is{" "}
              <strong className="font-medium text-foreground">
                90 minutes
              </strong>{" "}
              shared across all {totalQuestions} questions (nominal subtest pace
              in the official guide is ~25 minutes per 20-question section).
            </li>
            <li>
              Official test guidance: no written notes are permitted during the
              exam, and unanswered items should be guessed if you are unsure.
            </li>
            <li>
              Correctness, answers, and solutions remain hidden until you submit
              or the timer expires.
            </li>
            <li>
              Your progress and timer continue accurately across page reloads and
              auto-submit if time runs out.
            </li>
          </ul>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
          <div className="text-xs text-muted">
            Selected:{" "}
            <span className="font-medium text-foreground">
              {formatExamDifficulty(selectedDifficulty)}
            </span>{" "}
            · 90:00 shared timer
          </div>
          <button
            type="button"
            onClick={() => startMockExam(selectedDifficulty)}
            className="inline-flex items-center gap-2 rounded-md bg-accent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 cursor-pointer"
          >
            <span>Start 90-Minute Core Examination</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </section>

      {/* Future Full-Exam Compatibility Note */}
      <div className="rounded-xl border border-border bg-surface/70 px-5 py-4 text-xs text-muted">
        <span className="font-semibold text-foreground">
          Full dMAT Examination Roadmap:
        </span>{" "}
        The Subject Module (General Academic Module · 90 minutes) will integrate
        alongside this Core Module with the official 30-minute inter-module
        break in a future update.
      </div>

      {/* Examination & Timed Practice History */}
      <ExamHistoryPanel
        history={mockHistory.length > 0 ? mockHistory : allExamAndTimedHistory}
        title={
          mockHistory.length > 0
            ? "Mock Examination History"
            : "Timed & Examination History"
        }
        subtitle="Track scores, accuracy, section performance, and improvement across attempts."
      />
    </div>
  );
}
