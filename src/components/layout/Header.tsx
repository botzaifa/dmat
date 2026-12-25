"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function Header() {
  const pathname = usePathname();
  const isLatinSquaresActive = pathname.startsWith("/practice/latin-squares");
  const isFigureSequencesActive = pathname.startsWith("/practice/figure-sequences");
  const isMathEquationsActive = pathname.startsWith("/practice/mathematical-equations");
  const isSubjectModuleActive = pathname.startsWith("/practice/subject-module");
  const isExamActive = pathname.startsWith("/exam");

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          href="/"
          className="group flex shrink-0 items-center gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 rounded-md"
        >
          <span
            aria-hidden="true"
            className="grid h-8 w-8 grid-cols-2 gap-0.5 rounded-md border border-border-strong bg-surface-muted p-1 transition-colors group-hover:border-accent"
          >
            <span className="rounded-[2px] bg-foreground" />
            <span className="rounded-[2px] bg-border-strong" />
            <span className="rounded-[2px] bg-border-strong" />
            <span className="rounded-[2px] bg-accent" />
          </span>
          <span className="whitespace-nowrap text-sm font-semibold tracking-tight text-foreground leading-none">
            dMAT Practice
          </span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-1.5 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-2"
        >
          <Link
            href="/"
            className={`hidden md:inline-flex whitespace-nowrap rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors ${
              pathname === "/"
                ? "text-foreground bg-surface-muted"
                : "text-muted hover:text-foreground hover:bg-surface-muted/60"
            }`}
          >
            Overview
          </Link>
          <Link
            href="/practice/figure-sequences"
            className={`inline-flex items-center whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs sm:px-3 sm:text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
              isFigureSequencesActive
                ? "bg-accent text-white"
                : "border border-border-strong bg-surface text-foreground hover:border-accent hover:text-accent"
            }`}
          >
            <span>Figure Sequences</span>
          </Link>
          <Link
            href="/practice/mathematical-equations"
            className={`inline-flex items-center whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs sm:px-3 sm:text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
              isMathEquationsActive
                ? "bg-accent text-white"
                : "border border-border-strong bg-surface text-foreground hover:border-accent hover:text-accent"
            }`}
          >
            <span className="xl:hidden">Equations</span>
            <span className="hidden xl:inline">Mathematical Equations</span>
          </Link>
          <Link
            href="/practice/latin-squares"
            className={`inline-flex items-center whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs sm:px-3 sm:text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
              isLatinSquaresActive
                ? "bg-accent text-white"
                : "border border-border-strong bg-surface text-foreground hover:border-accent hover:text-accent"
            }`}
          >
            <span>Latin Squares</span>
          </Link>
          <Link
            href="/practice/subject-module"
            className={`inline-flex items-center whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs sm:px-3 sm:text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
              isSubjectModuleActive
                ? "bg-accent text-white"
                : "border border-border-strong bg-surface text-foreground hover:border-accent hover:text-accent"
            }`}
          >
            <span className="xl:hidden">Subject</span>
            <span className="hidden xl:inline">Subject Module</span>
          </Link>
          <Link
            href="/exam"
            className={`inline-flex items-center whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs sm:px-3 sm:text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
              isExamActive
                ? "bg-foreground text-surface"
                : "bg-accent-soft text-accent border border-accent-border hover:bg-accent hover:text-white"
            }`}
          >
            <span>Mock Exam</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
