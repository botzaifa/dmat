import type { FigureSpec } from "@/lib/figure-sequences/types";
import { FigureSvg } from "./FigureSvg";

interface SequenceStripProps {
  sequence: readonly FigureSpec[];
  missingIndex: number;
  isConfirmed?: boolean;
  isCorrect?: boolean;
}

export function SequenceStrip({
  sequence,
  missingIndex,
  isConfirmed = false,
  isCorrect = false,
}: SequenceStripProps) {
  return (
    <div
      role="list"
      aria-label="Figure sequence"
      className="grid grid-cols-5 gap-2 sm:gap-3"
    >
      {sequence.map((fig, idx) => {
        const isMissing = idx === missingIndex;

        if (isMissing && !isConfirmed) {
          return (
            <div
              key={idx}
              role="listitem"
              aria-label={`Position ${idx + 1}: Missing figure`}
              className="relative flex aspect-square items-center justify-center rounded-xl border-2 border-accent bg-accent-soft/75 shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
            >
              <span className="absolute left-1.5 top-1 font-mono text-[10px] font-semibold text-accent/80 sm:left-2 sm:top-1.5">
                {idx + 1}
              </span>
              <span className="font-mono text-2xl font-semibold text-accent sm:text-3xl">
                ?
              </span>
            </div>
          );
        }

        const frameClass = isMissing
          ? isCorrect
            ? "border-2 border-success bg-success-soft/45"
            : "border-2 border-accent bg-accent-soft/45"
          : "border border-border-strong bg-surface";

        return (
          <div
            key={idx}
            role="listitem"
            aria-label={
              isMissing
                ? `Position ${idx + 1}: Correct figure`
                : `Position ${idx + 1}`
            }
            className={`relative aspect-square rounded-xl p-1.5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition-colors duration-150 sm:p-2 ${frameClass}`}
          >
            <span
              className={`absolute left-1.5 top-1 font-mono text-[10px] font-medium sm:left-2 sm:top-1.5 ${
                isMissing
                  ? isCorrect
                    ? "text-success"
                    : "text-accent"
                  : "text-muted"
              }`}
            >
              {idx + 1}
            </span>
            <FigureSvg figure={fig} className="h-full w-full" />
          </div>
        );
      })}
    </div>
  );
}
