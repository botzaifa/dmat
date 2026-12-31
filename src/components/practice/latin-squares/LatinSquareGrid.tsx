import {
  COLUMN_LABELS,
  ROW_LABELS,
  extractSolutionStepCoordinates,
  formatCellCoordinate,
  type LatinSquarePuzzle,
  type LatinSymbol,
} from "@/lib/latin-squares/types";

interface LatinSquareGridProps {
  puzzle: LatinSquarePuzzle;
  /** Whether the user has confirmed an answer for this question */
  isConfirmed?: boolean;
  /** Whether the confirmed answer was correct */
  isCorrect?: boolean;
  /** Optional compact sizing for question review */
  size?: "default" | "compact";
  /** Fill only cells mentioned in puzzle.analysis.steps */
  showSolutionSteps?: boolean;
  /** Optional full-grid solution reveal in review mode */
  showFullSolution?: boolean;
  /** Show official α–ε and 1–5 coordinate labels (default true) */
  showCoordinates?: boolean;
}

export function LatinSquareGrid({
  puzzle,
  isConfirmed = false,
  isCorrect = false,
  size = "default",
  showSolutionSteps = false,
  showFullSolution = false,
  showCoordinates = true,
}: LatinSquareGridProps) {
  const stepCoords =
    showSolutionSteps && !showFullSolution
      ? extractSolutionStepCoordinates(puzzle.analysis.steps ?? [])
      : null;
  const cellDimensions =
    size === "compact"
      ? "h-10 w-10 text-sm sm:h-11 sm:w-11 sm:text-base"
      : "h-13 w-13 text-lg sm:h-15 sm:w-15 sm:text-xl";

  const colHeaderWidth =
    size === "compact" ? "w-10 sm:w-11" : "w-13 sm:w-15";
  const rowHeaderHeight =
    size === "compact" ? "h-10 sm:h-11" : "h-13 sm:h-15";

  return (
    <div className="mx-auto flex w-fit flex-col items-center">
      {showCoordinates && (
        <div className="mb-1 flex items-center pl-6">
          {COLUMN_LABELS.map((label) => (
            <span
              key={label}
              className={`text-center font-mono text-xs font-medium text-muted ${colHeaderWidth}`}
            >
              {label}
            </span>
          ))}
        </div>
      )}

      <div className="flex items-stretch">
        {showCoordinates && (
          <div className="mr-1.5 flex flex-col justify-center">
            {ROW_LABELS.map((label) => (
              <span
                key={label}
                className={`flex w-4.5 items-center justify-end pr-0.5 font-mono text-xs font-medium text-muted ${rowHeaderHeight}`}
              >
                {label}
              </span>
            ))}
          </div>
        )}

        <div
          role="grid"
          aria-label="5 by 5 Latin Square puzzle"
          className="grid w-fit grid-cols-5 overflow-hidden rounded-xl border-2 border-border-strong bg-border shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
        >
          {puzzle.grid.map((row, r) =>
            row.map((cell, c) => {
              const isTarget =
                r === puzzle.target.row && c === puzzle.target.col;
              const solutionSymbol: LatinSymbol = puzzle.solution[r][c];
              const coord = formatCellCoordinate(r, c);

              let cellClass = "bg-surface-muted/55 text-transparent";
              let displayValue = "";

              const isStepCell = stepCoords !== null && stepCoords.has(coord);

              if (isTarget) {
                if (isConfirmed) {
                  displayValue = puzzle.answer;
                  cellClass = isCorrect
                    ? "bg-success-soft text-success font-semibold ring-2 ring-inset ring-success"
                    : "bg-accent-soft text-accent font-semibold ring-2 ring-inset ring-accent";
                } else {
                  displayValue = "?";
                  cellClass =
                    "bg-danger-soft/75 text-danger font-semibold ring-2 ring-inset ring-danger";
                }
              } else if (cell !== null) {
                displayValue = cell;
                cellClass = "bg-surface text-foreground font-semibold";
              } else if (showFullSolution || isStepCell) {
                displayValue = solutionSymbol;
                cellClass = "bg-surface-muted/80 text-foreground/70 font-medium";
              }

              return (
                <div
                  key={`${r}-${c}`}
                  role="gridcell"
                  aria-label={
                    isTarget
                      ? `Cell ${coord} (Row ${r + 1} Column ${c + 1}): ${
                          isConfirmed
                            ? `Answer ${puzzle.answer}`
                            : "Target cell"
                        }`
                      : cell !== null
                      ? `Cell ${coord}: ${cell}`
                      : showFullSolution || isStepCell
                      ? `Cell ${coord}: ${solutionSymbol} (solution step)`
                      : `Cell ${coord}: Empty`
                  }
                  className={`flex select-none items-center justify-center border-[0.5px] border-border font-mono transition-colors duration-150 ${cellDimensions} ${cellClass}`}
                >
                  {displayValue}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
