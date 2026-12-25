import {
  MATRIX_OPTION_LABELS,
  formatPartialFigurePair,
  parseFigurePairAnswer,
  type FigurePairCode,
  type MatrixChoiceLabel,
  type MatrixSpec,
} from "@/lib/figure-sequences/types";
import { FigureSvg } from "./FigureSvg";

interface SequenceStripProps {
  /** 4 given matrices */
  sequence: readonly MatrixSpec[];
  /** Target matrices [Image 1 (Step 5), Image 2 (Step 6)] */
  targets: readonly [MatrixSpec, MatrixSpec];
  image1Options: readonly [MatrixSpec, MatrixSpec, MatrixSpec];
  image2Options: readonly [MatrixSpec, MatrixSpec, MatrixSpec];
  /** Partial or complete selection string e.g. "2-", "-1", "2-1" */
  selectedAnswer: string | null;
  correctAnswer: FigurePairCode;
  onSelectAnswer?: (nextAnswer: string) => void;
  isConfirmed?: boolean;
}

export function SequenceStrip({
  sequence,
  targets,
  image1Options,
  image2Options,
  selectedAnswer,
  correctAnswer,
  onSelectAnswer,
  isConfirmed = false,
}: SequenceStripProps) {
  const parsedSelected = parseFigurePairAnswer(selectedAnswer);
  const parsedCorrect = parseFigurePairAnswer(correctAnswer);

  const img1IsCorrect =
    isConfirmed && parsedSelected.image1 === parsedCorrect.image1;
  const img2IsCorrect =
    isConfirmed && parsedSelected.image2 === parsedCorrect.image2;

  const handlePickSlot = (
    slot: 1 | 2,
    choice: MatrixChoiceLabel
  ) => {
    if (isConfirmed || !onSelectAnswer) return;
    const next1 = slot === 1 ? choice : parsedSelected.image1;
    const next2 = slot === 2 ? choice : parsedSelected.image2;
    const encoded = formatPartialFigurePair(next1, next2);
    if (encoded) onSelectAnswer(encoded);
  };

  function renderTargetColumn(
    slot: 1 | 2,
    stepNumber: number,
    options: readonly [MatrixSpec, MatrixSpec, MatrixSpec],
    chosen: MatrixChoiceLabel | null,
    correctChoice: MatrixChoiceLabel | null,
    targetMatrix: MatrixSpec,
    slotCorrect: boolean
  ) {
    const label = slot === 1 ? "Image 1" : "Image 2";
    const previewMatrix = isConfirmed
      ? targetMatrix
      : chosen
      ? options[Number(chosen) - 1]
      : null;

    let topFrameClass =
      "border-2 border-danger/80 bg-danger-soft/45";
    let topBadgeClass = "text-danger";

    if (isConfirmed) {
      topFrameClass = slotCorrect
        ? "border-2 border-success bg-success-soft/45"
        : "border-2 border-accent bg-accent-soft/45";
      topBadgeClass = slotCorrect ? "text-success" : "text-accent";
    } else if (chosen) {
      topFrameClass = "border-2 border-accent bg-accent-soft/35";
      topBadgeClass = "text-accent";
    }

    return (
      <div className="flex flex-col gap-2.5">
        {/* Top Target Matrix Slot (? / Selected / Revealed) */}
        <div
          aria-label={`${label} target (Position ${stepNumber})`}
          className={`relative aspect-square rounded-lg p-1.5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition-colors ${topFrameClass}`}
        >
          {previewMatrix ? (
            <>
              <FigureSvg figure={previewMatrix} className="h-full w-full" />
              <span
                className={`absolute right-1.5 top-1 rounded bg-surface/95 px-1.5 py-0.5 font-mono text-[10px] font-semibold shadow-sm ${topBadgeClass}`}
              >
                {isConfirmed
                  ? `M${correctChoice}`
                  : `M${chosen}`}
              </span>
            </>
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center">
              <span className="font-mono text-2xl font-bold text-danger sm:text-3xl">
                ?
              </span>
              <span className="mt-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-danger/80">
                {label}
              </span>
            </div>
          )}
        </div>

        {/* Connector Divider */}
        <div className="flex items-center justify-center gap-1.5 pt-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
          <span>{label} Options</span>
        </div>

        {/* 3 Vertically Stacked Candidate Matrices */}
        <div
          role="radiogroup"
          aria-label={`${label} candidate matrices`}
          className="flex flex-col gap-2"
        >
          {MATRIX_OPTION_LABELS.map((choice, optIdx) => {
            const optionSpec = options[optIdx];
            const isSelected = chosen === choice;
            const isCorrectOption = correctChoice === choice;

            let btnClass =
              "border-border-strong bg-surface hover:border-accent hover:bg-accent-soft/20";
            let badgeClass = "bg-surface-muted text-muted";

            if (!isConfirmed) {
              if (isSelected) {
                btnClass =
                  "border-accent bg-accent-soft/45 ring-2 ring-accent";
                badgeClass = "bg-accent text-white";
              }
            } else {
              if (isCorrectOption) {
                btnClass =
                  "border-success bg-success-soft/45 ring-2 ring-success";
                badgeClass = "bg-success text-white";
              } else if (isSelected && !slotCorrect) {
                btnClass =
                  "border-danger bg-danger-soft/45 ring-2 ring-danger";
                badgeClass = "bg-danger text-white";
              } else {
                btnClass = "border-border bg-surface-muted/40 opacity-55";
              }
            }

            return (
              <button
                key={choice}
                type="button"
                role="radio"
                aria-label={`${label} Matrix ${choice}`}
                aria-checked={isSelected}
                disabled={isConfirmed}
                onClick={() => handlePickSlot(slot, choice)}
                className={`group flex flex-col items-center rounded-lg border p-1.5 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 ${
                  isConfirmed ? "cursor-default" : "cursor-pointer"
                } ${btnClass}`}
              >
                <div className="aspect-square w-full overflow-hidden rounded">
                  <FigureSvg figure={optionSpec} className="h-full w-full" />
                </div>
                <span
                  className={`mt-1.5 inline-flex w-full items-center justify-center rounded py-0.5 font-mono text-[11px] font-semibold transition-colors ${badgeClass}`}
                >
                  Matrix {choice}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div
      aria-label="Figure sequence matrices and options"
      className="grid grid-cols-1 gap-4 md:grid-cols-6 md:items-start md:gap-3"
    >
      {/* Left 4 columns: Given Matrices 1..4 */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:col-span-4 md:gap-3">
        {sequence.map((fig, idx) => (
          <div key={idx} className="flex flex-col items-center gap-1">
            <div className="relative aspect-square w-full rounded-lg border border-border-strong bg-surface p-1.5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
              <FigureSvg figure={fig} className="h-full w-full" />
            </div>
            <span className="font-mono text-[11px] font-medium text-muted">
              {idx + 1}
            </span>
          </div>
        ))}
      </div>

      {/* Right 2 columns: Image 1 (?) & Image 2 (?) with 3 vertical options directly underneath */}
      <div className="grid grid-cols-2 gap-3 md:col-span-2">
        {renderTargetColumn(
          1,
          5,
          image1Options,
          parsedSelected.image1,
          parsedCorrect.image1,
          targets[0],
          img1IsCorrect
        )}
        {renderTargetColumn(
          2,
          6,
          image2Options,
          parsedSelected.image2,
          parsedCorrect.image2,
          targets[1],
          img2IsCorrect
        )}
      </div>
    </div>
  );
}
