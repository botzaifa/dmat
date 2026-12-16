import type {
  CompletedMathSessionSummary,
  Difficulty,
  MathSessionState,
} from "./types";

const KEYS = {
  seenSignatures: "dmat_me_seen_signatures_v1",
  sessionHistory: "dmat_me_session_history_v1",
  activeSession: "dmat_me_active_session_v1",
} as const;

const MAX_SEEN_SIGNATURES = 2500;
const MAX_SESSION_HISTORY = 50;

export interface MathEquationsStorageSnapshot {
  history: CompletedMathSessionSummary[];
  seenCount: number;
  activeSession: MathSessionState | null;
}

const SERVER_SNAPSHOT: MathEquationsStorageSnapshot = {
  history: [],
  seenCount: 0,
  activeSession: null,
};

let cachedSnapshot: MathEquationsStorageSnapshot | null = null;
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
    // Ignore storage quota or private-browsing errors gracefully
  }
}

export function getSeenMathSignatures(): Set<string> {
  const arr = safeReadJson<string[]>(KEYS.seenSignatures, []);
  if (!Array.isArray(arr)) return new Set();
  return new Set(arr.filter((item): item is string => typeof item === "string"));
}

export function recordSeenMathSignatures(signatures: readonly string[]): void {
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

export function getMathSessionHistory(): CompletedMathSessionSummary[] {
  const arr = safeReadJson<CompletedMathSessionSummary[]>(
    KEYS.sessionHistory,
    []
  );
  if (!Array.isArray(arr)) return [];
  return arr;
}

export function saveCompletedMathSession(
  summary: CompletedMathSessionSummary
): CompletedMathSessionSummary[] {
  const existing = getMathSessionHistory().filter(
    (item) => item.id !== summary.id
  );
  const updated = [summary, ...existing].slice(0, MAX_SESSION_HISTORY);
  safeWriteJson(KEYS.sessionHistory, updated);
  emitStorageChange();
  return updated;
}

export function getActiveMathSession(): MathSessionState | null {
  const session = safeReadJson<MathSessionState | null>(
    KEYS.activeSession,
    null
  );
  if (
    !session ||
    !Array.isArray(session.questions) ||
    session.questions.length === 0 ||
    !Array.isArray(session.answers)
  ) {
    return null;
  }
  return session;
}

export function saveActiveMathSession(session: MathSessionState | null): void {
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

export function clearMathEquationsLocalData(): void {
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

export function subscribeMathEquationsStorage(listener: () => void): () => void {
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

export function getMathEquationsStorageSnapshot(): MathEquationsStorageSnapshot {
  if (!isBrowser()) return SERVER_SNAPSHOT;
  if (cachedSnapshot) return cachedSnapshot;

  const active = getActiveMathSession();
  cachedSnapshot = {
    history: getMathSessionHistory(),
    seenCount: getSeenMathSignatures().size,
    activeSession:
      active && active.answers.length < active.questions.length ? active : null,
  };
  return cachedSnapshot;
}

export function getMathEquationsServerSnapshot(): MathEquationsStorageSnapshot {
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
