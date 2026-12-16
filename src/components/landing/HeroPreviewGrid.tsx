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
    <div className="rounded-xl border border-border bg-surface p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:p-6">
      <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Specimen Item
          </p>
          <p className="text-sm font-semibold text-foreground">
            Latin Squares · 5×5 Grid
          </p>
        </div>
        <span className="rounded-full border border-accent-border bg-accent-soft px-2.5 py-0.5 text-xs font-medium text-accent">
          A–E Unique
        </span>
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
                    ? "bg-accent-soft text-accent ring-2 ring-inset ring-accent"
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

      <div className="mt-4 flex items-center justify-between text-xs text-muted">
        <span>Row &amp; column deduction</span>
        <span className="font-mono text-foreground">Options: A · B · C · D · E</span>
      </div>
    </div>
  );
}
