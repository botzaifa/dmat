"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function Header() {
  const pathname = usePathname();
  const [openForPath, setOpenForPath] = useState<string | null>(null);
  const mobileMenuOpen = openForPath === pathname;

  const isOverviewActive = pathname === "/";
  const isFigureSequencesActive = pathname.startsWith("/practice/figure-sequences");
  const isMathEquationsActive = pathname.startsWith("/practice/mathematical-equations");
  const isLatinSquaresActive = pathname.startsWith("/practice/latin-squares");
  const isSubjectModuleActive = pathname.startsWith("/practice/subject-module");
  const isExamActive = pathname.startsWith("/exam");

  useEffect(() => {
    if (!mobileMenuOpen) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpenForPath(null);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  const toggleMenu = () => {
    setOpenForPath((prev) => (prev === pathname ? null : pathname));
  };

  const closeMenu = () => {
    setOpenForPath(null);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          href="/"
          onClick={closeMenu}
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

        {/* Desktop navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-1.5 lg:gap-2"
        >
          <Link
            href="/"
            className={`inline-flex whitespace-nowrap rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors ${
              isOverviewActive
                ? "text-foreground bg-surface-muted"
                : "text-muted hover:text-foreground hover:bg-surface-muted/60"
            }`}
          >
            Overview
          </Link>
          <Link
            href="/practice/figure-sequences"
            className={`inline-flex items-center whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
              isFigureSequencesActive
                ? "bg-accent text-white"
                : "border border-border-strong bg-surface text-foreground hover:border-accent hover:text-accent"
            }`}
          >
            <span>Figure Sequences</span>
          </Link>
          <Link
            href="/practice/mathematical-equations"
            className={`inline-flex items-center whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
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
            className={`inline-flex items-center whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
              isLatinSquaresActive
                ? "bg-accent text-white"
                : "border border-border-strong bg-surface text-foreground hover:border-accent hover:text-accent"
            }`}
          >
            <span>Latin Squares</span>
          </Link>
          <Link
            href="/practice/subject-module"
            className={`inline-flex items-center whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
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
            className={`inline-flex items-center whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
              isExamActive
                ? "bg-foreground text-surface"
                : "bg-accent-soft text-accent border border-accent-border hover:bg-accent hover:text-white"
            }`}
          >
            <span>Mock Exam</span>
          </Link>
        </nav>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={toggleMenu}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-nav-menu"
          aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
          className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border-strong bg-surface text-foreground transition-colors hover:border-accent hover:text-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 md:hidden cursor-pointer"
        >
          {mobileMenuOpen ? (
            <svg
              aria-hidden="true"
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          ) : (
            <svg
              aria-hidden="true"
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 7h16" />
              <path d="M4 12h16" />
              <path d="M4 17h16" />
            </svg>
          )}
        </button>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <nav
          id="mobile-nav-menu"
          aria-label="Mobile navigation"
          className="border-t border-border bg-surface px-4 pb-4 pt-3 shadow-[0_6px_16px_rgba(20,24,31,0.06)] md:hidden animate-fade-in"
        >
          <div className="mx-auto flex max-w-6xl flex-col gap-1.5">
            <Link
              href="/"
              onClick={closeMenu}
              className={`rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                isOverviewActive
                  ? "bg-surface-muted text-foreground font-semibold"
                  : "text-muted hover:bg-surface-muted/60 hover:text-foreground"
              }`}
            >
              Overview
            </Link>
            <Link
              href="/practice/figure-sequences"
              onClick={closeMenu}
              className={`rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                isFigureSequencesActive
                  ? "bg-accent text-white"
                  : "border border-border bg-background text-foreground hover:border-accent hover:text-accent"
              }`}
            >
              Figure Sequences
            </Link>
            <Link
              href="/practice/mathematical-equations"
              onClick={closeMenu}
              className={`rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                isMathEquationsActive
                  ? "bg-accent text-white"
                  : "border border-border bg-background text-foreground hover:border-accent hover:text-accent"
              }`}
            >
              Mathematical Equations
            </Link>
            <Link
              href="/practice/latin-squares"
              onClick={closeMenu}
              className={`rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                isLatinSquaresActive
                  ? "bg-accent text-white"
                  : "border border-border bg-background text-foreground hover:border-accent hover:text-accent"
              }`}
            >
              Latin Squares
            </Link>
            <Link
              href="/practice/subject-module"
              onClick={closeMenu}
              className={`rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                isSubjectModuleActive
                  ? "bg-accent text-white"
                  : "border border-border bg-background text-foreground hover:border-accent hover:text-accent"
              }`}
            >
              Subject Module
            </Link>
            <Link
              href="/exam"
              onClick={closeMenu}
              className={`mt-1 rounded-md px-3 py-2.5 text-center text-sm font-medium transition-colors ${
                isExamActive
                  ? "bg-foreground text-surface"
                  : "border border-accent-border bg-accent-soft text-accent hover:bg-accent hover:text-white"
              }`}
            >
              Mock Exam
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
