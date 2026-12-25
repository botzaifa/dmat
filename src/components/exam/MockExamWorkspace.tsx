"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  createCoreMockExamSession,
  createSubjectMockExamSession,
} from "@/lib/exam/generator";
import { toHistorySummary } from "@/lib/exam/grading";
import {
  formatExamDifficulty,
  getExamServerSnapshot,
  getExamStorageSnapshot,
  saveActiveFullExamFlow,
  saveActiveMockExamSession,
  saveExamHistorySummary,
  subscribeExamStorage,
} from "@/lib/exam/storage";
import {
  CORE_MODULE_BLUEPRINT,
  CORE_TO_SUBJECT_BREAK_MINUTES,
  formatDurationClock,
  formatElapsedReadable,
  getRemainingMs,
  isSessionExpired,
  SUBJECT_MOCK_DURATION_MINUTES,
  SUBJECT_MODULE_BLUEPRINT,
} from "@/lib/exam/timer";
import type {
  CompletedExamResult,
  ExamDifficultyChoice,
  FullExamFlowState,
} from "@/lib/exam/types";
import {
  SUBJECT_DISCIPLINES,
  SUBJECT_DISCIPLINE_LABELS,
  type SubjectDisciplineFilter,
  type SubjectTierFilter,
} from "@/lib/subject-module/types";
import { ExamHistoryPanel } from "./ExamHistoryPanel";
import { ExamResults } from "./ExamResults";
import { ExamRunner } from "./ExamRunner";

type ExamChoice = "core_mock" | "subject_mock" | "full_exam";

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

const SUBJECT_TIER_CHOICES: {
  id: SubjectTierFilter;
  title: string;
  subtitle: string;
}[] = [
  {
    id: "mixed",
    title: "Basic + Advanced",
    subtitle: "Official two-part Subject Module (Basic Tasks first, then Advanced).",
  },
  {
    id: "basic",
    title: "Basic Tasks Only",
    subtitle: "Interdisciplinary tasks covering all 5 STEM fields.",
  },
  {
    id: "advanced",
    title: "Advanced Tasks Only",
    subtitle: "Deep analytical engineering and science problems.",
  },
];

