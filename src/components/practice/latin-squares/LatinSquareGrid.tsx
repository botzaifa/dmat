import type { LatinSquarePuzzle, LatinSymbol } from "@/lib/latin-squares/types";

interface LatinSquareGridProps {
  puzzle: LatinSquarePuzzle;
  /** Whether the user has confirmed an answer for this question */
  isConfirmed?: boolean;
  /** Whether the confirmed answer was correct */
  isCorrect?: boolean;
  /** Optional compact sizing for question review */
  size?: "default" | "compact";
  /** Optional full-grid solution reveal in review mode */
  showFullSolution?: boolean;
}

export function LatinSquareGrid({
  puzzle,
  isConfirmed = false,
  isCorrect = false,
  size = "default",
  showFullSolution = false,
}: LatinSquareGridProps) {
  const cellDimensions =
    size === "compact"
      ? "h-10 w-10 text-sm sm:h-11 sm:w-11 sm:text-base"
      : "h-13 w-13 text-lg sm:h-16 sm:w-16 sm:text-xl";

  return (
    <div
      role="grid"
      aria-label="5 by 5 Latin Square puzzle"
      className="mx-auto grid w-fit grid-cols-5 overflow-hidden rounded-xl border-2 border-border-strong bg-border shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
    >
      {puzzle.grid.map((row, r) =>
        row.map((cell, c) => {
          const isTarget = r === puzzle.target.row && c === puzzle.target.col;
          const solutionSymbol: LatinSymbol = puzzle.solution[r][c];

          let cellClass = "bg-surface-muted/55 text-transparent";
          let displayValue: string = "";

          if (isTarget) {
            if (isConfirmed) {
              displayValue = puzzle.answer;
              cellClass = isCorrect
                ? "bg-success-soft text-success ring-2 ring-inset ring-success"
                : "bg-accent-soft text-accent ring-2 ring-inset ring-accent";
            } else {
              displayValue = "?";
              cellClass =
                "bg-accent-soft/80 text-accent ring-2 ring-inset ring-accent";
            }
          } else if (cell !== null) {
            displayValue = cell;
            cellClass = "bg-surface text-foreground";
          } else if (showFullSolution) {
            displayValue = solutionSymbol;
            cellClass = "bg-surface-muted/40 text-muted";
          }

          return (
            <div
              key={`${r}-${c}`}
              role="gridcell"
              aria-label={
                isTarget
                  ? `Row ${r + 1} Column ${c + 1}: ${
                      isConfirmed ? `Answer ${puzzle.answer}` : "Target cell"
                    }`
                  : cell !== null
                  ? `Row ${r + 1} Column ${c + 1}: ${cell}`
                  : `Row ${r + 1} Column ${c + 1}: Empty`
              }
              className={`flex select-none items-center justify-center border-[0.5px] border-border font-mono font-semibold transition-colors duration-150 ${cellDimensions} ${cellClass}`}
            >
              {displayValue}
            </div>
          );
        })
      )}
    </div>
  );
}
