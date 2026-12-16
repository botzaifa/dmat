import type {
  CompletedSessionSummary,
  Difficulty,
  PracticeSessionState,
} from "./types";

const KEYS = {
  seenSignatures: "dmat_ls_seen_signatures_v1",
  sessionHistory: "dmat_ls_session_history_v1",
  activeSession: "dmat_ls_active_session_v1",
} as const;

const MAX_SEEN_SIGNATURES = 2500;
const MAX_SESSION_HISTORY = 50;

export interface LatinSquaresStorageSnapshot {
  history: CompletedSessionSummary[];
  seenCount: number;
  activeSession: PracticeSessionState | null;
}

const SERVER_SNAPSHOT: LatinSquaresStorageSnapshot = {
  history: [],
  seenCount: 0,
  activeSession: null,
};

let cachedSnapshot: LatinSquaresStorageSnapshot | null = null;
const listeners = new Set<() => void>();

function emitStorageChange(): void {
  cachedSnapshot = null;
  for (const listener of listeners) {
    listener();
  }
}

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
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
    // Ignore storage quota or private-browsing errors gracefully
  }
}

export function getSeenPuzzleSignatures(): Set<string> {
  const arr = safeReadJson<string[]>(KEYS.seenSignatures, []);
  if (!Array.isArray(arr)) return new Set();
  return new Set(arr.filter((item): item is string => typeof item === "string"));
}

export function recordSeenPuzzleSignatures(signatures: readonly string[]): void {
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

export function getSessionHistory(): CompletedSessionSummary[] {
  const arr = safeReadJson<CompletedSessionSummary[]>(KEYS.sessionHistory, []);
  if (!Array.isArray(arr)) return [];
  return arr;
}

export function saveCompletedSession(summary: CompletedSessionSummary): CompletedSessionSummary[] {
  const existing = getSessionHistory().filter((item) => item.id !== summary.id);
  const updated = [summary, ...existing].slice(0, MAX_SESSION_HISTORY);
  safeWriteJson(KEYS.sessionHistory, updated);
  emitStorageChange();
  return updated;
}

export function getActiveSession(): PracticeSessionState | null {
  const session = safeReadJson<PracticeSessionState | null>(KEYS.activeSession, null);
  if (
    !session ||
    !Array.isArray(session.puzzles) ||
    session.puzzles.length === 0 ||
    !Array.isArray(session.answers)
  ) {
    return null;
  }
  return session;
}

export function saveActiveSession(session: PracticeSessionState | null): void {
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

export function clearLatinSquaresLocalData(): void {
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

export function subscribeLatinSquaresStorage(listener: () => void): () => void {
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

export function getLatinSquaresStorageSnapshot(): LatinSquaresStorageSnapshot {
  if (!isBrowser()) return SERVER_SNAPSHOT;
  if (cachedSnapshot) return cachedSnapshot;

  const active = getActiveSession();
  cachedSnapshot = {
    history: getSessionHistory(),
    seenCount: getSeenPuzzleSignatures().size,
    activeSession:
      active && active.answers.length < active.puzzles.length ? active : null,
  };
  return cachedSnapshot;
}

export function getLatinSquaresServerSnapshot(): LatinSquaresStorageSnapshot {
  return SERVER_SNAPSHOT;
}

export function getDifficultyLabel(difficulty: Difficulty): string {
  switch (difficulty) {
    case "easy":
      return "Easy";
    case "medium":
      return "Medium";
    case "hard":
      return "Hard";
  }
}
