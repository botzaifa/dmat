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
import { DEFAULT_TIMED_PRACTICE_MINUTES } from "@/lib/exam/timer";
import type { CompletedExamResult } from "@/lib/exam/types";
import { generateMathSessionQuestions } from "@/lib/math-equations/generator";
import {
  clearMathEquationsLocalData,
  getDifficultyLabel,
  getMathEquationsServerSnapshot,
  getMathEquationsStorageSnapshot,
  getSeenMathSignatures,
  recordSeenMathSignatures,
  saveActiveMathSession,
  saveCompletedMathSession,
  subscribeMathEquationsStorage,
} from "@/lib/math-equations/storage";
import {
  OPTION_LABELS,
  QUESTIONS_PER_SESSION,
  type AnsweredMathQuestion,
  type CompletedMathSessionSummary,
  type Difficulty,
  type MathSessionState,
  type OptionLabel,
} from "@/lib/math-equations/types";
import { EquationDisplay, MathFormula } from "./EquationDisplay";
import { ResultsSummary } from "./ResultsSummary";

type WorkspacePhase = "setup" | "active" | "results";

interface DifficultyOption {
  id: Difficulty;
  title: string;
  tag: string;
  description: string;
}

const DIFFICULTY_OPTIONS: readonly DifficultyOption[] = [
  {
    id: "easy",
    title: "Easy",
    tag: "2 variables (A, B)",
    description:
      "Two-equation systems with repeated addition, multiplication, integer division, and two-step substitution in the 1–20 range.",
  },
  {
    id: "medium",
    title: "Medium",
    tag: "3 variables (A–C)",
    description:
      "Three-equation systems combining ratios, division chains, products, and multi-term sums for A, B, and C (1–20).",
  },
  {
    id: "hard",
    title: "Hard",
    tag: "4 variables (A–D)",
    description:
      "Four-equation substitution systems requiring chained elimination across A, B, C, and D (1–20).",
  },
];

function formatOptionValue(val: number): string {
  return val < 0 ? `−${Math.abs(val)}` : String(val);
}

