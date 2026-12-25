"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ExamHistoryPanel } from "@/components/exam/ExamHistoryPanel";
import { ExamResults } from "@/components/exam/ExamResults";
import { ExamRunner } from "@/components/exam/ExamRunner";
import {
  TimedModeControls,
  type PracticeModeChoice,
} from "@/components/exam/TimedModeControls";
import { createTimedModuleSession } from "@/lib/exam/generator";
import { toHistorySummary } from "@/lib/exam/grading";
import {
  getExamServerSnapshot,
  getExamStorageSnapshot,
  saveActiveTimedSession,
  saveExamHistorySummary,
  subscribeExamStorage,
} from "@/lib/exam/storage";
import type { CompletedExamResult } from "@/lib/exam/types";
import {
  DEFAULT_SUBJECT_PRACTICE_COUNT,
  generateSubjectSessionData,
} from "@/lib/subject-module/generator";
import {
  clearSubjectModuleLocalData,
  formatDisciplineLabel,
  formatTierLabel,
  getSeenSubjectSignatures,
  getSubjectServerSnapshot,
  getSubjectStorageSnapshot,
  recordSeenSubjectSignatures,
  saveActiveSubjectSession,
  saveCompletedSubjectSession,
  subscribeSubjectStorage,
} from "@/lib/subject-module/storage";
import {
  SUBJECT_DISCIPLINES,
  SUBJECT_DISCIPLINE_LABELS,
  SUBJECT_OPTION_LABELS,
  type AnsweredSubjectQuestion,
  type CompletedSubjectSessionSummary,
  type SubjectDisciplineFilter,
  type SubjectOptionLabel,
  type SubjectSessionState,
  type SubjectTierFilter,
} from "@/lib/subject-module/types";
import { ResultsSummary } from "./ResultsSummary";
import { StimulusRenderer } from "./StimulusRenderer";
import { SubjectDiagramSvg } from "./SubjectDiagramSvg";

type WorkspacePhase = "setup" | "active" | "results";

interface TierOption {
  id: SubjectTierFilter;
  title: string;
  tag: string;
  description: string;
}

const TIER_OPTIONS: readonly TierOption[] = [
  {
    id: "mixed",
    title: "Combined (Basic & Advanced)",
    tag: "Recommended",
    description:
      "Mixes interdisciplinary Basic Tasks with deeper major-specific Advanced Tasks, matching the full Subject Module structure.",
  },
  {
    id: "basic",
    title: "Basic Tasks",
    tag: "All 5 STEM fields",
    description:
      "Foundational quantitative and scientific reasoning across Chemistry, Physics, Computer Science, Electrical, and Mechanical Engineering.",
  },
  {
    id: "advanced",
    title: "Advanced Tasks",
    tag: "Major-specific",
    description:
      "Deeper engineering, thermodynamics, control systems, quantum mechanics, matrices, spectroscopy, and acid-base equilibria.",
  },
];

const DISCIPLINE_OPTIONS: readonly {
  id: SubjectDisciplineFilter;
  label: string;
  hint: string;
}[] = [
  { id: "all", label: "All 5 Disciplines", hint: "Full STEM mix" },
  ...SUBJECT_DISCIPLINES.map((id) => ({
    id,
    label: SUBJECT_DISCIPLINE_LABELS[id],
    hint: id === "chemistry" || id === "physics" ? "Core science" : "Engineering & CS",
  })),
];

const SUBJECT_TIMED_PRESETS = [20, 30, 45, 60, 90] as const;

