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
import { generatePracticeSessionPuzzles } from "@/lib/latin-squares/generator";
import {
  clearLatinSquaresLocalData,
  getDifficultyLabel,
  getLatinSquaresServerSnapshot,
  getLatinSquaresStorageSnapshot,
  getSeenPuzzleSignatures,
  recordSeenPuzzleSignatures,
  saveActiveSession,
  saveCompletedSession,
  subscribeLatinSquaresStorage,
} from "@/lib/latin-squares/storage";
import {
  QUESTIONS_PER_SESSION,
  SYMBOLS,
  formatCellCoordinate,
  type AnsweredQuestion,
  type CompletedSessionSummary,
  type Difficulty,
  type LatinSymbol,
  type PracticeSessionState,
} from "@/lib/latin-squares/types";
import { LatinSquareGrid } from "./LatinSquareGrid";
import { ResultsSummary } from "./ResultsSummary";

type WorkspacePhase = "setup" | "active" | "results";

interface DifficultyOption {
  id: Difficulty;
  title: string;
  cluesRange: string;
  description: string;
}

const DIFFICULTY_OPTIONS: readonly DifficultyOption[] = [
  {
    id: "easy",
    title: "Easy",
    cluesRange: "10–12 clues",
    description:
      "Approachable puzzles solvable in one or two direct row and column eliminations.",
  },
  {
    id: "medium",
    title: "Medium",
    cluesRange: "9–11 clues",
    description:
      "Multi-step deduction (3–5 linked steps) across intersecting rows and columns.",
  },
  {
    id: "hard",
    title: "Hard",
    cluesRange: "8–11 clues",
    description:
      "Challenging deduction chains requiring 5+ linked steps, subsets, or lookahead.",
  },
];