export function PracticeWorkspace() {
  const [phase, setPhase] = useState<WorkspacePhase>("setup");
  const [selectedDifficulty, setSelectedDifficulty] =
    useState<Difficulty>("medium");
  const [session, setSession] = useState<MathSessionState | null>(null);
  const [selectedOption, setSelectedOption] = useState<OptionLabel | null>(
    null
  );
  const [practiceMode, setPracticeMode] =
    useState<PracticeModeChoice>("untimed");
  const [timedMinutes, setTimedMinutes] = useState<number>(
    DEFAULT_TIMED_PRACTICE_MINUTES
  );
  const [timedResult, setTimedResult] = useState<CompletedExamResult | null>(
    null
  );

  const {
    history,
    seenCount,
    activeSession: savedActiveSession,
  } = useSyncExternalStore(
    subscribeMathEquationsStorage,
    getMathEquationsStorageSnapshot,
    getMathEquationsServerSnapshot
  );

  const examSnapshot = useSyncExternalStore(
    subscribeExamStorage,
    getExamStorageSnapshot,
    getExamServerSnapshot
  );
  const activeTimedSession =
    examSnapshot.activeTimedByModule["mathematical-equations"] ?? null;
  const timedHistory = examSnapshot.history.filter(
    (h) => h.mode === "timed_module" && h.moduleId === "mathematical-equations"
  );

  const startTimedSession = useCallback(
    (difficulty: Difficulty) => {
      const timed = createTimedModuleSession({
        moduleId: "mathematical-equations",
        difficulty,
        durationMinutes: timedMinutes,
        questionCount: QUESTIONS_PER_SESSION,
      });
      setTimedResult(null);
      saveActiveTimedSession("mathematical-equations", timed);
    },
    [timedMinutes]
  );

  const startNewSession = useCallback((difficulty: Difficulty) => {
    const seen = getSeenMathSignatures();
    const questions = generateMathSessionQuestions(
      difficulty,
      seen,
      QUESTIONS_PER_SESSION
    );
    recordSeenMathSignatures(questions.map((q) => q.signature));

    const newSession: MathSessionState = {
      id: `me-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      difficulty,
      startedAt: Date.now(),
      completedAt: null,
      questions,
      currentIndex: 0,
      answers: [],
    };

    saveActiveMathSession(newSession);
    setSession(newSession);
    setSelectedDifficulty(difficulty);
    setSelectedOption(null);
    setPhase("active");
  }, []);

  const resumeSavedSession = useCallback(() => {
    if (!savedActiveSession) return;
    const resumeIndex = Math.min(
      savedActiveSession.answers.length,
      savedActiveSession.questions.length - 1
    );
    const resumed: MathSessionState = {
      ...savedActiveSession,
      currentIndex: resumeIndex,
    };
    setSession(resumed);
    setSelectedDifficulty(resumed.difficulty);
    setSelectedOption(null);
    setPhase("active");
  }, [savedActiveSession]);

  const discardSavedSession = useCallback(() => {
    saveActiveMathSession(null);
  }, []);

  const currentQuestion =
    session && session.questions[session.currentIndex]
      ? session.questions[session.currentIndex]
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

    const answerRecord: AnsweredMathQuestion = {
      questionIndex: session.currentIndex,
      question: currentQuestion,
      selectedAnswer: selectedOption,
      isCorrect: selectedOption === currentQuestion.answer,
      answeredAt: Date.now(),
    };

    const updatedSession: MathSessionState = {
      ...session,
      answers: [...session.answers, answerRecord],
    };

    setSession(updatedSession);
    saveActiveMathSession(updatedSession);
  }, [session, currentQuestion, selectedOption, isCurrentConfirmed]);

  const handleNextQuestion = useCallback(() => {
    if (!session || !isCurrentConfirmed) return;

    const nextIndex = session.currentIndex + 1;

    if (nextIndex >= session.questions.length) {
      const correctCount = session.answers.filter((a) => a.isCorrect).length;
      const totalQuestions = session.answers.length;
      const summary: CompletedMathSessionSummary = {
        id: session.id,
        difficulty: session.difficulty,
        completedAt: Date.now(),
        totalQuestions,
        correctCount,
        incorrectCount: totalQuestions - correctCount,
        accuracy:
          totalQuestions > 0
            ? Math.round((correctCount / totalQuestions) * 100)
            : 0,
      };

      saveCompletedMathSession(summary);
      saveActiveMathSession(null);
      setSession({ ...session, completedAt: Date.now() });
      setPhase("results");
      return;
    }

    const updatedSession: MathSessionState = {
      ...session,
      currentIndex: nextIndex,
    };
    setSession(updatedSession);
    saveActiveMathSession(updatedSession);
    setSelectedOption(null);
  }, [session, isCurrentConfirmed]);

  const handleExitToSetup = useCallback(() => {
    setPhase("setup");
    setSelectedOption(null);
  }, []);

  const handleClearHistory = useCallback(() => {
    clearMathEquationsLocalData();
  }, []);

  // Keyboard shortcuts during active session: A-E or 1-5 to select, Enter to confirm/advance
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

      const key = e.key.toUpperCase();
      if (!isCurrentConfirmed) {
        if (key >= "A" && key <= "E") {
          setSelectedOption(key as OptionLabel);
          return;
        }
        if (key >= "1" && key <= "5") {
          setSelectedOption(OPTION_LABELS[Number(key) - 1]);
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
        onRetry={() =>
          startTimedSession(
            timedResult.difficulty === "mixed"
              ? selectedDifficulty
              : timedResult.difficulty
          )
        }
        retryLabel={`Attempt Another Timed ${getDifficultyLabel(
          timedResult.difficulty === "mixed"
            ? selectedDifficulty
            : timedResult.difficulty
        )} Set`}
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
          saveActiveTimedSession("mathematical-equations", updated)
        }
        onComplete={(result) => {
          saveExamHistorySummary(toHistorySummary(result));
          saveActiveTimedSession("mathematical-equations", null);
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
            <span className="font-medium text-foreground">
              Mathematical Equations
            </span>
          </nav>

          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Mathematical Equations Practice
              </h1>
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">
                Analyze systems of equations with shared unknown variables,
                deduce variable relationships through substitution, elimination,
                and algebraic structure, and compute the target expression.
              </p>
            </div>
            {seenCount > 0 && (
              <span className="text-xs font-medium text-muted">
                {seenCount} unique problems completed locally
              </span>
            )}
          </div>
        </div>

        {/* Resume Unfinished Session Banner */}
        {savedActiveSession && (
          <div className="flex flex-col gap-4 rounded-xl border border-accent-border bg-accent-soft/60 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                Session in Progress
              </p>
              <p className="mt-1 text-sm font-medium text-foreground">
                Unfinished {getDifficultyLabel(savedActiveSession.difficulty)}{" "}
                session · Question{" "}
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

        {/* Difficulty Configuration Card */}
        <section className="rounded-xl border border-border-strong bg-surface p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Select Difficulty
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                Each session generates 20 fresh, independently verified equation
                problems.
              </p>
            </div>
            <span className="rounded-md bg-surface-muted px-2.5 py-1 font-mono text-xs font-medium text-foreground">
              20 Questions / Set
            </span>
          </div>

          <div
            role="radiogroup"
            aria-label="Difficulty level"
            className="mt-5 grid gap-3.5 sm:grid-cols-3"
          >
            {DIFFICULTY_OPTIONS.map((opt) => {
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
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-foreground">
                      {opt.title}
                    </span>
                    <span
                      className={`font-mono text-[11px] font-medium ${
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

          <div className="mt-6 border-t border-border pt-6">
            <TimedModeControls
              mode={practiceMode}
              onModeChange={setPracticeMode}
              durationMinutes={timedMinutes}
              onDurationChange={setTimedMinutes}
            />
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
            <p className="text-xs text-muted">
              {practiceMode === "untimed"
                ? "Untimed practice · Step-by-step explanations after every question"
                : `Timed practice · ${timedMinutes}-minute countdown · Results shown after submission`}
            </p>
            <button
              type="button"
              onClick={() =>
                practiceMode === "timed"
                  ? startTimedSession(selectedDifficulty)
                  : startNewSession(selectedDifficulty)
              }
              className="inline-flex items-center gap-2 rounded-md bg-accent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 cursor-pointer"
            >
              <span>
                {practiceMode === "timed"
                  ? `Start Timed ${getDifficultyLabel(selectedDifficulty)} Session`
                  : `Start ${getDifficultyLabel(selectedDifficulty)} Session`}
              </span>
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </section>

        {/* Recent Local Sessions */}
        {history.length > 0 && (
          <section className="rounded-xl border border-border bg-surface p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Recent Practice Sets
                </h2>
                <p className="mt-0.5 text-xs text-muted">
                  Stored locally in your browser.
                </p>
              </div>
              <button
                type="button"
                onClick={handleClearHistory}
                className="text-xs font-medium text-muted transition-colors hover:text-danger cursor-pointer"
              >
                Clear local history
              </button>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs font-medium text-muted">
                    <th className="pb-2.5 pr-4 font-medium">Completed</th>
                    <th className="pb-2.5 pr-4 font-medium">Difficulty</th>
                    <th className="pb-2.5 pr-4 font-medium">Score</th>
                    <th className="pb-2.5 font-medium text-right">Accuracy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {history.slice(0, 6).map((item) => (
                    <tr key={item.id} className="text-xs sm:text-sm">
                      <td className="py-2.5 pr-4 text-muted">
                        {new Date(item.completedAt).toLocaleDateString(
                          undefined,
                          {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          }
                        )}
                      </td>
                      <td className="py-2.5 pr-4 font-medium text-foreground">
                        {getDifficultyLabel(item.difficulty)}
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-foreground">
                        {item.correctCount} / {item.totalQuestions}
                      </td>
                      <td className="py-2.5 font-mono font-semibold text-right text-foreground">
                        {item.accuracy}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {timedHistory.length > 0 && (
          <ExamHistoryPanel
            history={timedHistory}
            title="Timed Practice History"
            subtitle="Completed timed Mathematical Equations drills stored locally."
          />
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
        difficulty={session.difficulty}
        answers={session.answers}
        onStartNewSet={(diff) => startNewSession(diff)}
        onChangeDifficulty={() => setPhase("setup")}
      />
    );
  }

  // -------------------------
  // RENDER: ACTIVE SESSION VIEW
  // -------------------------
  if (!session || !currentQuestion) {
    return null;
  }

  const totalQuestions = session.questions.length;
  const questionNumber = session.currentIndex + 1;
  const attemptedCount = session.answers.length;
  const correctCount = session.answers.filter((a) => a.isCorrect).length;
  const progressPercent = Math.round((attemptedCount / totalQuestions) * 100);
  const isLastQuestion = questionNumber === totalQuestions;

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 animate-fade-in">
      {/* Top Session Progress Bar & Running Score */}
      <div className="rounded-xl border border-border bg-surface p-4 sm:px-6 sm:py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="rounded-md border border-border bg-surface-muted px-2.5 py-0.5 text-xs font-medium text-foreground">
              {getDifficultyLabel(session.difficulty)}
            </span>
            <span className="font-mono text-sm font-semibold tabular-nums text-foreground">
              Question {questionNumber}{" "}
              <span className="font-normal text-muted">
                of {totalQuestions}
              </span>
            </span>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right font-mono text-sm tabular-nums">
              <span className="text-muted">Correct: </span>
              <span className="font-semibold text-foreground">
                {correctCount}
              </span>
              <span className="text-muted"> / {attemptedCount}</span>
            </div>
            <button
              type="button"
              onClick={handleExitToSetup}
              className="text-xs font-medium text-muted transition-colors hover:text-foreground cursor-pointer"
            >
              Pause &amp; Exit
            </button>
          </div>
        </div>

        <div
          role="progressbar"
          aria-valuenow={attemptedCount}
          aria-valuemin={0}
          aria-valuemax={totalQuestions}
          aria-label="Session progress"
          className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-surface-muted"
        >
          <div
            className="h-full rounded-full bg-accent transition-all duration-300 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Equations & Answer Workspace */}
      <div className="rounded-xl border border-border-strong bg-surface p-5 sm:p-8">
        <div className="mb-5 flex items-center justify-between text-xs text-muted">
          <span>Determine the unknown integer value (1–20) from the equations below.</span>
          <span className="hidden sm:inline font-mono">
            {currentQuestion.variables.length} variables ·{" "}
            {currentQuestion.equations.length} equations
          </span>
        </div>

        <EquationDisplay
          key={currentQuestion.id}
          equations={currentQuestion.formattedEquations}
          target={currentQuestion.formattedTarget}
          domainNote={currentQuestion.domainNote}
        />

        {/* Answer Options */}
        <div className="mt-8">
          <p className="text-center text-xs font-medium tracking-wider text-muted">
            <span className="uppercase">Select the value of</span>{" "}
            <MathFormula
              text={currentQuestion.formattedTarget}
              className="text-sm font-semibold normal-case"
            />
          </p>

          <div
            role="radiogroup"
            aria-label="Answer options"
            className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-5 sm:gap-3"
          >
            {OPTION_LABELS.map((label, idx) => {
              const optionValue = currentQuestion.options[idx];
              const isSelected = isCurrentConfirmed
                ? currentAnswerRecord.selectedAnswer === label
                : selectedOption === label;
              const isCorrectOption = currentQuestion.answer === label;

              let btnClass =
                "border-border-strong bg-surface text-foreground hover:border-accent hover:bg-accent-soft/25";
              let badgeClass = "bg-surface-muted text-muted";

              if (!isCurrentConfirmed) {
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
                } else if (isSelected && !currentAnswerRecord.isCorrect) {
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
                  disabled={isCurrentConfirmed}
                  onClick={() => setSelectedOption(label)}
                  className={`relative flex h-16 flex-col items-center justify-center rounded-xl border pt-4 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 sm:h-18 ${
                    isCurrentConfirmed ? "cursor-default" : "cursor-pointer"
                  } ${btnClass}`}
                >
                  <span
                    className={`absolute left-1.5 top-1.5 inline-flex h-5 w-5 items-center justify-center rounded font-mono text-[11px] font-semibold transition-colors ${badgeClass}`}
                  >
                    {label}
                  </span>
                  <span className="font-mono text-lg font-semibold tabular-nums sm:text-xl">
                    {formatOptionValue(optionValue)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Confirm / Immediate Feedback & Step-by-Step Solution */}
        <div className="mt-7 border-t border-border pt-6">
          {!isCurrentConfirmed ? (
            <div className="flex flex-col items-center gap-3">
              <button
                type="button"
                disabled={selectedOption === null}
                onClick={handleConfirmAnswer}
                className="w-full max-w-md rounded-md bg-accent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 cursor-pointer"
              >
                {selectedOption
                  ? `Confirm Answer (${selectedOption})`
                  : "Select an answer to confirm"}
              </button>
              <p className="hidden sm:block text-[11px] text-muted">
                Keyboard: press <kbd className="font-mono">A–E</kbd> or{" "}
                <kbd className="font-mono">1–5</kbd> to select,{" "}
                <kbd className="font-mono">Enter</kbd> to confirm
              </p>
            </div>
          ) : (
            <div className="space-y-4 animate-fade-in">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div
                  role="status"
                  aria-live="polite"
                  className={`flex-1 rounded-lg border px-4 py-3 text-sm ${
                    currentAnswerRecord.isCorrect
                      ? "border-success-border bg-success-soft text-success"
                      : "border-danger-border bg-danger-soft text-danger"
                  }`}
                >
                  {currentAnswerRecord.isCorrect ? (
                    <p className="font-medium">
                      Correct — <MathFormula text={currentQuestion.formattedTarget} />{" "}
                      equals{" "}
                      <span className="font-mono font-semibold">
                        {formatOptionValue(currentQuestion.correctValue)}
                      </span>{" "}
                      (option{" "}
                      <span className="font-mono font-semibold">
                        {currentQuestion.answer}
                      </span>
                      ).
                    </p>
                  ) : (
                    <p className="font-medium">
                      Incorrect — the correct answer is{" "}
                      <span className="font-mono font-semibold">
                        {currentQuestion.answer} (
                        {formatOptionValue(currentQuestion.correctValue)})
                      </span>{" "}
                      <span className="font-normal">
                        (you selected{" "}
                        <span className="font-mono font-semibold">
                          {currentAnswerRecord.selectedAnswer}
                        </span>
                        ).
                      </span>
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleNextQuestion}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-md bg-foreground px-5 py-2.5 text-sm font-medium text-surface transition-opacity hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 cursor-pointer"
                >
                  <span>
                    {isLastQuestion ? "View Results" : "Next Question"}
                  </span>
                  <span aria-hidden="true">→</span>
                </button>
              </div>

              <div className="rounded-lg border border-border bg-background p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Step-by-Step Solution
                </p>
                <ol className="mt-2 space-y-1.5 text-sm leading-relaxed text-foreground tabular-nums">
                  {currentQuestion.steps.map((step, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="font-mono text-xs font-semibold text-muted pt-0.5">
                        {i + 1}.
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
