import test from "node:test";
import assert from "node:assert/strict";
import {
  createCoreMockExamSession,
  createTimedModuleSession,
} from "../generator";
import { gradeExamSession, toHistorySummary } from "../grading";
import {
  computeTimeTakenMs,
  CORE_MOCK_DURATION_MINUTES,
  formatDurationClock,
  formatElapsedReadable,
  getRemainingMs,
  isSessionExpired,
} from "../timer";

test("wall-clock timer calculations are accurate and clamp properly", () => {
  const start = 1_700_000_000_000;
  const duration = 90 * 60 * 1000;
  const deadline = start + duration;

  assert.equal(getRemainingMs(deadline, start), duration);
  assert.equal(getRemainingMs(deadline, start + 30_000), duration - 30_000);
  assert.equal(getRemainingMs(deadline, deadline + 5_000), 0);

  assert.equal(isSessionExpired(deadline, deadline - 1), false);
  assert.equal(isSessionExpired(deadline, deadline), true);
  assert.equal(isSessionExpired(deadline, deadline + 10_000), true);

  assert.equal(computeTimeTakenMs(start, duration, start + 125_000), 125_000);
  assert.equal(computeTimeTakenMs(start, duration, deadline + 99_000), duration);

  assert.equal(formatDurationClock(90 * 60 * 1000), "01:30:00");
  assert.equal(formatDurationClock(15 * 60 * 1000 + 4_000), "15:04");
  assert.equal(formatElapsedReadable(75_000), "1m 15s");
});

test("createCoreMockExamSession builds a valid 90-minute 3-section 60-question exam", () => {
  const now = 1_700_000_000_000;
  const exam = createCoreMockExamSession({ difficulty: "mixed", now });

  assert.equal(exam.mode, "core_mock");
  assert.equal(exam.durationMs, CORE_MOCK_DURATION_MINUTES * 60 * 1000);
  assert.equal(exam.deadlineAt, now + 90 * 60 * 1000);
  assert.equal(exam.sections.length, 3);
  assert.equal(exam.questions.length, 60);

  assert.deepEqual(
    exam.sections.map((s) => s.id),
    ["figure-sequences", "mathematical-equations", "latin-squares"]
  );
  for (const sec of exam.sections) {
    assert.equal(sec.count, 20);
  }

  const ids = new Set(exam.questions.map((q) => q.id));
  assert.equal(ids.size, 60);

  // Verify mixed difficulty across each section
  const fsDiffs = new Set(
    exam.questions
      .filter((q) => q.sectionId === "figure-sequences")
      .map((q) => q.payload.difficulty)
  );
  assert.equal(fsDiffs.size, 3);
});

test("createTimedModuleSession supports configurable durations for all 3 modules", () => {
  const modules = [
    "figure-sequences",
    "mathematical-equations",
    "latin-squares",
  ] as const;

  for (const mod of modules) {
    const now = 1_700_000_000_000;
    const session = createTimedModuleSession({
      moduleId: mod,
      difficulty: "medium",
      durationMinutes: 15,
      now,
    });

    assert.equal(session.mode, "timed_module");
    assert.equal(session.moduleId, mod);
    assert.equal(session.durationMs, 15 * 60 * 1000);
    assert.equal(session.deadlineAt, now + 15 * 60 * 1000);
    assert.equal(session.questions.length, 20);
    assert.equal(session.sections.length, 1);
  }
});

test("gradeExamSession computes overall, section-wise, and auto-submit results accurately", () => {
  const now = 1_700_000_000_000;
  const exam = createCoreMockExamSession({ difficulty: "easy", now });

  // Answer first 10 Figure Sequences correctly, 5 Math Equations wrongly, leave rest unanswered
  for (let i = 0; i < 10; i++) {
    const q = exam.questions[i];
    exam.answers[q.id] = q.correctAnswer;
  }
  for (let i = 20; i < 25; i++) {
    const q = exam.questions[i];
    const wrong = q.correctAnswer === "A" ? "B" : "A";
    exam.answers[q.id] = wrong;
  }
  exam.markedIds.push(exam.questions[2].id, exam.questions[45].id);

  // Simulate auto-submit 5 minutes AFTER deadline
  const result = gradeExamSession(exam, {
    submittedAt: exam.deadlineAt + 5 * 60 * 1000,
    autoSubmitted: true,
  });

  assert.equal(result.autoSubmitted, true);
  assert.equal(result.timeTakenMs, exam.durationMs);
  assert.equal(result.totalQuestions, 60);
  assert.equal(result.attemptedCount, 15);
  assert.equal(result.correctCount, 10);
  assert.equal(result.incorrectCount, 5);
  assert.equal(result.unansweredCount, 45);
  assert.equal(result.accuracy, Math.round((10 / 60) * 100));

  assert.equal(result.sectionPerformance.length, 3);
  const [fsSec, meSec, lsSec] = result.sectionPerformance;

  assert.equal(fsSec.correctCount, 10);
  assert.equal(fsSec.incorrectCount, 0);
  assert.equal(fsSec.unansweredCount, 10);
  assert.equal(fsSec.accuracy, 50);

  assert.equal(meSec.correctCount, 0);
  assert.equal(meSec.incorrectCount, 5);
  assert.equal(meSec.unansweredCount, 15);
  assert.equal(meSec.accuracy, 0);

  assert.equal(lsSec.attemptedCount, 0);
  assert.equal(lsSec.unansweredCount, 20);

  const summary = toHistorySummary(result);
  assert.equal(summary.correctCount, 10);
  assert.equal(summary.sectionPerformance.length, 3);
});
