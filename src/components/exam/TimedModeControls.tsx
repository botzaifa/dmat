"use client";

export type PracticeModeChoice = "untimed" | "timed";

const PRESET_DURATIONS = [10, 15, 20, 25, 30] as const;

interface TimedModeControlsProps {
  mode: PracticeModeChoice;
  onModeChange: (mode: PracticeModeChoice) => void;
  durationMinutes: number;
  onDurationChange: (minutes: number) => void;
  presets?: readonly number[];
  durationNote?: string;
}

export function TimedModeControls({
  mode,
  onModeChange,
  durationMinutes,
  onDurationChange,
  presets = PRESET_DURATIONS,
  durationNote = "Choose a custom time limit for this 20-question drill (not an official dMAT section limit).",
}: TimedModeControlsProps) {
  return (
    <div className="space-y-4">
      <div>
        <span className="text-sm font-medium text-foreground">
          Practice Mode
        </span>
        <div
          role="radiogroup"
          aria-label="Practice mode"
          className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2"
        >
          <button
            type="button"
            role="radio"
            aria-checked={mode === "untimed"}
            onClick={() => onModeChange("untimed")}
            className={`rounded-lg border px-4 py-3 text-left transition-all cursor-pointer ${
              mode === "untimed"
                ? "border-accent bg-accent-soft/55 ring-1 ring-accent"
                : "border-border bg-background hover:border-border-strong"
            }`}
          >
            <p className="text-sm font-semibold text-foreground">
              Untimed Practice
            </p>
            <p className="mt-0.5 text-xs text-muted">
              No time limit · Immediate feedback &amp; step-by-step explanations
              after each question.
            </p>
          </button>

          <button
            type="button"
            role="radio"
            aria-checked={mode === "timed"}
            onClick={() => onModeChange("timed")}
            className={`rounded-lg border px-4 py-3 text-left transition-all cursor-pointer ${
              mode === "timed"
                ? "border-accent bg-accent-soft/55 ring-1 ring-accent"
                : "border-border bg-background hover:border-border-strong"
            }`}
          >
            <p className="text-sm font-semibold text-foreground">
              Timed Practice
            </p>
            <p className="mt-0.5 text-xs text-muted">
              Configurable countdown · Navigate &amp; mark questions · Results
              shown upon submission.
            </p>
          </button>
        </div>
      </div>

      {mode === "timed" && (
        <div className="rounded-lg border border-border bg-background p-4 space-y-3 animate-fade-in">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-foreground">
                Configure Practice Duration
              </p>
              <p className="text-xs text-muted">{durationNote}</p>
            </div>
            <span className="rounded bg-surface px-2.5 py-1 font-mono text-xs font-semibold text-accent border border-accent-border">
              {durationMinutes} min
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {presets.map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => onDurationChange(mins)}
                className={`rounded-md border px-3 py-1.5 font-mono text-xs font-medium transition-colors cursor-pointer ${
                  durationMinutes === mins
                    ? "border-accent bg-accent text-white"
                    : "border-border-strong bg-surface text-foreground hover:border-accent"
                }`}
              >
                {mins} min
              </button>
            ))}

            <label className="ml-auto flex items-center gap-2 text-xs text-muted">
              <span>Custom (min):</span>
              <input
                type="number"
                min={1}
                max={90}
                value={durationMinutes}
                onChange={(e) => {
                  const parsed = parseInt(e.target.value, 10);
                  if (!Number.isNaN(parsed)) {
                    onDurationChange(Math.min(90, Math.max(1, parsed)));
                  }
                }}
                className="w-18 rounded-md border border-border-strong bg-surface px-2.5 py-1 font-mono text-xs font-semibold text-foreground focus:border-accent focus:outline-none"
              />
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
