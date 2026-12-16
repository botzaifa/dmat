import type { Metadata } from "next";
import Link from "next/link";
import { HeroPreviewGrid } from "@/components/landing/HeroPreviewGrid";
import { ModuleGrid } from "@/components/landing/ModuleGrid";
import { JsonLd } from "@/components/seo/JsonLd";
import { UPCOMING_CAPABILITIES } from "@/lib/platform/modules";
import { buildPageMetadata } from "@/lib/seo/site";
import {
  buildWebApplicationSchema,
  buildWebSiteSchema,
} from "@/lib/seo/structured-data";

export const metadata: Metadata = buildPageMetadata({
  title: "dMAT Practice — Digital Master Test Preparation & Mock Exams",
  description:
    "Prepare for the Digital Master Test (dMAT) with programmatically generated Figure Sequences, Mathematical Equations, and Latin Squares practice questions, configurable timed drills, and a 90-minute Core Module mock exam.",
  path: "/",
  absoluteTitle: true,
});

export default function HomePage() {
  return (
    <div className="flex-1">
      <JsonLd data={[buildWebSiteSchema(), buildWebApplicationSchema()]} />
      {/* Hero Section */}
      <section className="border-b border-border bg-surface">
        <div className="mx-auto grid max-w-5xl gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:items-center lg:gap-12">
          <div className="lg:col-span-7">
            <p className="inline-flex items-center gap-2 rounded-full border border-border bg-surface-muted px-3 py-1 text-xs font-medium text-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              dMAT (Digital Master Test) Preparation
            </p>

            <h1 className="mt-5 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl lg:text-[42px] lg:leading-[1.15]">
              Focused, rigorous practice for the Digital Master Test.
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted sm:text-[17px]">
              <strong className="font-medium text-foreground">dMAT Practice</strong> is a
              dedicated preparation platform built for calm, distraction-free
              training across every dMAT reasoning section. New modules and
              realistic exam simulations are being introduced progressively.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/exam"
                className="inline-flex items-center gap-2 rounded-md bg-accent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
              >
                <span>Start 90-Min Core Mock Exam</span>
                <span aria-hidden="true">→</span>
              </Link>
              <a
                href="#modules"
                className="inline-flex items-center rounded-md border border-border-strong bg-surface px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-surface-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
              >
                Explore Practice Modules
              </a>
            </div>

            <dl className="mt-10 grid grid-cols-3 gap-4 border-t border-border pt-6 sm:max-w-lg">
              <div>
                <dt className="text-xs text-muted">Session Structure</dt>
                <dd className="mt-1 font-mono text-sm font-semibold text-foreground">
                  20 Questions
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Puzzle Integrity</dt>
                <dd className="mt-1 font-mono text-sm font-semibold text-foreground">
                  Unique Solution
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Access</dt>
                <dd className="mt-1 font-mono text-sm font-semibold text-foreground">
                  No Account Needed
                </dd>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-5">
            <HeroPreviewGrid />
          </div>
        </div>
      </section>

      {/* Practice Modules */}
      <section id="modules" className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-16">
        {/* Examination Simulator Banner — clearly distinguished from module practice */}
        <div className="mb-12 rounded-xl border border-accent-border bg-surface p-6 sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-accent-border bg-accent-soft px-2.5 py-0.5 text-xs font-semibold text-accent">
                  Examination Simulation
                </span>
                <span className="font-mono text-xs text-muted">
                  90 Minutes · 3 Sections · 60 Questions
                </span>
              </div>
              <h2 className="mt-3 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                dMAT Core Module Mock Examination
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Test yourself under realistic dMAT conditions with a shared
                90-minute countdown across Figure Sequences, Mathematical
                Equations, and Latin Squares. Navigate between sections, mark
                questions for review, and inspect detailed section-wise results
                upon submission.
              </p>
            </div>
            <div className="flex shrink-0 flex-col gap-2 sm:items-end">
              <Link
                href="/exam"
                className="inline-flex items-center justify-center gap-2 rounded-md bg-foreground px-5 py-2.5 text-sm font-medium text-surface transition-opacity hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
              >
                <span>Open Examination Simulator</span>
                <span aria-hidden="true">→</span>
              </Link>
              <span className="text-xs text-muted">
                Also supports custom Timed Practice inside each module
              </span>
            </div>
          </div>
        </div>

        <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-accent">
              Individual Modules
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
              Untimed &amp; Timed Practice Modules
            </h2>
          </div>
          <p className="max-w-md text-sm text-muted">
            Practise any Core Module untimed with immediate explanations, or
            configure a custom countdown timer for focused pacing drills.
          </p>
        </div>

        <ModuleGrid />
      </section>

      {/* Methodology & Platform Roadmap */}
      <section className="border-t border-border bg-surface">
        <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-16">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Design Principles
              </p>
              <h2 className="mt-1 text-xl font-semibold tracking-tight text-foreground">
                Built for genuine logical deduction
              </h2>
              <div className="mt-6 grid gap-6 sm:grid-cols-3">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">
                    Verified Generation
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">
                    Every puzzle is generated algorithmically and checked to
                    ensure exactly one valid symbol completes the target cell.
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-foreground">
                    Immediate Feedback
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">
                    Confirm each answer to receive instant verification and see
                    the correct symbol immediately when you miss an item.
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-foreground">
                    Fresh Every Set
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">
                    Your browser remembers previously seen puzzles and past
                    session scores locally so consecutive sets never repeat.
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-background p-6 lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Platform Roadmap
              </p>
              <h3 className="mt-1 text-base font-semibold text-foreground">
                Coming in future releases
              </h3>
              <ul className="mt-4 space-y-3.5">
                {UPCOMING_CAPABILITIES.map((cap) => (
                  <li key={cap.title} className="border-l-2 border-border-strong pl-3.5">
                    <p className="text-sm font-medium text-foreground">
                      {cap.title}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted">
                      {cap.description}
                    </p>
                  </li>
                ))}
              </ul>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                <Link
                  href="/dmat-guide"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:underline"
                >
                  <span>Read the dMAT Preparation Guide &amp; FAQ</span>
                  <span aria-hidden="true">→</span>
                </Link>
                <Link
                  href="/feedback"
                  className="text-xs font-medium text-muted hover:text-foreground transition-colors"
                >
                  Leave feedback
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