function InterModuleBreakScreen({
  flow,
  onStartSubjectNow,
  onFinishCoreOnly,
}: {
  flow: FullExamFlowState;
  onStartSubjectNow: () => void;
  onFinishCoreOnly: () => void;
}) {
  const [fallbackDeadline] = useState<number>(() => Date.now());
  const deadline = flow.breakDeadlineAt ?? fallbackDeadline;
  const [remainingMs, setRemainingMs] = useState<number>(() =>
    getRemainingMs(deadline)
  );

  useEffect(() => {
    const tick = () => {
      const rem = getRemainingMs(deadline);
      setRemainingMs(rem);
      if (isSessionExpired(deadline)) {
        onStartSubjectNow();
      }
    };

    const id = window.setInterval(tick, 250);
    window.addEventListener("focus", tick);
    window.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("focus", tick);
      window.removeEventListener("visibilitychange", tick);
    };
  }, [deadline, onStartSubjectNow]);

  const core = flow.coreResult;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 animate-fade-in">
      <section className="rounded-xl border border-border-strong bg-surface p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
          <div>
            <p className="text-xs font-semibold text-accent">
              Full dMAT Examination · Stage 2 of 3
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
              Inter-Module Break ({CORE_TO_SUBJECT_BREAK_MINUTES} Minutes)
            </h1>
            <p className="mt-1.5 text-sm text-muted">
              Your Core Module responses are saved. Take up to 30 minutes before
              starting the 90-minute Subject Module, or begin immediately.
            </p>
          </div>
          <div className="rounded-lg border border-accent-border bg-accent-soft px-4 py-2.5 text-center">
            <p className="text-[11px] font-medium text-accent">
              Break Remaining
            </p>
            <p className="font-mono text-2xl font-semibold tabular-nums text-foreground">
              {formatDurationClock(remainingMs)}
            </p>
          </div>
        </div>

        {core && (
          <div className="rounded-lg border border-border bg-background p-4">
            <p className="text-xs font-semibold text-foreground">
              Core Module Submitted
            </p>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <p className="text-xs text-muted">Score</p>
                <p className="font-mono text-lg font-semibold text-foreground">
                  {core.correctCount} / {core.totalQuestions}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted">Accuracy</p>
                <p className="font-mono text-lg font-semibold text-accent">
                  {core.accuracy}%
                </p>
              </div>
              <div>
                <p className="text-xs text-muted">Attempted</p>
                <p className="font-mono text-lg font-semibold text-foreground">
                  {core.attemptedCount}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted">Time Taken</p>
                <p className="font-mono text-lg font-semibold text-foreground">
                  {formatElapsedReadable(core.timeTakenMs)}
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="rounded-lg border border-border bg-background p-4 text-xs text-muted space-y-1.5">
          <p className="font-semibold text-foreground">
            Up Next: Subject Module ({SUBJECT_MOCK_DURATION_MINUTES} Minutes)
          </p>
          <p>
            Configuration:{" "}
            <strong className="font-medium text-foreground">
              {flow.subjectTier === "mixed"
                ? "Basic + Advanced Tasks"
                : flow.subjectTier === "basic"
                ? "Basic Tasks"
                : "Advanced Tasks"}
            </strong>{" "}
            ·{" "}
            <strong className="font-medium text-foreground">
              {flow.subjectDiscipline === "all"
                ? "All 5 STEM Disciplines"
                : SUBJECT_DISCIPLINE_LABELS[flow.subjectDiscipline]}
            </strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={onFinishCoreOnly}
            className="rounded-md border border-border-strong bg-surface px-4 py-2 text-xs font-medium text-muted hover:text-foreground transition-colors cursor-pointer"
          >
            End After Core Module &amp; Review Core Results
          </button>
          <button
            type="button"
            onClick={onStartSubjectNow}
            className="inline-flex items-center gap-2 rounded-md bg-accent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover cursor-pointer"
          >
            Start 90-Minute Subject Module Now
            <span aria-hidden="true">-&gt;</span>
          </button>
        </div>
      </section>
    </div>
  );
}

