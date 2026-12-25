import {
  SUBJECT_DISCIPLINE_LABELS,
  type CompletedSubjectSessionSummary,
  type SubjectDisciplineFilter,
  type SubjectSessionState,
  type SubjectTierFilter,
} from "./types";

const KEYS = {
  seenSignatures: "dmat_sm_seen_signatures_v1",
  sessionHistory: "dmat_sm_session_history_v1",
  activeSession: "dmat_sm_active_session_v1",
} as const;

const MAX_SEEN_SIGNATURES = 1000;
const MAX_SESSION_HISTORY = 50;

export interface SubjectStorageSnapshot {
  history: CompletedSubjectSessionSummary[];
  seenCount: number;
  activeSession: SubjectSessionState | null;
}

const SERVER_SNAPSHOT: SubjectStorageSnapshot = {
  history: [],
  seenCount: 0,
  activeSession: null,
};

let cachedSnapshot: SubjectStorageSnapshot | null = null;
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
    // Ignore storage quota errors gracefully
  }
}

export function getSeenSubjectSignatures(): Set<string> {
  const arr = safeReadJson<string[]>(KEYS.seenSignatures, []);
  if (!Array.isArray(arr)) return new Set();
  return new Set(arr.filter((item): item is string => typeof item === "string"));
}

export function recordSeenSubjectSignatures(signatures: readonly string[]): void {
  if (!isBrowser() || signatures.length === 0) return;
  const existing = safeReadJson<string[]>(KEYS.seenSignatures, []);
  const deduped = Array.isArray(existing) ? [...existing] : [];
  const seen = new Set(deduped);

  for (const sig of signatures) {
    if (!seen.has(sig)) {
      seen.add(sig);
      deduped.push(sig);
    }
  }

  const trimmed =
    deduped.length > MAX_SEEN_SIGNATURES
      ? deduped.slice(deduped.length - MAX_SEEN_SIGNATURES)
      : deduped;

  safeWriteJson(KEYS.seenSignatures, trimmed);
  emitStorageChange();
}

export function getSubjectSessionHistory(): CompletedSubjectSessionSummary[] {
  const arr = safeReadJson<CompletedSubjectSessionSummary[]>(
    KEYS.sessionHistory,
    []
  );
  if (!Array.isArray(arr)) return [];
  return arr;
}

export function saveCompletedSubjectSession(
  summary: CompletedSubjectSessionSummary
): CompletedSubjectSessionSummary[] {
  const existing = getSubjectSessionHistory().filter(
    (item) => item.id !== summary.id
  );
  const updated = [summary, ...existing].slice(0, MAX_SESSION_HISTORY);
  safeWriteJson(KEYS.sessionHistory, updated);
  emitStorageChange();
  return updated;
}

export function getActiveSubjectSession(): SubjectSessionState | null {
  const session = safeReadJson<SubjectSessionState | null>(
    KEYS.activeSession,
    null
  );
  if (
    !session ||
    !Array.isArray(session.questions) ||
    session.questions.length === 0 ||
    !Array.isArray(session.units) ||
    !Array.isArray(session.answers)
  ) {
    return null;
  }
  return session;
}

export function saveActiveSubjectSession(
  session: SubjectSessionState | null
): void {
  if (!isBrowser()) return;
  if (session === null) {
    try {
      window.localStorage.removeItem(KEYS.activeSession);
    } catch {
      // Ignore
    }
    emitStorageChange();
    return;
  }
  safeWriteJson(KEYS.activeSession, session);
  emitStorageChange();
}

export function clearSubjectModuleLocalData(): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(KEYS.seenSignatures);
    window.localStorage.removeItem(KEYS.sessionHistory);
    window.localStorage.removeItem(KEYS.activeSession);
  } catch {
    // Ignore
  }
  emitStorageChange();
}

export function subscribeSubjectStorage(listener: () => void): () => void {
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

export function getSubjectStorageSnapshot(): SubjectStorageSnapshot {
  if (!isBrowser()) return SERVER_SNAPSHOT;
  if (cachedSnapshot) return cachedSnapshot;

  const active = getActiveSubjectSession();
  cachedSnapshot = {
    history: getSubjectSessionHistory(),
    seenCount: getSeenSubjectSignatures().size,
    activeSession:
      active && active.answers.length < active.questions.length ? active : null,
  };
  return cachedSnapshot;
}

export function getSubjectServerSnapshot(): SubjectStorageSnapshot {
  return SERVER_SNAPSHOT;
}

export function formatTierLabel(tier: SubjectTierFilter): string {
  switch (tier) {
    case "basic":
      return "Basic Tasks";
    case "advanced":
      return "Advanced Tasks";
    case "mixed":
      return "Basic & Advanced";
  }
}

export function formatDisciplineLabel(
  discipline: SubjectDisciplineFilter
): string {
  if (discipline === "all") return "All 5 Disciplines";
  return SUBJECT_DISCIPLINE_LABELS[discipline];
}
