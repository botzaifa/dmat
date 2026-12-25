import { isCompleteFigurePair } from "../figure-sequences/types";
import { computeTimeTakenMs } from "./timer";
import type {
  ActiveExamSession,
  CompletedExamResult,
  ExamHistorySummary,
  GradedExamQuestion,
  SectionPerformance,
} from "./types";

/**
 * Grades an active timed practice or mock examination session cleanly,
 * calculating overall metrics, time taken, and section-wise performance.
 */
export function gradeExamSession(
  session: ActiveExamSession,
  options?: { submittedAt?: number; autoSubmitted?: boolean }
): CompletedExamResult {
  const autoSubmitted = options?.autoSubmitted ?? false;
  const rawSubmittedAt = options?.submittedAt ?? Date.now();
  const submittedAt = autoSubmitted
    ? Math.min(rawSubmittedAt, session.deadlineAt)
    : rawSubmittedAt;
  const timeTakenMs = computeTimeTakenMs(
    session.startedAt,
    session.durationMs,
    submittedAt
  );

  const markedSet = new Set(session.markedIds);
  const gradedQuestions: GradedExamQuestion[] = session.questions.map((q) => {
    const selectedAnswer = session.answers[q.id] ?? null;
    const isAttempted =
      q.kind === "figure-sequences"
        ? isCompleteFigurePair(selectedAnswer)
        : selectedAnswer !== null;
    const isCorrect = isAttempted && selectedAnswer === q.correctAnswer;
    return {
      question: q,
      selectedAnswer,
      isAttempted,
      isCorrect,
      isMarked: markedSet.has(q.id),
    };
  });

  const totalQuestions = gradedQuestions.length;
  const attemptedCount = gradedQuestions.filter((g) => g.isAttempted).length;
  const correctCount = gradedQuestions.filter((g) => g.isCorrect).length;
  const incorrectCount = gradedQuestions.filter(
    (g) => g.isAttempted && !g.isCorrect
  ).length;
  const unansweredCount = totalQuestions - attemptedCount;
  const accuracy =
    totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  const sectionPerformance: SectionPerformance[] = session.sections.map((sec) => {
    const items = gradedQuestions.filter(
      (g) => g.question.sectionId === sec.id
    );
    const secTotal = items.length;
    const secAttempted = items.filter((g) => g.isAttempted).length;
    const secCorrect = items.filter((g) => g.isCorrect).length;
    const secIncorrect = items.filter(
      (g) => g.isAttempted && !g.isCorrect
    ).length;
    const secUnanswered = secTotal - secAttempted;
    const secAccuracy =
      secTotal > 0 ? Math.round((secCorrect / secTotal) * 100) : 0;

    return {
      sectionId: sec.id,
      sectionTitle: sec.title,
      totalQuestions: secTotal,
      attemptedCount: secAttempted,
      correctCount: secCorrect,
      incorrectCount: secIncorrect,
      unansweredCount: secUnanswered,
      accuracy: secAccuracy,
    };
  });

  return {
    id: session.id,
    mode: session.mode,
    title: session.title,
    difficulty: session.difficulty,
    moduleId: session.moduleId,
    startedAt: session.startedAt,
    submittedAt,
    durationMs: session.durationMs,
    timeTakenMs,
    autoSubmitted,
    totalQuestions,
    attemptedCount,
    correctCount,
    incorrectCount,
    unansweredCount,
    accuracy,
    sectionPerformance,
    gradedQuestions,
  };
}

export function toHistorySummary(result: CompletedExamResult): ExamHistorySummary {
  return {
    id: result.id,
    mode: result.mode,
    title: result.title,
    difficulty: result.difficulty,
    moduleId: result.moduleId,
    submittedAt: result.submittedAt,
    durationMs: result.durationMs,
    timeTakenMs: result.timeTakenMs,
    autoSubmitted: result.autoSubmitted,
    totalQuestions: result.totalQuestions,
    attemptedCount: result.attemptedCount,
    correctCount: result.correctCount,
    incorrectCount: result.incorrectCount,
    unansweredCount: result.unansweredCount,
    accuracy: result.accuracy,
    sectionPerformance: result.sectionPerformance,
  };
}
