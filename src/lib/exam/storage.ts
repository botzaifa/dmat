import type {
  ActiveExamSession,
  CompletedExamResult,
  ExamDifficultyChoice,
  ExamHistorySummary,
  ExamModuleId,
  FullExamFlowState,
} from "./types";

const KEYS = {
  activeMockExam: "dmat_exam_active_mock_v1",
  activeFullExam: "dmat_exam_active_full_v1",
  activeTimedModulePrefix: "dmat_exam_active_timed_v1_",
  examHistory: "dmat_exam_history_v1",
  lastResultPrefix: "dmat_exam_last_result_v1_",
} as const;

const MAX_HISTORY_ENTRIES = 60;

export interface ExamStorageSnapshot {
  activeMockExam: ActiveExamSession | null;
  activeFullExam: FullExamFlowState | null;
  activeTimedByModule: Partial<Record<ExamModuleId, ActiveExamSession>>;
  history: ExamHistorySummary[];
}

const SERVER_SNAPSHOT: ExamStorageSnapshot = {
  activeMockExam: null,
  activeFullExam: null,
  activeTimedByModule: {},
  history: [],
};

let cachedSnapshot: ExamStorageSnapshot | null = null;
const listeners = new Set<() => void>();

function emitStorageChange(): void {
  cachedSnapshot = null;
  for (const listener of listeners) {
    listener();
  }
}

function isBrowser(): boolean {
  return (
    typeof window !== "undefined" && typeof window.localStorage !== "undefined"
  );
}

function safeReadJson<T>(key: string, fallback: T): T {
  if (!isBrowser()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota / private mode failures gracefully
  }
}

function safeRemove(key: string): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore
  }
}

function isValidActiveSession(val: unknown): val is ActiveExamSession {
  if (!val || typeof val !== "object") return false;
  const s = val as ActiveExamSession;
  if (
    typeof s.id !== "string" ||
    typeof s.startedAt !== "number" ||
    typeof s.deadlineAt !== "number" ||
    !Array.isArray(s.questions) ||
    s.questions.length === 0 ||
    !Array.isArray(s.sections)
  ) {
    return false;
  }
  const hasLegacyFigureQuestion = s.questions.some(
    (q) =>
      q.kind === "figure-sequences" &&
      !Array.isArray(
        (q.payload as { image1Options?: unknown } | undefined)?.image1Options
      )
  );
  return !hasLegacyFigureQuestion;
}

export function getActiveMockExamSession(): ActiveExamSession | null {
  const s = safeReadJson<unknown>(KEYS.activeMockExam, null);
  return isValidActiveSession(s) ? s : null;
}

export function saveActiveMockExamSession(
  session: ActiveExamSession | null
): void {
  if (!isBrowser()) return;
  if (session === null) {
    safeRemove(KEYS.activeMockExam);
  } else {
    safeWriteJson(KEYS.activeMockExam, session);
  }
  emitStorageChange();
}

export function getActiveFullExamFlow(): FullExamFlowState | null {
  const f = safeReadJson<unknown>(KEYS.activeFullExam, null);
  if (!f || typeof f !== "object") return null;
  const flow = f as FullExamFlowState;
  if (
    typeof flow.id !== "string" ||
    (flow.stage !== "core" &&
      flow.stage !== "break" &&
      flow.stage !== "subject")
  ) {
    return null;
  }
  return flow;
}

export function saveActiveFullExamFlow(
  flow: FullExamFlowState | null
): void {
  if (!isBrowser()) return;
  if (flow === null) {
    safeRemove(KEYS.activeFullExam);
  } else {
    safeWriteJson(KEYS.activeFullExam, flow);
  }
  emitStorageChange();
}

export function getActiveTimedSession(
  moduleId: ExamModuleId
): ActiveExamSession | null {
  const s = safeReadJson<unknown>(
    `${KEYS.activeTimedModulePrefix}${moduleId}`,
    null
  );
  return isValidActiveSession(s) ? s : null;
}

export function saveActiveTimedSession(
  moduleId: ExamModuleId,
  session: ActiveExamSession | null
): void {
  if (!isBrowser()) return;
  const key = `${KEYS.activeTimedModulePrefix}${moduleId}`;
  if (session === null) {
    safeRemove(key);
  } else {
    safeWriteJson(key, session);
  }
  emitStorageChange();
}

export function getExamHistory(): ExamHistorySummary[] {
  const arr = safeReadJson<ExamHistorySummary[]>(KEYS.examHistory, []);
  return Array.isArray(arr) ? arr : [];
}

export function saveExamHistorySummary(
  summary: ExamHistorySummary
): ExamHistorySummary[] {
  const existing = getExamHistory().filter((item) => item.id !== summary.id);
  const updated = [summary, ...existing].slice(0, MAX_HISTORY_ENTRIES);
  safeWriteJson(KEYS.examHistory, updated);
  emitStorageChange();
  return updated;
}

export function saveLastExamResult(
  scopeKey: string,
  result: CompletedExamResult | null
): void {
  const key = `${KEYS.lastResultPrefix}${scopeKey}`;
  if (result === null) {
    safeRemove(key);
  } else {
    safeWriteJson(key, result);
  }
}

export function getLastExamResult(
  scopeKey: string
): CompletedExamResult | null {
  const res = safeReadJson<CompletedExamResult | null>(
    `${KEYS.lastResultPrefix}${scopeKey}`,
    null
  );
  if (!res || !Array.isArray(res.gradedQuestions)) return null;
  return res;
}

export function clearExamHistory(): void {
  if (!isBrowser()) return;
  safeRemove(KEYS.examHistory);
  emitStorageChange();
}

export function subscribeExamStorage(listener: () => void): () => void {
  listeners.add(listener);
  if (!isBrowser()) {
    return () => {
      listeners.delete(listener);
    };
  }
  const onStorage = () => emitStorageChange();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function getExamStorageSnapshot(): ExamStorageSnapshot {
  if (!isBrowser()) return SERVER_SNAPSHOT;
  if (cachedSnapshot) return cachedSnapshot;

  const activeTimedByModule: Partial<Record<ExamModuleId, ActiveExamSession>> = {};
  const modules: ExamModuleId[] = [
    "figure-sequences",
    "mathematical-equations",
    "latin-squares",
    "subject-module",
  ];
  for (const mod of modules) {
    const s = getActiveTimedSession(mod);
    if (s) activeTimedByModule[mod] = s;
  }

  cachedSnapshot = {
    activeMockExam: getActiveMockExamSession(),
    activeFullExam: getActiveFullExamFlow(),
    activeTimedByModule,
    history: getExamHistory(),
  };
  return cachedSnapshot;
}

export function getExamServerSnapshot(): ExamStorageSnapshot {
  return SERVER_SNAPSHOT;
}

export function formatExamDifficulty(diff: ExamDifficultyChoice): string {
  switch (diff) {
    case "easy":
      return "Easy";
    case "medium":
      return "Medium";
    case "hard":
      return "Hard";
    case "mixed":
      return "Mixed (Exam)";
  }
}
