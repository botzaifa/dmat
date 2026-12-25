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
import { generateFigureSessionQuestions } from "@/lib/figure-sequences/generator";
import {
  clearFigureSequencesLocalData,
  getDifficultyLabel,
  getFigureSequencesServerSnapshot,
  getFigureSequencesStorageSnapshot,
  getSeenFigureSignatures,
  recordSeenFigureSignatures,
  saveActiveFigureSession,
  saveCompletedFigureSession,
  subscribeFigureSequencesStorage,
} from "@/lib/figure-sequences/storage";
import {
  QUESTIONS_PER_SESSION,
  formatFigurePairDisplay,
  isCompleteFigurePair,
  type AnsweredFigureQuestion,
  type CompletedFigureSessionSummary,
  type Difficulty,
  type FigureSessionState,
} from "@/lib/figure-sequences/types";
import { ResultsSummary } from "./ResultsSummary";
import { SequenceStrip } from "./SequenceStrip";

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
    tag: "1 figure · 4×4 matrix",
    description:
      "Single figure following clear horizontal, vertical, diagonal bounce, perimeter walk, or rotation rules across 4 given + 2 missing matrices.",
  },
  {
    id: "medium",
    title: "Medium",
    tag: "2–3 figures · 4×4 matrix",
    description:
      "Two to three non-overlapping figures combining independent movement tracks, rotations, and 2–3 color cycles.",
  },
  {
    id: "hard",
    title: "Hard",
    tag: "3–4 figures · x + 1 steps",
    description:
      "Dense 4×4 sequences combining x + 1 acceleration, multi-color cycles, reflections, and near-miss matrix distractors.",
  },
];