export function MockExamWorkspace() {
  const [examChoice, setExamChoice] = useState<ExamChoice>("core_mock");
  const [selectedDifficulty, setSelectedDifficulty] =
    useState<ExamDifficultyChoice>("mixed");
  const [subjectTier, setSubjectTier] = useState<SubjectTierFilter>("mixed");
  const [subjectDiscipline, setSubjectDiscipline] =
    useState<SubjectDisciplineFilter>("all");
  const [singleResult, setSingleResult] = useState<CompletedExamResult | null>(
    null
  );
  const [fullReport, setFullReport] = useState<{
    core: CompletedExamResult;
    subject: CompletedExamResult;
  } | null>(null);
  const [fullReportTab, setFullReportTab] = useState<"core" | "subject">(
    "core"
  );

  const examSnapshot = useSyncExternalStore(
    subscribeExamStorage,
    getExamStorageSnapshot,
    getExamServerSnapshot
  );

  const activeMockExam = examSnapshot.activeMockExam;
  const activeFullExam = examSnapshot.activeFullExam;
  const mockHistory = examSnapshot.history.filter(
    (h) => h.mode !== "timed_module"
  );
  const allExamAndTimedHistory = examSnapshot.history;

  const startCoreMock = useCallback(
    (difficulty: ExamDifficultyChoice = selectedDifficulty) => {
      saveActiveFullExamFlow(null);
      setFullReport(null);
      setSingleResult(null);
      const session = createCoreMockExamSession({ difficulty });
      saveActiveMockExamSession(session);
    },
    [selectedDifficulty]
  );

  const startSubjectMock = useCallback(
    (
      tier: SubjectTierFilter = subjectTier,
      discipline: SubjectDisciplineFilter = subjectDiscipline
    ) => {
      saveActiveFullExamFlow(null);
      setFullReport(null);
      setSingleResult(null);
      const session = createSubjectMockExamSession({ tier, discipline });
      saveActiveMockExamSession(session);
    },
    [subjectTier, subjectDiscipline]
  );

  const startFullExam = useCallback(() => {
    const flowId = `full-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const flow: FullExamFlowState = {
      id: flowId,
      stage: "core",
      coreDifficulty: selectedDifficulty,
      subjectTier,
      subjectDiscipline,
      coreResult: null,
      breakStartedAt: null,
      breakDeadlineAt: null,
    };
    setFullReport(null);
    setSingleResult(null);
    saveActiveFullExamFlow(flow);
    const coreSession = createCoreMockExamSession({
      difficulty: selectedDifficulty,
      mode: "full_exam",
      title: "Full dMAT Exam · Part 1: Core Module",
    });
    saveActiveMockExamSession(coreSession);
  }, [selectedDifficulty, subjectTier, subjectDiscipline]);

  const handleLaunchSubjectStageFromBreak = useCallback(() => {
    if (!activeFullExam) return;
    const subjectSession = createSubjectMockExamSession({
      tier: activeFullExam.subjectTier,
      discipline: activeFullExam.subjectDiscipline,
      mode: "full_exam",
      title: "Full dMAT Exam · Part 2: Subject Module",
    });
    saveActiveFullExamFlow({
      ...activeFullExam,
      stage: "subject",
    });
    saveActiveMockExamSession(subjectSession);
  }, [activeFullExam]);

  const handleEndAfterCoreOnly = useCallback(() => {
    if (!activeFullExam?.coreResult) {
      saveActiveFullExamFlow(null);
      return;
    }
    const coreRes = activeFullExam.coreResult;
    saveActiveFullExamFlow(null);
    saveActiveMockExamSession(null);
    setSingleResult(coreRes);
  }, [activeFullExam]);

  // 1. Combined Full Exam Completed Report
  if (fullReport) {
    const totalCorrect =
      fullReport.core.correctCount + fullReport.subject.correctCount;
    const totalQuestions =
      fullReport.core.totalQuestions + fullReport.subject.totalQuestions;
    const combinedAccuracy =
      totalQuestions > 0
        ? Math.round((totalCorrect / totalQuestions) * 100)
        : 0;
    const totalTimeMs =
      fullReport.core.timeTakenMs + fullReport.subject.timeTakenMs;

    return (
      <div className="mx-auto w-full max-w-5xl space-y-6 animate-fade-in">
        <section className="rounded-xl border border-border-strong bg-surface p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
            <div>
              <p className="text-xs font-semibold text-accent">
                Full dMAT Examination Completed
              </p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
                Combined Core &amp; Subject Module Report
              </h1>
              <p className="mt-1 text-sm text-muted">
                Active exam time across both 90-minute modules:{" "}
                <strong className="font-medium text-foreground">
                  {formatElapsedReadable(totalTimeMs)}
                </strong>
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={startFullExam}
                className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover cursor-pointer"
              >
                Retake Full dMAT Exam
              </button>
              <button
                type="button"
                onClick={() => setFullReport(null)}
                className="rounded-md border border-border-strong bg-surface px-4 py-2 text-sm font-medium text-foreground hover:bg-surface-muted cursor-pointer"
              >
                Exam Overview
              </button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg border border-accent-border bg-accent-soft/55 p-4">
              <p className="text-xs text-muted">Combined Score</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-foreground">
                {totalCorrect} / {totalQuestions}
              </p>
              <p className="mt-0.5 font-mono text-sm font-semibold text-accent">
                {combinedAccuracy}% accuracy
              </p>
            </div>
            <div className="rounded-lg border border-border bg-background p-4">
              <p className="text-xs text-muted">Core Module (90 min)</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-foreground">
                {fullReport.core.correctCount} /{" "}
                {fullReport.core.totalQuestions}
              </p>
              <p className="mt-0.5 font-mono text-xs text-muted">
                {fullReport.core.accuracy}% ·{" "}
                {formatElapsedReadable(fullReport.core.timeTakenMs)}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-background p-4">
              <p className="text-xs text-muted">Subject Module (90 min)</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-foreground">
                {fullReport.subject.correctCount} /{" "}
                {fullReport.subject.totalQuestions}
              </p>
              <p className="mt-0.5 font-mono text-xs text-muted">
                {fullReport.subject.accuracy}% ·{" "}
                {formatElapsedReadable(fullReport.subject.timeTakenMs)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 border-t border-border pt-4">
            <button
              type="button"
              onClick={() => setFullReportTab("core")}
              className={`rounded-md border px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                fullReportTab === "core"
                  ? "border-accent bg-accent text-white"
                  : "border-border-strong bg-background text-foreground hover:border-accent"
              }`}
            >
              Core Module Review ({fullReport.core.totalQuestions} Q)
            </button>
            <button
              type="button"
              onClick={() => setFullReportTab("subject")}
              className={`rounded-md border px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                fullReportTab === "subject"
                  ? "border-accent bg-accent text-white"
                  : "border-border-strong bg-background text-foreground hover:border-accent"
              }`}
            >
              Subject Module Review ({fullReport.subject.totalQuestions} Q)
            </button>
          </div>
        </section>

        <ExamResults
          result={fullReportTab === "core" ? fullReport.core : fullReport.subject}
          onRetry={startFullExam}
          retryLabel="Start Another Full dMAT Exam"
          secondaryAction={{
            label: "Examination Overview & History",
            onClick: () => setFullReport(null),
          }}
        />
      </div>
    );
  }

  // 2. Single Mock Exam Completed Result
  if (singleResult) {
    return (
      <ExamResults
        result={singleResult}
        onRetry={() => {
          if (singleResult.mode === "subject_mock") {
            startSubjectMock(subjectTier, subjectDiscipline);
          } else {
            startCoreMock(singleResult.difficulty);
          }
        }}
        retryLabel={
          singleResult.mode === "subject_mock"
            ? "Start Another Subject Mock Examination"
            : "Start Another Core Mock Examination"
        }
        secondaryAction={{
          label: "Examination Overview & History",
          onClick: () => setSingleResult(null),
        }}
      />
    );
  }

  // 3. Active Mock Exam Runner (Core Mock, Subject Mock, or active Full Exam stage)
  if (activeMockExam) {
    return (
      <ExamRunner
        key={activeMockExam.id}
        initialSession={activeMockExam}
        onPersistSession={(updated) => saveActiveMockExamSession(updated)}
        onComplete={(result) => {
          saveExamHistorySummary(toHistorySummary(result));
          saveActiveMockExamSession(null);

          if (activeFullExam && activeFullExam.stage === "core") {
            const now = Date.now();
            saveActiveFullExamFlow({
              ...activeFullExam,
              stage: "break",
              coreResult: result,
              breakStartedAt: now,
              breakDeadlineAt: now + CORE_TO_SUBJECT_BREAK_MINUTES * 60 * 1000,
            });
            return;
          }

          if (
            activeFullExam &&
            activeFullExam.stage === "subject" &&
            activeFullExam.coreResult
          ) {
            const coreRes = activeFullExam.coreResult;
            saveActiveFullExamFlow(null);
            setFullReportTab("core");
            setFullReport({ core: coreRes, subject: result });
            return;
          }

          setSingleResult(result);
        }}
      />
    );
  }

  // 4. Inter-Module Break Screen (Full Exam stage 2)
  if (activeFullExam && activeFullExam.stage === "break") {
    return (
      <InterModuleBreakScreen
        flow={activeFullExam}
        onStartSubjectNow={handleLaunchSubjectStageFromBreak}
        onFinishCoreOnly={handleEndAfterCoreOnly}
      />
    );
  }

  const coreTotalQuestions = CORE_MODULE_BLUEPRINT.sections.reduce(
    (acc, s) => acc + s.questionCount,
    0
  );
  const subjectTotalQuestions = SUBJECT_MODULE_BLUEPRINT.sections.reduce(
    (acc, s) => acc + s.questionCount,
    0
  );

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 animate-fade-in">
      {/* Header & Breadcrumb */}
      <div>
        <nav aria-label="Breadcrumb" className="text-xs text-muted">
          <Link href="/" className="hover:text-foreground transition-colors">
            Overview
          </Link>
          <span className="mx-2">/</span>
          <span className="font-medium text-foreground">
            Mock Examinations
          </span>
        </nav>

        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              dMAT Mock Examinations
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">
              Simulate the 90-minute Core Module, the 90-minute Subject Module,
              or the complete dMAT examination with the 30-minute break.
            </p>
          </div>
          <span className="inline-flex w-fit items-center rounded-md border border-accent-border bg-accent-soft px-3 py-1 font-mono text-xs font-semibold text-accent">
            Core 90m · Break 30m · Subject 90m
          </span>
        </div>
      </div>

      {/* Mode Switcher + Configuration Card */}
      <section className="rounded-xl border border-border-strong bg-surface p-6 sm:p-8 space-y-7">
        {/* Examination Mode Selector */}
        <div>
          <h2 className="text-base font-semibold text-foreground">
            Select Examination Format
          </h2>
          <div
            role="radiogroup"
            aria-label="Mock examination mode"
            className="mt-3 grid gap-3 sm:grid-cols-3"
          >
            {(
              [
                {
                  id: "core_mock",
                  title: "Core Module Mock",
                  badge: `90 min · ${coreTotalQuestions} Q`,
                  desc: "Figure Sequences, Mathematical Equations, and Latin Squares under one shared clock.",
                },
                {
                  id: "subject_mock",
                  title: "Subject Module Mock",
                  badge: `90 min · ~${subjectTotalQuestions} Q`,
                  desc: "Interdisciplinary Basic Tasks and major-specific Advanced Tasks across 5 STEM fields.",
                },
                {
                  id: "full_exam",
                  title: "Full dMAT Examination",
                  badge: "90m + 30m + 90m",
                  desc: "Sequential Core Module, 30-minute break timer, and Subject Module with combined scoring.",
                },
              ] as const
            ).map((mode) => {
              const isSelected = examChoice === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setExamChoice(mode.id)}
                  className={`flex flex-col rounded-lg border p-4 text-left transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
                    isSelected
                      ? "border-accent bg-accent-soft/55 ring-1 ring-accent"
                      : "border-border bg-background hover:border-border-strong hover:bg-surface"
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-foreground">
                      {mode.title}
                    </span>
                    <span
                      className={`font-mono text-[11px] font-medium shrink-0 ${
                        isSelected ? "text-accent" : "text-muted"
                      }`}
                    >
                      {mode.badge}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-muted">
                    {mode.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Core Difficulty Configuration (shown for Core Mock and Full Exam) */}
        {(examChoice === "core_mock" || examChoice === "full_exam") && (
          <div className="border-t border-border pt-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-foreground">
                Core Module Difficulty Mix
              </h3>
              <span className="text-xs text-muted">
                Figure Sequences · Mathematical Equations · Latin Squares
              </span>
            </div>

            <div
              role="radiogroup"
              aria-label="Core module difficulty mix"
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
                    className={`flex flex-col rounded-lg border p-3.5 text-left transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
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
        )}

        {/* Subject Module Configuration (shown for Subject Mock and Full Exam) */}
        {(examChoice === "subject_mock" || examChoice === "full_exam") && (
          <div className="border-t border-border pt-6 space-y-5">
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                Subject Module Task Level
              </h3>
              <div
                role="radiogroup"
                aria-label="Subject module task tier"
                className="mt-3 grid gap-3 sm:grid-cols-3"
              >
                {SUBJECT_TIER_CHOICES.map((opt) => {
                  const isSelected = subjectTier === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => setSubjectTier(opt.id)}
                      className={`flex flex-col rounded-lg border p-3.5 text-left transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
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

            <div>
              <h3 className="text-sm font-semibold text-foreground">
                Subject Discipline Filter
              </h3>
              <div
                role="radiogroup"
                aria-label="Subject module discipline"
                className="mt-2.5 grid gap-2 sm:grid-cols-3"
              >
                {(
                  [
                    { id: "all" as const, label: "All 5 STEM Disciplines" },
                    ...SUBJECT_DISCIPLINES.map((id) => ({
                      id,
                      label: SUBJECT_DISCIPLINE_LABELS[id],
                    })),
                  ] as const
                ).map((opt) => {
                  const isSelected = subjectDiscipline === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => setSubjectDiscipline(opt.id)}
                      className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-xs font-medium transition-all cursor-pointer ${
                        isSelected
                          ? "border-accent bg-accent-soft/55 text-foreground ring-1 ring-accent"
                          : "border-border bg-background text-muted hover:border-border-strong hover:text-foreground"
                      }`}
                    >
                      <span>{opt.label}</span>
                      <span
                        className={`h-2.5 w-2.5 rounded-full border ${
                          isSelected
                            ? "border-accent bg-accent"
                            : "border-border-strong bg-surface"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Examination Rules Summary */}
        <div className="rounded-lg border border-border bg-background p-4 text-xs leading-relaxed text-muted">
          <p className="font-semibold text-foreground">Examination Rules</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-4">
            <li>
              Official duration is{" "}
              <strong className="font-medium text-foreground">
                90 minutes
              </strong>{" "}
              per module, with an optional{" "}
              <strong className="font-medium text-foreground">
                30-minute break
              </strong>{" "}
              between Core and Subject in the Full Examination.
            </li>
            <li>
              Official test guidance: no written notes are permitted during the
              test, and guessing is recommended rather than leaving items blank.
            </li>
            <li>
              Correctness, answers, and solutions stay hidden until submission or
              deadline expiration, and timers persist across page reloads.
            </li>
          </ul>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
          <div className="text-xs text-muted">
            {examChoice === "core_mock" && (
              <>
                Core Module ·{" "}
                <span className="font-medium text-foreground">
                  {formatExamDifficulty(selectedDifficulty)}
                </span>{" "}
                · 90:00 timer
              </>
            )}
            {examChoice === "subject_mock" && (
              <>
                Subject Module ·{" "}
                <span className="font-medium text-foreground">
                  {subjectTier === "mixed"
                    ? "Basic + Advanced"
                    : subjectTier === "basic"
                    ? "Basic Only"
                    : "Advanced Only"}
                </span>{" "}
                ·{" "}
                {subjectDiscipline === "all"
                  ? "All 5 Fields"
                  : SUBJECT_DISCIPLINE_LABELS[subjectDiscipline]}{" "}
                · 90:00 timer
              </>
            )}
            {examChoice === "full_exam" && (
              <>
                Full dMAT Exam ·{" "}
                <span className="font-medium text-foreground">
                  Core (90m) -&gt; Break (30m) -&gt; Subject (90m)
                </span>
              </>
            )}
          </div>

          {examChoice === "core_mock" && (
            <button
              type="button"
              onClick={() => startCoreMock(selectedDifficulty)}
              className="inline-flex items-center gap-2 rounded-md bg-accent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              Start 90-Minute Core Examination
              <span aria-hidden="true">-&gt;</span>
            </button>
          )}
          {examChoice === "subject_mock" && (
            <button
              type="button"
              onClick={() => startSubjectMock(subjectTier, subjectDiscipline)}
              className="inline-flex items-center gap-2 rounded-md bg-accent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              Start 90-Minute Subject Examination
              <span aria-hidden="true">-&gt;</span>
            </button>
          )}
          {examChoice === "full_exam" && (
            <button
              type="button"
              onClick={startFullExam}
              className="inline-flex items-center gap-2 rounded-md bg-accent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              Start Full dMAT Examination
              <span aria-hidden="true">-&gt;</span>
            </button>
          )}
        </div>
      </section>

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
