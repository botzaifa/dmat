import { SUBJECT_MOCK_QUESTION_COUNT } from "../subject-module/generator";
import type { ExamModuleBlockBlueprint } from "./types";

export const CORE_MOCK_DURATION_MINUTES = 90;
export const SUBJECT_MOCK_DURATION_MINUTES = 90;
export const CORE_TO_SUBJECT_BREAK_MINUTES = 30;
export const DEFAULT_TIMED_PRACTICE_MINUTES = 25;

export const CORE_MODULE_BLUEPRINT: ExamModuleBlockBlueprint = {
  id: "core",
  title: "dMAT Core Module Examination",
  durationMinutes: CORE_MOCK_DURATION_MINUTES,
  sections: [
    {
      moduleId: "figure-sequences",
      title: "Figure Sequences",
      questionCount: 20,
    },
    {
      moduleId: "mathematical-equations",
      title: "Mathematical Equations",
      questionCount: 20,
    },
    {
      moduleId: "latin-squares",
      title: "Latin Squares",
      questionCount: 20,
    },
  ],
  breakAfterMinutes: CORE_TO_SUBJECT_BREAK_MINUTES,
};

export const SUBJECT_MODULE_BLUEPRINT: ExamModuleBlockBlueprint = {
  id: "subject",
  title: "dMAT Subject Module Examination",
  durationMinutes: SUBJECT_MOCK_DURATION_MINUTES,
  sections: [
    {
      moduleId: "subject-module",
      title: "Subject Module (Basic & Advanced Tasks)",
      questionCount: SUBJECT_MOCK_QUESTION_COUNT,
    },
  ],
};

/**
 * Computes remaining milliseconds strictly from wall-clock deadline rather than
 * interval tick counts, ensuring accuracy across tab throttling and reloads.
 */
export function getRemainingMs(deadlineAt: number, now: number = Date.now()): number {
  return Math.max(0, deadlineAt - now);
}

/**
 * Checks whether the session deadline has been reached or passed.
 */
export function isSessionExpired(
  deadlineAt: number,
  now: number = Date.now()
): boolean {
  return now >= deadlineAt;
}

/**
 * Computes accurate elapsed time clamped to `[0, durationMs]`.
 */
export function computeTimeTakenMs(
  startedAt: number,
  durationMs: number,
  submittedAt: number
): number {
  return Math.min(durationMs, Math.max(0, submittedAt - startedAt));
}

/**
 * Formats milliseconds into `HH:MM:SS` (when >= 1 hour) or `MM:SS`.
 */
export function formatDurationClock(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");

  if (hours > 0) {
    const hh = String(hours).padStart(2, "0");
    return `${hh}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

/**
 * Formats elapsed time cleanly for results summaries (e.g., "42m 18s" or "1h 12m").
 */
export function formatElapsedReadable(ms: number): string {
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m ${seconds}s`;
  }
  if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  }
  return `${seconds}s`;
}