export function PracticeWorkspace() {
  const [phase, setPhase] = useState<WorkspacePhase>("setup");
  const [selectedDifficulty, setSelectedDifficulty] =
    useState<Difficulty>("medium");
  const [session, setSession] = useState<FigureSessionState | null>(null);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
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
    subscribeFigureSequencesStorage,
    getFigureSequencesStorageSnapshot,
    getFigureSequencesServerSnapshot
  );

  const examSnapshot = useSyncExternalStore(
    subscribeExamStorage,
    getExamStorageSnapshot,
    getExamServerSnapshot
  );
  const activeTimedSession =
    examSnapshot.activeTimedByModule["figure-sequences"] ?? null;
  const timedHistory = examSnapshot.history.filter(
    (h) => h.mode === "timed_module" && h.moduleId === "figure-sequences"
  );

  const startTimedSession = useCallback(
    (difficulty: Difficulty) => {
      const timed = createTimedModuleSession({
        moduleId: "figure-sequences",
        difficulty,
        durationMinutes: timedMinutes,
        questionCount: QUESTIONS_PER_SESSION,
      });
      setTimedResult(null);
      saveActiveTimedSession("figure-sequences", timed);
    },
    [timedMinutes]
  );

  const startNewSession = useCallback((difficulty: Difficulty) => {
    const seen = getSeenFigureSignatures();
    const questions = generateFigureSessionQuestions(
      difficulty,
      seen,
      QUESTIONS_PER_SESSION
    );
    recordSeenFigureSignatures(questions.map((q) => q.signature));

    const newSession: FigureSessionState = {
      id: `fs-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      difficulty,
      startedAt: Date.now(),
      completedAt: null,
      questions,
      currentIndex: 0,
      answers: [],
    };

    saveActiveFigureSession(newSession);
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
    const resumed: FigureSessionState = {
      ...savedActiveSession,
      currentIndex: resumeIndex,
    };
    setSession(resumed);
    setSelectedDifficulty(resumed.difficulty);
    setSelectedOption(null);
    setPhase("active");
  }, [savedActiveSession]);

  const discardSavedSession = useCallback(() => {
    saveActiveFigureSession(null);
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
    if (
      !session ||
      !currentQuestion ||
      !isCompleteFigurePair(selectedOption) ||
      isCurrentConfirmed
    ) {
      return;
    }

    const answerRecord: AnsweredFigureQuestion = {
      questionIndex: session.currentIndex,
      question: currentQuestion,
      selectedAnswer: selectedOption,
      isCorrect: selectedOption === currentQuestion.answer,
      answeredAt: Date.now(),
    };

    const updatedSession: FigureSessionState = {
      ...session,
      answers: [...session.answers, answerRecord],
    };

    setSession(updatedSession);
    saveActiveFigureSession(updatedSession);
  }, [session, currentQuestion, selectedOption, isCurrentConfirmed]);

  const handleNextQuestion = useCallback(() => {
    if (!session || !isCurrentConfirmed) return;

    const nextIndex = session.currentIndex + 1;

    if (nextIndex >= session.questions.length) {
      const correctCount = session.answers.filter((a) => a.isCorrect).length;
      const totalQuestions = session.answers.length;
      const summary: CompletedFigureSessionSummary = {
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

      saveCompletedFigureSession(summary);
      saveActiveFigureSession(null);
      setSession({ ...session, completedAt: Date.now() });
      setPhase("results");
      return;
    }

    const updatedSession: FigureSessionState = {
      ...session,
      currentIndex: nextIndex,
    };
    setSession(updatedSession);
    saveActiveFigureSession(updatedSession);
    setSelectedOption(null);
  }, [session, isCurrentConfirmed]);

  const handleExitToSetup = useCallback(() => {
    setPhase("setup");
    setSelectedOption(null);
  }, []);

  const handleClearHistory = useCallback(() => {
    clearFigureSequencesLocalData();
  }, []);

  // Keyboard shortcut during active session: Enter to confirm (once both images selected) or advance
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

      if (e.key === "Enter") {
        if (target && target.tagName === "BUTTON") return;
        if (!isCurrentConfirmed && isCompleteFigurePair(selectedOption)) {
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
          saveActiveTimedSession("figure-sequences", updated)
        }
        onComplete={(result) => {
          saveExamHistorySummary(toHistorySummary(result));
          saveActiveTimedSession("figure-sequences", null);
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
              Figure Sequences
            </span>
          </nav>

          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Figure Sequences Practice
              </h1>
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">
                Examine the four 4×4 coloured matrices, identify the underlying
                movement, rotation, and colour rules, and choose the matching
                continuation matrices for{" "}
                <span className="font-mono font-semibold text-foreground">
                  Image 1
                </span>{" "}
                and{" "}
                <span className="font-mono font-semibold text-foreground">
                  Image 2
                </span>
                .
              </p>
            </div>
            {seenCount > 0 && (
              <span className="text-xs font-medium text-muted">
                {seenCount} unique sequences completed locally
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
                Each session generates 20 fresh, non-repeating figure sequences.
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
                ? "Untimed practice · Immediate verification and rule explanations"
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
            subtitle="Completed timed Figure Sequences drills stored locally."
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
    <div className="mx-auto w-full max-w-5xl space-y-6 animate-fade-in">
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

      {/* Sequence & Visual Options Workspace */}
      <div className="rounded-xl border border-border-strong bg-surface p-5 sm:p-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <span>
            Choose the correct continuation matrix (1–3) for both{" "}
            <strong className="font-semibold text-foreground">Image 1</strong>{" "}
            and{" "}
            <strong className="font-semibold text-foreground">Image 2</strong>.
          </span>
          <span className="font-mono">
            4 given · 2 missing
          </span>
        </div>

        <SequenceStrip
          key={currentQuestion.id}
          sequence={currentQuestion.sequence}
          targets={currentQuestion.targets}
          image1Options={currentQuestion.image1Options}
          image2Options={currentQuestion.image2Options}
          selectedAnswer={
            isCurrentConfirmed
              ? currentAnswerRecord.selectedAnswer
              : selectedOption
          }
          correctAnswer={currentQuestion.answer}
          onSelectAnswer={(next) => setSelectedOption(next)}
          isConfirmed={isCurrentConfirmed}
        />

        {/* Confirm / Immediate Feedback & Next Action */}
        <div className="mt-7 border-t border-border pt-6">
          {!isCurrentConfirmed ? (
            <div className="flex flex-col items-center gap-3">
              <button
                type="button"
                disabled={!isCompleteFigurePair(selectedOption)}
                onClick={handleConfirmAnswer}
                className="w-full max-w-md rounded-md bg-accent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 cursor-pointer"
              >
                {isCompleteFigurePair(selectedOption)
                  ? `Confirm Answer (${formatFigurePairDisplay(selectedOption)})`
                  : selectedOption
                  ? `Select remaining target (${formatFigurePairDisplay(selectedOption)})`
                  : "Select Image 1 and Image 2 to confirm"}
              </button>
              <p className="hidden sm:block text-[11px] text-muted">
                Select one matrix under each <kbd className="font-mono">?</kbd>, then press{" "}
                <kbd className="font-mono">Enter</kbd> to confirm
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between animate-fade-in">
              <div
                role="status"
                aria-live="polite"
                className={`flex-1 rounded-lg border px-4 py-3 text-sm ${
                  currentAnswerRecord.isCorrect
                    ? "border-success-border bg-success-soft text-success"
                    : "border-danger-border bg-danger-soft text-danger"
                }`}
              >
                <p className="font-medium">
                  {currentAnswerRecord.isCorrect ? (
                    <>
                      Correct:{" "}
                      <span className="font-mono font-semibold">
                        {formatFigurePairDisplay(currentQuestion.answer)}
                      </span>{" "}
                      completes the sequence.
                    </>
                  ) : (
                    <>
                      Incorrect: the correct answer is{" "}
                      <span className="font-mono font-semibold">
                        {formatFigurePairDisplay(currentQuestion.answer)}
                      </span>{" "}
                      <span className="font-normal">
                        (you selected{" "}
                        <span className="font-mono font-semibold">
                          {formatFigurePairDisplay(
                            currentAnswerRecord.selectedAnswer
                          )}
                        </span>
                        ).
                      </span>
                    </>
                  )}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-foreground/80">
                  {currentQuestion.explanation}
                </p>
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
          )}
        </div>
      </div>
    </div>
  );
}
