import type { LatinSymbol } from "@/lib/latin-squares/types";

const SAMPLE_GRID: (LatinSymbol | null)[][] = [
  ["A", null, "C", null, "E"],
  [null, "C", null, "E", null],
  ["C", "D", null, null, "B"],
  [null, null, "A", null, "C"],
  [null, "A", null, "C", null],
];

const TARGET_ROW = 2;
const TARGET_COL = 2;

export function HeroPreviewGrid() {
  return (
    <div className="rounded-xl border border-border bg-surface p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between border-b border-border pb-2.5">
        <span className="text-xs font-medium text-foreground">
          Latin Squares
        </span>
        <span className="font-mono text-[11px] text-muted">5×5 · A–E</span>
      </div>

      <div
        role="img"
        aria-label="Sample 5 by 5 Latin Square puzzle with a question mark at row 3 column 3"
        className="mx-auto grid w-fit grid-cols-5 overflow-hidden rounded-lg border border-border-strong bg-border"
      >
        {SAMPLE_GRID.map((row, r) =>
          row.map((cell, c) => {
            const isTarget = r === TARGET_ROW && c === TARGET_COL;
            return (
              <div
                key={`${r}-${c}`}
                className={`flex h-11 w-11 items-center justify-center border-[0.5px] border-border font-mono text-base font-semibold sm:h-12 sm:w-12 sm:text-lg ${
                  isTarget
                    ? "bg-danger-soft/75 text-danger ring-2 ring-inset ring-danger"
                    : cell !== null
                    ? "bg-surface text-foreground"
                    : "bg-surface-muted/60 text-transparent"
                }`}
              >
                {isTarget ? "?" : cell ?? "·"}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