export function PracticeWorkspace() {
  const [phase, setPhase] = useState<WorkspacePhase>("setup");
  const [selectedDifficulty, setSelectedDifficulty] =
    useState<Difficulty>("medium");
  const [session, setSession] = useState<PracticeSessionState | null>(null);
  const [selectedOption, setSelectedOption] = useState<LatinSymbol | null>(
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
  const [showSolutionSteps, setShowSolutionSteps] = useState(true);

  const {
    history,
    seenCount,
    activeSession: savedActiveSession,
  } = useSyncExternalStore(
    subscribeLatinSquaresStorage,
    getLatinSquaresStorageSnapshot,
    getLatinSquaresServerSnapshot
  );

  const examSnapshot = useSyncExternalStore(
    subscribeExamStorage,
    getExamStorageSnapshot,
    getExamServerSnapshot
  );
  const activeTimedSession =
    examSnapshot.activeTimedByModule["latin-squares"] ?? null;
  const timedHistory = examSnapshot.history.filter(
    (h) => h.mode === "timed_module" && h.moduleId === "latin-squares"
  );

  const startTimedSession = useCallback(
    (difficulty: Difficulty) => {
      const timed = createTimedModuleSession({
        moduleId: "latin-squares",
        difficulty,
        durationMinutes: timedMinutes,
        questionCount: QUESTIONS_PER_SESSION,
      });
      setTimedResult(null);
      saveActiveTimedSession("latin-squares", timed);
    },
    [timedMinutes]
  );

  const startNewSession = useCallback((difficulty: Difficulty) => {
    const seen = getSeenPuzzleSignatures();
    const puzzles = generatePracticeSessionPuzzles(
      difficulty,
      seen,
      QUESTIONS_PER_SESSION
    );
    recordSeenPuzzleSignatures(puzzles.map((p) => p.signature));

    const newSession: PracticeSessionState = {
      id: `ls-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      difficulty,
      startedAt: Date.now(),
      completedAt: null,
      puzzles,
      currentIndex: 0,
      answers: [],
    };

    saveActiveSession(newSession);
    setSession(newSession);
    setSelectedDifficulty(difficulty);
    setSelectedOption(null);
    setPhase("active");
  }, []);

  const resumeSavedSession = useCallback(() => {
    if (!savedActiveSession) return;
    const resumeIndex = Math.min(
      savedActiveSession.answers.length,
      savedActiveSession.puzzles.length - 1
    );
    const resumed: PracticeSessionState = {
      ...savedActiveSession,
      currentIndex: resumeIndex,
    };
    setSession(resumed);
    setSelectedDifficulty(resumed.difficulty);
    setSelectedOption(null);
    setPhase("active");
  }, [savedActiveSession]);

  const discardSavedSession = useCallback(() => {
    saveActiveSession(null);
  }, []);

  const currentPuzzle =
    session && session.puzzles[session.currentIndex]
      ? session.puzzles[session.currentIndex]
      : null;

  const currentAnswerRecord =
    session && currentPuzzle
      ? session.answers.find((a) => a.questionIndex === session.currentIndex) ??
        null
      : null;

  const isCurrentConfirmed = currentAnswerRecord !== null;

  const handleConfirmAnswer = useCallback(() => {
    if (!session || !currentPuzzle || !selectedOption || isCurrentConfirmed) {
      return;
    }

    const answerRecord: AnsweredQuestion = {
      questionIndex: session.currentIndex,
      puzzle: currentPuzzle,
      selectedAnswer: selectedOption,
      isCorrect: selectedOption === currentPuzzle.answer,
      answeredAt: Date.now(),
    };

    const updatedSession: PracticeSessionState = {
      ...session,
      answers: [...session.answers, answerRecord],
    };

    setSession(updatedSession);
    saveActiveSession(updatedSession);
  }, [session, currentPuzzle, selectedOption, isCurrentConfirmed]);

  const handleNextQuestion = useCallback(() => {
    if (!session || !isCurrentConfirmed) return;

    const nextIndex = session.currentIndex + 1;

    if (nextIndex >= session.puzzles.length) {
      const correctCount = session.answers.filter((a) => a.isCorrect).length;
      const totalQuestions = session.answers.length;
      const summary: CompletedSessionSummary = {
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

      saveCompletedSession(summary);
      saveActiveSession(null);
      setSession({ ...session, completedAt: Date.now() });
      setPhase("results");
      return;
    }

    const updatedSession: PracticeSessionState = {
      ...session,
      currentIndex: nextIndex,
    };
    setSession(updatedSession);
    saveActiveSession(updatedSession);
    setSelectedOption(null);
  }, [session, isCurrentConfirmed]);

  const handleExitToSetup = useCallback(() => {
    setPhase("setup");
    setSelectedOption(null);
  }, []);

  const handleClearHistory = useCallback(() => {
    clearLatinSquaresLocalData();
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
          setSelectedOption(key as LatinSymbol);
          return;
        }
        if (key >= "1" && key <= "5") {
          setSelectedOption(SYMBOLS[Number(key) - 1]);
          return;
        }
      }

      if (e.key === "Enter") {
        // Avoid double-triggering if focus is already on a button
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
          saveActiveTimedSession("latin-squares", updated)
        }
        onComplete={(result) => {
          saveExamHistorySummary(toHistorySummary(result));
          saveActiveTimedSession("latin-squares", null);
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
        {/* Breadcrumb + Header */}
        <div>
          <nav aria-label="Breadcrumb" className="text-xs text-muted">
            <Link href="/" className="hover:text-foreground transition-colors">
              Overview
            </Link>
            <span className="mx-2">/</span>
            <span className="font-medium text-foreground">Latin Squares</span>
          </nav>

          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Latin Squares Practice
              </h1>
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">
                Each puzzle presents a 5×5 grid with symbols{" "}
                <span className="font-mono font-medium text-foreground">
                  A–E
                </span>
                . Every symbol appears once in each row and column. Identify the
                unique symbol belonging in the{" "}
                <span className="font-mono font-semibold text-accent">?</span>{" "}
                cell.
              </p>
            </div>
            {seenCount > 0 && (
              <span className="text-xs font-medium text-muted">
                {seenCount} unique puzzles completed locally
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
                Unfinished {getDifficultyLabel(savedActiveSession.difficulty)}{" "}
                session · Question{" "}
                {Math.min(
                  savedActiveSession.answers.length + 1,
                  savedActiveSession.puzzles.length
                )}{" "}
                of {savedActiveSession.puzzles.length}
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

        {/* Session Configuration Card */}
        <section className="rounded-xl border border-border-strong bg-surface p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Select Difficulty
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                Each session generates 20 fresh, non-repeating puzzles.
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
                      {opt.cluesRange}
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
                ? "Untimed practice · Immediate feedback on every question"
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

        {/* Recent Local Sessions (only rendered if user has completed at least 1 set) */}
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
            subtitle="Completed timed Latin Squares drills stored locally."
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
  if (!session || !currentPuzzle) {
    return null;
  }

  const totalQuestions = session.puzzles.length;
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

      {/* Puzzle & Answer Workspace */}
      <div className="rounded-xl border border-border-strong bg-surface p-6 sm:p-8">
        <div className="mb-6 flex items-center justify-between text-xs text-muted">
          <span>Each symbol A–E appears once per row and column.</span>
          <span className="hidden sm:inline font-mono">
            {currentPuzzle.analysis.clueCount} clues · Target{" "}
            {formatCellCoordinate(
              currentPuzzle.target.row,
              currentPuzzle.target.col
            )}
          </span>
        </div>

        <div className="flex flex-col items-center justify-center gap-7 sm:flex-row sm:items-center sm:gap-10">
          <LatinSquareGrid
            key={currentPuzzle.id}
            puzzle={currentPuzzle}
            isConfirmed={isCurrentConfirmed}
            isCorrect={currentAnswerRecord?.isCorrect ?? false}
            showSolutionSteps={isCurrentConfirmed && showSolutionSteps}
          />

          {/* Answer Options (vertical column beside grid on desktop, 5-across on mobile) */}
          <div className="w-full sm:w-auto">
            <p className="text-center text-xs font-medium text-muted sm:text-left">
              Options
            </p>

            <div
              role="radiogroup"
              aria-label="Possible symbols"
              className="mx-auto mt-2.5 grid max-w-md grid-cols-5 gap-2.5 sm:mx-0 sm:w-20 sm:grid-cols-1 sm:gap-2"
            >
              {SYMBOLS.map((sym) => {
                const isSelected = isCurrentConfirmed
                  ? currentAnswerRecord.selectedAnswer === sym
                  : selectedOption === sym;
                const isCorrectOption = currentPuzzle.answer === sym;

                let btnClass =
                  "border-border-strong bg-surface text-foreground hover:border-accent hover:bg-accent-soft/40";

                if (!isCurrentConfirmed) {
                  if (isSelected) {
                    btnClass =
                      "border-accent bg-accent-soft text-accent ring-2 ring-accent";
                  }
                } else {
                  if (isCorrectOption) {
                    btnClass =
                      "border-success bg-success-soft text-success ring-2 ring-success";
                  } else if (isSelected && !currentAnswerRecord.isCorrect) {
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
                    disabled={isCurrentConfirmed}
                    onClick={() => setSelectedOption(sym)}
                    className={`flex h-11 items-center justify-center rounded-lg border font-mono text-base font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 sm:h-11 ${
                      isCurrentConfirmed ? "cursor-default" : "cursor-pointer"
                    } ${btnClass}`}
                  >
                    {sym}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Confirm / Immediate Feedback & Next Action */}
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
                  : "Select a symbol to confirm"}
              </button>
              <p className="hidden sm:block text-[11px] text-muted">
                Keyboard: press <kbd className="font-mono">A–E</kbd> to select,{" "}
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
                      Correct: the missing symbol at{" "}
                      <span className="font-mono font-semibold">
                        {formatCellCoordinate(
                          currentPuzzle.target.row,
                          currentPuzzle.target.col
                        )}
                      </span>{" "}
                      is{" "}
                      <span className="font-mono font-semibold">
                        {currentPuzzle.answer}
                      </span>
                      .
                    </p>
                  ) : (
                    <p className="font-medium">
                      Incorrect: the correct answer at{" "}
                      <span className="font-mono font-semibold">
                        {formatCellCoordinate(
                          currentPuzzle.target.row,
                          currentPuzzle.target.col
                        )}
                      </span>{" "}
                      is{" "}
                      <span className="font-mono font-semibold">
                        {currentPuzzle.answer}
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

              {currentPuzzle.analysis.steps &&
                currentPuzzle.analysis.steps.length > 0 && (
                  <div className="rounded-lg border border-border bg-background p-4 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-foreground">
                        Solution Path
                      </p>
                      <label className="inline-flex items-center gap-2 text-xs font-medium text-muted cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={showSolutionSteps}
                          onChange={(e) =>
                            setShowSolutionSteps(e.target.checked)
                          }
                          className="h-3.5 w-3.5 rounded border-border-strong accent-accent"
                        />
                        Fill solution steps in grid
                      </label>
                    </div>
                    <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-foreground">
                      {currentPuzzle.analysis.steps.map((step, idx) => (
                        <li key={idx} className="leading-relaxed">
                          {step}
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
