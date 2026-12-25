"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { gradeExamSession } from "@/lib/exam/grading";
import {
  formatDurationClock,
  getRemainingMs,
  isSessionExpired,
} from "@/lib/exam/timer";
import type {
  ActiveExamSession,
  CompletedExamResult,
  ExamQuestionItem,
} from "@/lib/exam/types";
import { isCompleteFigurePair } from "@/lib/figure-sequences/types";
import { OPTION_LABELS } from "@/lib/math-equations/types";
import { SUBJECT_OPTION_LABELS } from "@/lib/subject-module/types";
import { ExamQuestionView } from "./ExamQuestionView";

function isExamItemAnswered(
  q: ExamQuestionItem,
  rawAnswer: string | undefined
): boolean {
  if (!rawAnswer) return false;
  return q.kind === "figure-sequences" ? isCompleteFigurePair(rawAnswer) : true;
}

interface ExamRunnerProps {
  initialSession: ActiveExamSession;
  onPersistSession: (session: ActiveExamSession) => void;
  onComplete: (result: CompletedExamResult) => void;
}

export function ExamRunner({
  initialSession,
  onPersistSession,
  onComplete,
}: ExamRunnerProps) {
  const [session, setSession] = useState<ActiveExamSession>(initialSession);
  const [remainingMs, setRemainingMs] = useState<number>(() =>
    getRemainingMs(initialSession.deadlineAt)
  );
  const [showSubmitModal, setShowSubmitModal] = useState(false);

  const sessionRef = useRef(session);
  const submittedRef = useRef(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [initialSession.id]);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  const finalizeSubmission = useCallback(
    (autoSubmitted: boolean) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      const graded = gradeExamSession(sessionRef.current, {
        submittedAt: Date.now(),
        autoSubmitted,
      });
      onComplete(graded);
    },
    [onComplete]
  );

  // Authoritative wall-clock timer: checks deadline immediately via micro/macrotask,
  // every 250ms, and on tab visibility/focus changes.
  useEffect(() => {
    const syncClock = () => {
      const current = sessionRef.current;
      const now = Date.now();
      const rem = getRemainingMs(current.deadlineAt, now);
      setRemainingMs(rem);
      if (isSessionExpired(current.deadlineAt, now)) {
        finalizeSubmission(true);
      }
    };

    const immediateId = window.setTimeout(syncClock, 0);
    const intervalId = window.setInterval(syncClock, 250);
    window.addEventListener("visibilitychange", syncClock);
    window.addEventListener("focus", syncClock);

    return () => {
      window.clearTimeout(immediateId);
      window.clearInterval(intervalId);
      window.removeEventListener("visibilitychange", syncClock);
      window.removeEventListener("focus", syncClock);
    };
  }, [finalizeSubmission]);

  const updateSession = useCallback(
    (updater: (prev: ActiveExamSession) => ActiveExamSession) => {
      const next = updater(sessionRef.current);
      sessionRef.current = next;
      setSession(next);
      onPersistSession(next);
    },
    [onPersistSession]
  );

  const currentQuestion = session.questions[session.currentIndex];
  const totalQuestions = session.questions.length;
  const answeredCount = session.questions.filter((q) =>
    isExamItemAnswered(q, session.answers[q.id])
  ).length;
  const unansweredCount = totalQuestions - answeredCount;
  const markedSet = new Set(session.markedIds);
  const markedCount = session.markedIds.length;

  const isCurrentMarked = currentQuestion
    ? markedSet.has(currentQuestion.id)
    : false;
  const currentSelectedAnswer = currentQuestion
    ? session.answers[currentQuestion.id] ?? null
    : null;

  const currentSectionIndex = session.sections.findIndex(
    (sec) =>
      session.currentIndex >= sec.startIndex &&
      session.currentIndex < sec.startIndex + sec.count
  );
  const currentSection =
    currentSectionIndex >= 0
      ? session.sections[currentSectionIndex]
      : session.sections[0];

  const handleSelectAnswer = useCallback(
    (answer: string) => {
      if (!currentQuestion) return;
      updateSession((prev) => ({
        ...prev,
        answers: {
          ...prev.answers,
          [currentQuestion.id]: answer,
        },
      }));
    },
    [currentQuestion, updateSession]
  );

  const handleClearAnswer = useCallback(() => {
    if (!currentQuestion) return;
    updateSession((prev) => {
      const nextAnswers = { ...prev.answers };
      delete nextAnswers[currentQuestion.id];
      return { ...prev, answers: nextAnswers };
    });
  }, [currentQuestion, updateSession]);

  const handleToggleMark = useCallback(() => {
    if (!currentQuestion) return;
    updateSession((prev) => {
      const exists = prev.markedIds.includes(currentQuestion.id);
      return {
        ...prev,
        markedIds: exists
          ? prev.markedIds.filter((id) => id !== currentQuestion.id)
          : [...prev.markedIds, currentQuestion.id],
      };
    });
  }, [currentQuestion, updateSession]);

  const jumpToQuestion = useCallback(
    (idx: number) => {
      if (idx < 0 || idx >= totalQuestions) return;
      updateSession((prev) => ({
        ...prev,
        currentIndex: idx,
      }));
    },
    [totalQuestions, updateSession]
  );

  // Keyboard shortcuts during exam: A-E / 1-5 to select, Left/Right arrows to navigate, M to mark
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (showSubmitModal) return;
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
      const activeQ = sessionRef.current.questions[sessionRef.current.currentIndex];
      if (activeQ && activeQ.kind === "subject-module") {
        const lower = e.key.toLowerCase();
        if (lower === "a" || lower === "b" || lower === "c" || lower === "d") {
          handleSelectAnswer(lower);
          return;
        }
        if (key >= "1" && key <= "4") {
          handleSelectAnswer(SUBJECT_OPTION_LABELS[Number(key) - 1]);
          return;
        }
      } else if (activeQ && activeQ.kind !== "figure-sequences") {
        if (key >= "A" && key <= "E") {
          handleSelectAnswer(key);
          return;
        }
        if (key >= "1" && key <= "5") {
          handleSelectAnswer(OPTION_LABELS[Number(key) - 1]);
          return;
        }
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        jumpToQuestion(sessionRef.current.currentIndex - 1);
        return;
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        jumpToQuestion(sessionRef.current.currentIndex + 1);
        return;
      }
      if (key === "M") {
        e.preventDefault();
        handleToggleMark();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showSubmitModal, handleSelectAnswer, jumpToQuestion, handleToggleMark]);

  if (!currentQuestion) return null;

  const isLowTime = remainingMs <= 60_000;
  const isWarningTime = !isLowTime && remainingMs <= 5 * 60_000;
  const timerStyle = isLowTime
    ? "border-danger-border bg-danger-soft text-danger"
    : isWarningTime
    ? "border-amber-300 bg-amber-50 text-amber-800"
    : "border-border-strong bg-surface-muted text-foreground";

  const progressPercent = Math.round((answeredCount / totalQuestions) * 100);
  const isMultiSection = session.sections.length > 1;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 animate-fade-in">
      {/* Sticky Examination Status Bar */}
      <div className="sticky top-[68px] z-20 rounded-xl border border-border-strong bg-surface px-4 py-3.5 shadow-[0_2px_8px_rgba(16,24,40,0.06)] sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-semibold text-accent">
              {session.mode === "core_mock"
                ? "Core Mock Exam"
                : session.mode === "subject_mock"
                ? "Subject Mock Exam"
                : session.mode === "full_exam"
                ? "Full dMAT Exam"
                : "Timed Practice"}
            </span>
            <span className="text-border-strong" aria-hidden="true">
              |
            </span>
            {isMultiSection && currentSection ? (
              <span className="rounded-md border border-border bg-background px-2.5 py-0.5 text-xs font-medium text-foreground">
                Section {currentSectionIndex + 1} of {session.sections.length} ·{" "}
                {currentSection.title}
              </span>
            ) : (
              <span className="rounded-md border border-border bg-background px-2.5 py-0.5 text-xs font-medium text-foreground">
                {currentSection?.title}
              </span>
            )}
            <span className="font-mono text-sm font-semibold tabular-nums text-foreground">
              Q{session.currentIndex + 1}
              <span className="font-normal text-muted"> / {totalQuestions}</span>
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:block text-right text-xs text-muted">
              <span className="font-mono font-semibold text-foreground">
                {answeredCount}
              </span>{" "}
              / {totalQuestions} answered
            </div>

            <div
              role="timer"
              aria-live="off"
              aria-label={`Time remaining ${formatDurationClock(remainingMs)}`}
              className={`inline-flex items-center gap-2 rounded-md border px-3 py-1.5 font-mono text-sm font-semibold tabular-nums ${timerStyle}`}
            >
              <span className="text-[11px] font-sans font-medium opacity-75">
                Time left
              </span>
              <span>{formatDurationClock(remainingMs)}</span>
            </div>

            <button
              type="button"
              onClick={() => setShowSubmitModal(true)}
              className="rounded-md bg-foreground px-3.5 py-1.5 text-xs font-medium text-surface transition-opacity hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 sm:text-sm cursor-pointer"
            >
              {session.mode === "core_mock" ? "Submit Exam" : "Submit"}
            </button>
          </div>
        </div>

        {/* Overall Exam Progress Bar */}
        <div
          role="progressbar"
          aria-valuenow={answeredCount}
          aria-valuemin={0}
          aria-valuemax={totalQuestions}
          aria-label="Overall answered progress"
          className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-surface-muted"
        >
          <div
            className="h-full rounded-full bg-accent transition-all duration-300 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Main 2-Column Exam Workspace */}
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: Active Question Area */}
        <section className="rounded-xl border border-border-strong bg-surface p-5 sm:p-7 lg:col-span-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <h2 className="font-mono text-base font-semibold text-foreground">
                Question {session.currentIndex + 1} of {totalQuestions}
                <span className="ml-2 font-sans text-xs font-normal text-muted">
                  ({currentQuestion.sectionTitle})
                </span>
              </h2>
            </div>

            <div className="flex items-center gap-2">
              {currentSelectedAnswer && (
                <button
                  type="button"
                  onClick={handleClearAnswer}
                  className="rounded-md border border-border px-2.5 py-1.5 text-xs font-medium text-muted transition-colors hover:border-border-strong hover:text-foreground cursor-pointer"
                >
                  Clear Selection
                </button>
              )}
              <button
                type="button"
                aria-pressed={isCurrentMarked}
                onClick={handleToggleMark}
                className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  isCurrentMarked
                    ? "border-amber-500 bg-amber-50 text-amber-900"
                    : "border-border-strong bg-surface text-muted hover:text-foreground"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full ${
                    isCurrentMarked ? "bg-amber-500" : "bg-border-strong"
                  }`}
                />
                <span>{isCurrentMarked ? "Marked for Review" : "Mark for Review"}</span>
              </button>
            </div>
          </div>

          <ExamQuestionView
            key={currentQuestion.id}
            question={currentQuestion}
            selectedAnswer={currentSelectedAnswer}
            onSelectAnswer={handleSelectAnswer}
            revealSolution={false}
          />

          {/* Bottom Previous / Next Controls */}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
            <button
              type="button"
              disabled={session.currentIndex === 0}
              onClick={() => jumpToQuestion(session.currentIndex - 1)}
              className="inline-flex items-center gap-1.5 rounded-md border border-border-strong bg-surface px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
            >
              <span aria-hidden="true">←</span>
              <span>Previous</span>
            </button>

            <span className="hidden sm:inline text-[11px] text-muted">
              Shortcuts: <kbd className="font-mono">A–E</kbd> answer ·{" "}
              <kbd className="font-mono">M</kbd> mark ·{" "}
              <kbd className="font-mono">←/→</kbd> navigate
            </span>

            {session.currentIndex < totalQuestions - 1 ? (
              <button
                type="button"
                onClick={() => jumpToQuestion(session.currentIndex + 1)}
                className="inline-flex items-center gap-1.5 rounded-md bg-accent px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover cursor-pointer"
              >
                <span>Next</span>
                <span aria-hidden="true">→</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowSubmitModal(true)}
                className="inline-flex items-center gap-1.5 rounded-md bg-foreground px-5 py-2 text-sm font-medium text-surface transition-opacity hover:opacity-90 cursor-pointer"
              >
                <span>Review &amp; Submit</span>
                <span aria-hidden="true">→</span>
              </button>
            )}
          </div>
        </section>

        {/* Right: Question Navigation Panel */}
        <aside className="rounded-xl border border-border bg-surface p-5 lg:col-span-4 lg:sticky lg:top-40">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h3 className="text-sm font-semibold text-foreground">
              Question Navigator
            </h3>
            <span className="font-mono text-xs text-muted">
              {answeredCount}/{totalQuestions}
            </span>
          </div>

          {/* Status Summary */}
          <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
            <div className="rounded-md border border-border bg-background px-2 py-1.5">
              <p className="font-mono font-semibold text-accent">
                {answeredCount}
              </p>
              <p className="text-[11px] text-muted">Answered</p>
            </div>
            <div className="rounded-md border border-border bg-background px-2 py-1.5">
              <p className="font-mono font-semibold text-foreground">
                {unansweredCount}
              </p>
              <p className="text-[11px] text-muted">Unanswered</p>
            </div>
            <div className="rounded-md border border-border bg-background px-2 py-1.5">
              <p className="font-mono font-semibold text-amber-700">
                {markedCount}
              </p>
              <p className="text-[11px] text-muted">Marked</p>
            </div>
          </div>

          {/* Legend */}
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-muted">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm border border-accent bg-accent-soft" />
              Answered
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm border border-amber-500 bg-amber-50" />
              Marked
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm border border-border bg-surface" />
              Unanswered
            </span>
          </div>

          {/* Section-grouped Question Grid */}
          <div className="mt-4 max-h-[54vh] space-y-4 overflow-y-auto pr-1">
            {session.sections.map((sec, sIdx) => {
              const secQuestions = session.questions.slice(
                sec.startIndex,
                sec.startIndex + sec.count
              );
              const secAnswered = secQuestions.filter((q) =>
                isExamItemAnswered(q, session.answers[q.id])
              ).length;

              return (
                <div key={sec.id} className="space-y-2">
                  {isMultiSection && (
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => jumpToQuestion(sec.startIndex)}
                        className="text-left text-xs font-semibold text-foreground hover:text-accent transition-colors cursor-pointer"
                      >
                        {sIdx + 1}. {sec.title}
                      </button>
                      <span className="font-mono text-[11px] text-muted">
                        {secAnswered}/{sec.count}
                      </span>
                    </div>
                  )}

                  <div className="grid grid-cols-5 gap-1.5">
                    {secQuestions.map((q) => {
                      const idx = q.globalIndex;
                      const isCurrent = idx === session.currentIndex;
                      const isAnswered = isExamItemAnswered(
                        q,
                        session.answers[q.id]
                      );
                      const isMarked = markedSet.has(q.id);

                      let tileClass =
                        "border-border bg-surface text-muted hover:border-border-strong hover:text-foreground";
                      if (isMarked) {
                        tileClass =
                          "border-amber-500 bg-amber-50 text-amber-900 hover:border-amber-600";
                      } else if (isAnswered) {
                        tileClass =
                          "border-accent-border bg-accent-soft text-accent hover:border-accent";
                      }

                      if (isCurrent) {
                        tileClass += " ring-2 ring-accent ring-offset-1 font-bold";
                      }

                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => jumpToQuestion(idx)}
                          aria-label={`Question ${idx + 1}${
                            isAnswered ? ", answered" : ", unanswered"
                          }${isMarked ? ", marked for review" : ""}`}
                          aria-current={isCurrent ? "step" : undefined}
                          className={`relative flex h-8 items-center justify-center rounded border font-mono text-xs font-medium transition-all cursor-pointer ${tileClass}`}
                        >
                          {idx + 1}
                          {isMarked && isAnswered && (
                            <span
                              aria-hidden="true"
                              className="absolute right-0.5 top-0.5 h-1.5 w-1.5 rounded-full bg-accent"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      </div>

      {/* Confirmation Modal before Manual Submission */}
      {showSubmitModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="submit-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/45 p-4 backdrop-blur-[1px]"
        >
          <div className="w-full max-w-md rounded-xl border border-border-strong bg-surface p-6 shadow-xl animate-fade-in">
            <h3
              id="submit-dialog-title"
              className="text-lg font-semibold text-foreground"
            >
              {session.mode === "core_mock"
                ? "Submit Core Module Examination?"
                : session.mode === "subject_mock"
                ? "Submit Subject Module Examination?"
                : session.mode === "full_exam"
                ? "Submit Examination Block?"
                : "Submit Timed Practice Session?"}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Once submitted, your answers will be graded and explanations will
              be unlocked. You cannot return to edit responses afterward.
            </p>

            <div className="mt-5 space-y-2.5 rounded-lg border border-border bg-background p-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted">Total Questions</span>
                <span className="font-mono font-semibold text-foreground">
                  {totalQuestions}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Answered</span>
                <span className="font-mono font-semibold text-accent">
                  {answeredCount}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Unanswered Remaining</span>
                <span
                  className={`font-mono font-semibold ${
                    unansweredCount > 0 ? "text-danger" : "text-success"
                  }`}
                >
                  {unansweredCount}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Marked for Review</span>
                <span className="font-mono font-semibold text-amber-700">
                  {markedCount}
                </span>
              </div>
            </div>

            {unansweredCount > 0 && (
              <p className="mt-3 text-xs font-medium text-danger">
                You still have {unansweredCount} unanswered question
                {unansweredCount > 1 ? "s" : ""}.
              </p>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowSubmitModal(false)}
                className="rounded-md border border-border-strong bg-surface px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-muted cursor-pointer"
              >
                Continue Working
              </button>
              <button
                type="button"
                onClick={() => finalizeSubmission(false)}
                className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover cursor-pointer"
              >
                Confirm &amp; Submit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
