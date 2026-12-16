import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-foreground">dMAT Practice</span>
          <span aria-hidden="true">·</span>
          <span>Focused preparation for the Digital Master Test</span>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link href="/" className="hover:text-foreground transition-colors">
            Overview
          </Link>
          <Link
            href="/practice/latin-squares"
            className="hover:text-foreground transition-colors"
          >
            Latin Squares
          </Link>
          <Link
            href="/practice/figure-sequences"
            className="hover:text-foreground transition-colors"
          >
            Figure Sequences
          </Link>
          <Link
            href="/practice/mathematical-equations"
            className="hover:text-foreground transition-colors"
          >
            Mathematical Equations
          </Link>
          <Link
            href="/exam"
            className="hover:text-foreground transition-colors font-medium text-foreground/85"
          >
            Mock Exam
          </Link>
          <Link
            href="/dmat-guide"
            className="hover:text-foreground transition-colors"
          >
            dMAT Guide &amp; FAQ
          </Link>
          <span className="text-muted/80">Local browser progress · No account required</span>
        </div>
      </div>
    </footer>
  );
}
