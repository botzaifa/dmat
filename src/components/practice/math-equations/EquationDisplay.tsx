import { Fragment } from "react";

interface MathFormulaProps {
  text: string;
  className?: string;
}

/**
 * Renders formatted algebraic equations and expressions with crisp
 * accented variables (upright uppercase A–D, italic serif lowercase),
 * tabular numerals, and balanced operator spacing.
 */
export function MathFormula({ text, className = "" }: MathFormulaProps) {
  const tokens = text.split(/(?<![A-Za-z])([A-Za-z])(?![A-Za-z])/g);

  return (
    <span className={`font-sans tabular-nums tracking-tight ${className}`}>
      {tokens.map((tok, idx) => {
        if (/^[A-Z]$/.test(tok)) {
          return (
            <span
              key={idx}
              className="font-mono font-bold text-accent px-[0.5px]"
            >
              {tok}
            </span>
          );
        }
        if (/^[a-z]$/.test(tok)) {
          return (
            <span
              key={idx}
              className="font-serif italic font-semibold text-accent px-[0.5px]"
            >
              {tok}
            </span>
          );
        }
        return <Fragment key={idx}>{tok}</Fragment>;
      })}
    </span>
  );
}

interface EquationDisplayProps {
  equations: readonly string[];
  target: string;
  domainNote?: string | null;
  compact?: boolean;
}

export function EquationDisplay({
  equations,
  target,
  domainNote = null,
  compact = false,
}: EquationDisplayProps) {
  return (
    <div className="space-y-4">
      <div
        className={`rounded-xl border border-border bg-background ${
          compact ? "px-4 py-3.5" : "px-5 py-5 sm:px-7 sm:py-6"
        }`}
      >
        <div className="mx-auto flex w-fit max-w-full flex-col gap-2.5 sm:gap-3">
          {equations.map((eq, idx) => (
            <div
              key={idx}
              className={`flex items-baseline gap-3 overflow-x-auto ${
                compact ? "text-base sm:text-lg" : "text-xl sm:text-2xl"
              } font-medium text-foreground`}
            >
              <span className="select-none font-mono text-[11px] font-medium text-muted">
                ({idx + 1})
              </span>
              <MathFormula text={eq} className="whitespace-nowrap" />
            </div>
          ))}
        </div>

        {domainNote && (
          <p className="mt-4 border-t border-border/70 pt-3 text-center text-xs font-medium text-muted">
            {domainNote}
          </p>
        )}
      </div>

      <div
        className={`flex flex-wrap items-center justify-center gap-2 rounded-lg border border-accent-border bg-accent-soft/50 ${
          compact ? "px-4 py-2.5" : "px-5 py-3"
        }`}
      >
        <span className="text-xs font-semibold uppercase tracking-wider text-accent">
          What number does
        </span>
        <span
          className={`${
            compact ? "text-lg" : "text-xl sm:text-2xl"
          } font-semibold text-foreground`}
        >
          <MathFormula text={target} />
        </span>
        <span className="text-xs font-semibold uppercase tracking-wider text-accent">
          correspond to?
        </span>
      </div>
    </div>
  );
}