export function PracticeWorkspace() {
  const [phase, setPhase] = useState<WorkspacePhase>("setup");
  const [selectedTier, setSelectedTier] = useState<SubjectTierFilter>("mixed");
  const [selectedDiscipline, setSelectedDiscipline] =
    useState<SubjectDisciplineFilter>("all");
  const [session, setSession] = useState<SubjectSessionState | null>(null);
  const [selectedOption, setSelectedOption] =
    useState<SubjectOptionLabel | null>(null);
  const [practiceMode, setPracticeMode] =
    useState<PracticeModeChoice>("untimed");
  const [timedMinutes, setTimedMinutes] = useState<number>(45);
  const [timedResult, setTimedResult] = useState<CompletedExamResult | null>(
    null
  );
  const [mobileStimulusOpen, setMobileStimulusOpen] = useState<boolean>(true);

  const {
    history,
    seenCount,
    activeSession: savedActiveSession,
  } = useSyncExternalStore(
    subscribeSubjectStorage,
    getSubjectStorageSnapshot,
    getSubjectServerSnapshot
  );

  const examSnapshot = useSyncExternalStore(
    subscribeExamStorage,
    getExamStorageSnapshot,
    getExamServerSnapshot
  );

  const activeTimedSession =
    examSnapshot.activeTimedByModule["subject-module"] ?? null;
  const timedHistory = examSnapshot.history.filter(
    (h) => h.mode === "timed_module" && h.moduleId === "subject-module"
  );

  const startTimedSession = useCallback(
    (tier: SubjectTierFilter, discipline: SubjectDisciplineFilter) => {
      const timed = createTimedModuleSession({
        moduleId: "subject-module",
        difficulty: tier === "basic" ? "easy" : tier === "advanced" ? "hard" : "medium",
        durationMinutes: timedMinutes,
        questionCount: DEFAULT_SUBJECT_PRACTICE_COUNT,
        subjectTier: tier,
        subjectDiscipline: discipline,
      });
      setTimedResult(null);
      saveActiveTimedSession("subject-module", timed);
    },
    [timedMinutes]
  );

  const startNewSession = useCallback(
    (tier: SubjectTierFilter, discipline: SubjectDisciplineFilter) => {
      const seen = getSeenSubjectSignatures();
      const { units, questions } = generateSubjectSessionData({
        tier,
        discipline,
        targetQuestionCount: DEFAULT_SUBJECT_PRACTICE_COUNT,
        seenSignatures: seen,
      });
      recordSeenSubjectSignatures(questions.map((q) => q.signature));

      const newSession: SubjectSessionState = {
        id: `sm-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        tier,
        discipline,
        startedAt: Date.now(),
        completedAt: null,
        units,
        questions,
        currentIndex: 0,
        answers: [],
      };

      saveActiveSubjectSession(newSession);
      setSession(newSession);
      setSelectedTier(tier);
      setSelectedDiscipline(discipline);
      setSelectedOption(null);
      setMobileStimulusOpen(true);
      setPhase("active");
    },
    []
  );

  const resumeSavedSession = useCallback(() => {
    if (!savedActiveSession) return;
    const resumeIndex = Math.min(
      savedActiveSession.answers.length,
      savedActiveSession.questions.length - 1
    );
    const resumed: SubjectSessionState = {
      ...savedActiveSession,
      currentIndex: resumeIndex,
    };
    setSession(resumed);
    setSelectedTier(resumed.tier);
    setSelectedDiscipline(resumed.discipline);
    setSelectedOption(null);
    setMobileStimulusOpen(true);
    setPhase("active");
  }, [savedActiveSession]);

  const discardSavedSession = useCallback(() => {
    saveActiveSubjectSession(null);
  }, []);

  const currentQuestion =
    session && session.questions[session.currentIndex]
      ? session.questions[session.currentIndex]
      : null;

  const currentUnit =
    session && currentQuestion
      ? session.units.find((u) => u.id === currentQuestion.unitId) ?? null
      : null;

  const currentAnswerRecord =
    session && currentQuestion
      ? session.answers.find((a) => a.questionIndex === session.currentIndex) ??
        null
      : null;

  const isCurrentConfirmed = currentAnswerRecord !== null;

  const handleConfirmAnswer = useCallback(() => {
    if (!session || !currentQuestion || !selectedOption || isCurrentConfirmed) {
      return;
    }

    const answerRecord: AnsweredSubjectQuestion = {
      questionIndex: session.currentIndex,
      question: currentQuestion,
      selectedAnswer: selectedOption,
      isCorrect: selectedOption === currentQuestion.answer,
      answeredAt: Date.now(),
    };

    const updatedSession: SubjectSessionState = {
      ...session,
      answers: [...session.answers, answerRecord],
    };

    setSession(updatedSession);
    saveActiveSubjectSession(updatedSession);
  }, [session, currentQuestion, selectedOption, isCurrentConfirmed]);

  const handleNextQuestion = useCallback(() => {
    if (!session || !isCurrentConfirmed) return;

    const nextIndex = session.currentIndex + 1;

    if (nextIndex >= session.questions.length) {
      const correctCount = session.answers.filter((a) => a.isCorrect).length;
      const totalQuestions = session.answers.length;
      const summary: CompletedSubjectSessionSummary = {
        id: session.id,
        tier: session.tier,
        discipline: session.discipline,
        completedAt: Date.now(),
        totalQuestions,
        correctCount,
        incorrectCount: totalQuestions - correctCount,
        accuracy:
          totalQuestions > 0
            ? Math.round((correctCount / totalQuestions) * 100)
            : 0,
      };

      saveCompletedSubjectSession(summary);
      saveActiveSubjectSession(null);
      setSession({ ...session, completedAt: Date.now() });
      setPhase("results");
      return;
    }

    const updatedSession: SubjectSessionState = {
      ...session,
      currentIndex: nextIndex,
    };
    setSession(updatedSession);
    saveActiveSubjectSession(updatedSession);
    setSelectedOption(null);
  }, [session, isCurrentConfirmed]);

  const handleExitToSetup = useCallback(() => {
    setPhase("setup");
    setSelectedOption(null);
  }, []);

  const handleClearHistory = useCallback(() => {
    clearSubjectModuleLocalData();
  }, []);

  // Keyboard shortcuts during active untimed session: a-d or 1-4, Enter to confirm/next
  useEffect(() => {
    if (phase !== "active") return;

    function onKeyDown(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT")
      ) {
        return;
      }

      const lower = e.key.toLowerCase();
      if (!isCurrentConfirmed) {
        if (lower === "a" || lower === "b" || lower === "c" || lower === "d") {
          setSelectedOption(lower as SubjectOptionLabel);
          return;
        }
        if (lower >= "1" && lower <= "4") {
          setSelectedOption(SUBJECT_OPTION_LABELS[Number(lower) - 1]);
          return;
        }
      }

      if (e.key === "Enter") {
        if (target && target.tagName === "BUTTON") return;
        if (!isCurrentConfirmed && selectedOption) {
          e.preventDefault();
          handleConfirmAnswer();
        } else if (isCurrentConfirmed) {
          e.preventDefault();
          handleNextQuestion();
        }
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    phase,
    isCurrentConfirmed,
    selectedOption,
    handleConfirmAnswer,
    handleNextQuestion,
  ]);

  // -------------------------
  // RENDER: TIMED RESULTS OR ACTIVE TIMED SESSION
  // -------------------------
  if (timedResult) {
    return (
      <ExamResults
        result={timedResult}
        onRetry={() => startTimedSession(selectedTier, selectedDiscipline)}
        retryLabel="Attempt Another Timed Subject Set"
        secondaryAction={{
          label: "Back to Practice Setup",
          onClick: () => setTimedResult(null),
        }}
      />
    );
  }

  if (activeTimedSession) {
    return (
      <ExamRunner
        key={activeTimedSession.id}
        initialSession={activeTimedSession}
        onPersistSession={(updated) =>
          saveActiveTimedSession("subject-module", updated)
        }
        onComplete={(result) => {
          saveExamHistorySummary(toHistorySummary(result));
          saveActiveTimedSession("subject-module", null);
          setTimedResult(result);
        }}
      />
    );
  }

  // -------------------------
  // RENDER: SETUP VIEW
  // -------------------------
  if (phase === "setup") {
    return (
      <div className="mx-auto w-full max-w-4xl space-y-8 animate-fade-in">
        <div>
          <nav aria-label="Breadcrumb" className="text-xs text-muted">
            <Link href="/" className="hover:text-foreground transition-colors">
              Overview
            </Link>
            <span className="mx-2">/</span>
            <span className="font-medium text-foreground">Subject Module</span>
          </nav>

          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Subject Module Practice
              </h1>
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">
                Solve scientific passages, formulas, tables, code traces, and
                technical diagrams across 5 STEM disciplines with options a to d.
              </p>
            </div>
            {seenCount > 0 && (
              <span className="text-xs font-medium text-muted">
                {seenCount} unique items completed locally
              </span>
            )}
          </div>
        </div>

        {/* Resume Unfinished Session Banner */}
        {savedActiveSession && (
          <div className="flex flex-col gap-4 rounded-xl border border-accent-border bg-accent-soft/60 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-accent">
                Session in Progress
              </p>
              <p className="mt-0.5 text-sm text-foreground">
                Unfinished {formatTierLabel(savedActiveSession.tier)} ·{" "}
                {formatDisciplineLabel(savedActiveSession.discipline)} · Question{" "}
                {Math.min(
                  savedActiveSession.answers.length + 1,
                  savedActiveSession.questions.length
                )}{" "}
                of {savedActiveSession.questions.length}
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={resumeSavedSession}
                className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover cursor-pointer"
              >
                Resume Session
              </button>
              <button
                type="button"
                onClick={discardSavedSession}
                className="rounded-md border border-border-strong bg-surface px-3.5 py-2 text-sm font-medium text-muted transition-colors hover:text-foreground cursor-pointer"
              >
                Discard
              </button>
            </div>
          </div>
        )}

        {/* Configuration Card */}
        <section className="rounded-xl border border-border-strong bg-surface p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Configure Subject Set
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                Questions are grouped around shared reading stimuli and generated
                with randomized numerical parameters and shuffled options.
              </p>
            </div>
            <span className="rounded-md bg-surface-muted px-2.5 py-1 font-mono text-xs font-medium text-foreground">
              ~{DEFAULT_SUBJECT_PRACTICE_COUNT} Questions / Set
            </span>
          </div>

          {/* Tier Selection */}
          <div>
            <p className="text-sm font-medium text-foreground">Task Level</p>
            <div
              role="radiogroup"
              aria-label="Subject task tier"
              className="mt-2.5 grid gap-3.5 sm:grid-cols-3"
            >
              {TIER_OPTIONS.map((opt) => {
                const isSelected = selectedTier === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setSelectedTier(opt.id)}
                    className={`flex flex-col rounded-lg border p-4 text-left transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
                      isSelected
                        ? "border-accent bg-accent-soft/55 ring-1 ring-accent"
                        : "border-border bg-background hover:border-border-strong hover:bg-surface"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-foreground">
                        {opt.title}
                      </span>
                      <span
                        className={`font-mono text-[11px] font-medium shrink-0 ${
                          isSelected ? "text-accent" : "text-muted"
                        }`}
                      >
                        {opt.tag}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-muted">
                      {opt.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Discipline Selection */}
          <div className="border-t border-border pt-6">
            <p className="text-sm font-medium text-foreground">
              Discipline Focus
            </p>
            <div
              role="radiogroup"
              aria-label="Subject discipline"
              className="mt-2.5 grid gap-2.5 sm:grid-cols-3"
            >
              {DISCIPLINE_OPTIONS.map((opt) => {
                const isSelected = selectedDiscipline === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setSelectedDiscipline(opt.id)}
                    className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-left transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                      isSelected
                        ? "border-accent bg-accent-soft/55 ring-1 ring-accent"
                        : "border-border bg-background hover:border-border-strong hover:bg-surface"
                    }`}
                  >
                    <div>
                      <p className="text-xs font-semibold text-foreground">
                        {opt.label}
                      </p>
                      <p className="text-[11px] text-muted">{opt.hint}</p>
                    </div>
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

          <div className="border-t border-border pt-6">
            <TimedModeControls
              mode={practiceMode}
              onModeChange={setPracticeMode}
              durationMinutes={timedMinutes}
              onDurationChange={setTimedMinutes}
              presets={SUBJECT_TIMED_PRESETS}
              durationNote="Choose a custom time limit for this Subject Module drill, or pick 90 min to match the official Subject Module exam duration."
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
            <p className="text-xs text-muted">
              {practiceMode === "untimed"
                ? "Untimed practice · Immediate verification & explanations after each question"
                : `Timed practice · ${timedMinutes}-minute countdown · Results shown after submission`}
            </p>
            {practiceMode === "untimed" ? (
              <button
                type="button"
                onClick={() =>
                  startNewSession(selectedTier, selectedDiscipline)
                }
                className="inline-flex items-center gap-2 rounded-md bg-accent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
              >
                Start Subject Practice
                <span aria-hidden="true">-&gt;</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  startTimedSession(selectedTier, selectedDiscipline)
                }
                className="inline-flex items-center gap-2 rounded-md bg-accent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
              >
                Start {timedMinutes}-Min Timed Set
                <span aria-hidden="true">-&gt;</span>
              </button>
            )}
          </div>
        </section>

        <ExamHistoryPanel
          history={timedHistory}
          title="Recent Timed Subject Module Attempts"
          emptyMessage="Switch Practice Mode to Timed Practice above to log timed Subject Module runs, or launch the 90-minute Subject Mock in the Exam Simulator."
        />

        {/* Local Untimed Session History */}
        {history.length > 0 && (
          <section className="rounded-xl border border-border bg-surface p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3.5">
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Recent Untimed Practice History
                </h2>
                <p className="text-xs text-muted">
                  Stored locally in your browser.
                </p>
              </div>
              <button
                type="button"
                onClick={handleClearHistory}
                className="text-xs font-medium text-muted hover:text-error transition-colors cursor-pointer"
              >
                Clear Local Data
              </button>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border text-muted">
                    <th className="pb-2 font-medium">Level &amp; Field</th>
                    <th className="pb-2 font-medium">Score</th>
                    <th className="pb-2 font-medium">Accuracy</th>
                    <th className="pb-2 text-right font-medium">Completed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {history.slice(0, 6).map((item) => (
                    <tr key={item.id}>
                      <td className="py-2.5 font-medium text-foreground">
                        {formatTierLabel(item.tier)} ·{" "}
                        {formatDisciplineLabel(item.discipline)}
                      </td>
                      <td className="py-2.5 font-mono text-foreground">
                        {item.correctCount} / {item.totalQuestions}
                      </td>
                      <td className="py-2.5 font-mono font-semibold text-accent">
                        {item.accuracy}%
                      </td>
                      <td className="py-2.5 text-right text-muted">
                        {new Date(item.completedAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    );
  }

  // -------------------------
  // RENDER: RESULTS VIEW
  // -------------------------
  if (phase === "results" && session) {
    return (
      <ResultsSummary
        tier={session.tier}
        discipline={session.discipline}
        units={session.units}
        answers={session.answers}
        onStartNewSet={() =>
          startNewSession(selectedTier, selectedDiscipline)
        }
        onChangeSettings={handleExitToSetup}
      />
    );
  }

  // -------------------------
  // RENDER: ACTIVE PRACTICE VIEW (SPLIT-PANE STIMULUS + QUESTION)
  // -------------------------
  if (!session || !currentQuestion || !currentUnit) {
    return null;
  }

  const totalQuestions = session.questions.length;
  const answeredCount = session.answers.length;
  const correctSoFar = session.answers.filter((a) => a.isCorrect).length;
  const progressPercent = Math.round(
    ((session.currentIndex + (isCurrentConfirmed ? 1 : 0)) / totalQuestions) *
      100
  );

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 animate-fade-in">
      {/* Top Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleExitToSetup}
            className="rounded-md border border-border-strong bg-surface px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:text-foreground cursor-pointer"
          >
            &larr; Exit to Setup
          </button>
          <span className="inline-flex items-center rounded border border-border bg-surface-muted px-2 py-0.5 text-xs font-medium text-foreground">
            {currentQuestion.tier === "basic"
              ? "Basic Task"
              : "Advanced Task"}
          </span>
          <span className="text-xs font-medium text-muted">
            {SUBJECT_DISCIPLINE_LABELS[currentQuestion.discipline]}
          </span>
        </div>

        <div className="flex items-center gap-5 text-xs sm:text-sm">
          <div className="font-mono text-muted">
            Question{" "}
            <span className="font-semibold text-foreground">
              {session.currentIndex + 1}
            </span>{" "}
            / {totalQuestions}
          </div>
          <div className="font-mono text-muted">
            Correct:{" "}
            <span className="font-semibold text-success">{correctSoFar}</span> /{" "}
            {answeredCount}
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div
        className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted"
        role="progressbar"
        aria-valuenow={progressPercent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full bg-accent transition-all duration-300 ease-out"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Split-pane Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left Pane: Shared Stimulus Material */}
        <section className="rounded-xl border border-border-strong bg-surface lg:col-span-6 lg:sticky lg:top-20 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
          <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5 sm:px-6">
            <div>
              <p className="text-xs font-medium text-accent">
                {currentUnit.topic}
              </p>
              <h2 className="text-base font-semibold text-foreground">
                {currentUnit.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setMobileStimulusOpen((prev) => !prev)}
              className="rounded border border-border-strong bg-background px-2.5 py-1 text-xs font-medium text-muted hover:text-foreground lg:hidden cursor-pointer"
            >
              {mobileStimulusOpen ? "Hide Stimulus" : "Show Stimulus"}
            </button>
          </div>

          <div
            className={`px-5 py-5 sm:px-6 ${
              mobileStimulusOpen ? "block" : "hidden lg:block"
            }`}
          >
            <StimulusRenderer blocks={currentUnit.stimulus} />
          </div>
        </section>

        {/* Right Pane: Active Question, a-d Options, Verification & Explanation */}
        <section className="space-y-6 rounded-xl border border-border-strong bg-surface p-5 sm:p-7 lg:col-span-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 text-xs text-muted">
              <span className="font-mono font-semibold text-accent">
                Question {session.currentIndex + 1}
              </span>
              <span>Select one option (a to d)</span>
            </div>

            <p className="text-sm font-medium leading-relaxed text-foreground sm:text-base">
              {currentQuestion.prompt}
            </p>

            {currentQuestion.extraBlocks &&
              currentQuestion.extraBlocks.length > 0 && (
                <div className="rounded-lg border border-border bg-background p-4">
                  <StimulusRenderer
                    blocks={currentQuestion.extraBlocks}
                    compact
                  />
                </div>
              )}
          </div>

          {/* Four Option Cards (a - d) */}
          <div>
            <div
              role="radiogroup"
              aria-label="Answer options"
              className={
                currentQuestion.optionDiagrams
                  ? "grid grid-cols-1 gap-3 sm:grid-cols-2"
                  : "space-y-2.5"
              }
            >
              {SUBJECT_OPTION_LABELS.map((label, idx) => {
                const optionText = currentQuestion.options[idx];
                const optionDiagram = currentQuestion.optionDiagrams
                  ? currentQuestion.optionDiagrams[idx]
                  : null;

                const isSelected = isCurrentConfirmed
                  ? currentAnswerRecord.selectedAnswer === label
                  : selectedOption === label;
                const isCorrectOption = currentQuestion.answer === label;

                let cardStyle =
                  "border-border-strong bg-background text-foreground hover:border-accent hover:bg-surface";
                let badgeStyle =
                  "border-border-strong bg-surface text-foreground";

                if (!isCurrentConfirmed && isSelected) {
                  cardStyle =
                    "border-accent bg-accent-soft/75 text-foreground ring-1 ring-accent";
                  badgeStyle = "border-accent bg-accent text-white";
                } else if (isCurrentConfirmed) {
                  if (isCorrectOption) {
                    cardStyle =
                      "border-success bg-success-soft text-foreground ring-1 ring-success";
                    badgeStyle = "border-success bg-success text-white";
                  } else if (isSelected && !currentAnswerRecord.isCorrect) {
                    cardStyle =
                      "border-error bg-error-soft text-foreground ring-1 ring-error";
                    badgeStyle = "border-error bg-error text-white";
                  } else {
                    cardStyle =
                      "border-border bg-surface-muted/50 text-muted opacity-70";
                    badgeStyle = "border-border bg-surface text-muted";
                  }
                }

                return (
                  <button
                    key={label}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    disabled={isCurrentConfirmed}
                    onClick={() => setSelectedOption(label)}
                    className={`flex w-full rounded-lg border p-3.5 text-left transition-all ${
                      optionDiagram
                        ? "flex-col items-stretch gap-3"
                        : "items-start gap-3"
                    } ${cardStyle} ${
                      isCurrentConfirmed ? "cursor-default" : "cursor-pointer"
                    } focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1`}
                  >
                    <div className="flex items-start gap-3 w-full">
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded border font-mono text-xs font-bold ${badgeStyle}`}
                      >
                        {label})
                      </span>
                      <span className="text-sm leading-snug pt-0.5 flex-1">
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

            {!isCurrentConfirmed && (
              <p className="mt-2.5 text-[11px] text-muted">
                Keyboard: press a–d (or 1–4) to choose, then Enter to confirm.
              </p>
            )}
          </div>

          {/* Action Buttons or Feedback Banner */}
          {!isCurrentConfirmed ? (
            <div className="flex items-center justify-end border-t border-border pt-4">
              <button
                type="button"
                disabled={!selectedOption}
                onClick={handleConfirmAnswer}
                className="w-full rounded-md bg-accent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
              >
                Confirm Answer
              </button>
            </div>
          ) : (
            <div className="space-y-4 border-t border-border pt-4 animate-fade-in">
              <div
                role="status"
                aria-live="polite"
                className={`rounded-lg border p-4 ${
                  currentAnswerRecord.isCorrect
                    ? "border-success/35 bg-success-soft"
                    : "border-error/35 bg-error-soft"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p
                      className={`text-sm font-semibold ${
                        currentAnswerRecord.isCorrect
                          ? "text-success"
                          : "text-error"
                      }`}
                    >
                      {currentAnswerRecord.isCorrect
                        ? `Correct: Option ${currentQuestion.answer})`
                        : `Incorrect. Correct answer: Option ${currentQuestion.answer})`}
                    </p>
                    <p className="mt-0.5 text-xs text-foreground">
                      {currentQuestion.options[
                        SUBJECT_OPTION_LABELS.indexOf(currentQuestion.answer)
                      ]}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-bold text-foreground">
                    {currentQuestion.answer})
                  </span>
                </div>

                <p className="mt-3 border-t border-foreground/10 pt-2.5 text-xs leading-relaxed text-foreground">
                  {currentQuestion.explanation}
                </p>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleNextQuestion}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-accent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover sm:w-auto cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                >
                  {session.currentIndex + 1 >= totalQuestions
                    ? "View Session Results"
                    : "Next Question"}
                  <span aria-hidden="true">-&gt;</span>
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
