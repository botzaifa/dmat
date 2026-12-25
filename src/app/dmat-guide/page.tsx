import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildPageMetadata } from "@/lib/seo/site";
import {
  buildBreadcrumbSchema,
  buildFaqSchema,
} from "@/lib/seo/structured-data";

export const metadata: Metadata = buildPageMetadata({
  title: "dMAT Preparation Guide & FAQ",
  description:
    "Overview of the Digital Master Test (dMAT) Core Module, General Academic Module, practice question formats for Figure Sequences, Mathematical Equations, and Latin Squares, and study tips.",
  path: "/dmat-guide",
  keywords: [
    "dMAT preparation",
    "dMAT General Academic Module",
    "dMAT Core Module",
    "dMAT practice questions",
    "Digital Master Test guide",
  ],
});

const FAQ_ITEMS = [
  {
    question: "What sections are in the dMAT Core Module?",
    answer:
      "The dMAT Core Module evaluates general analytical and quantitative reasoning across three sections: Figure Sequences, Mathematical Equations, and Latin Squares. The official Core Module has an overall duration of 90 minutes shared across its sections.",
  },
  {
    question: "What is the dMAT General Academic Module?",
    answer:
      "Alongside the Core Module, the Digital Master Test includes a 90-minute Subject Module—for the Indian APS route, this is the General Academic Module. On dMAT Practice, the General Academic Module is listed on the roadmap for an upcoming release so students can eventually practise both 90-minute modules together.",
  },
  {
    question: "Are the practice questions static or dynamically generated?",
    answer:
      "All questions on dMAT Practice are generated programmatically in your browser and mathematically verified rather than pulled from a small fixed list. Your browser remembers previously seen questions locally so consecutive 20-question sets and mock exams remain fresh.",
  },
  {
    question:
      "What is the difference between Untimed Practice, Timed Practice, and the Mock Examination?",
    answer:
      "Untimed Practice gives immediate feedback and step-by-step explanations after every question. Timed Practice lets you configure your own countdown duration for a 20-question module drill and withholds solutions until submission. The Core Module Mock Examination simulates a single 90-minute countdown shared across Figure Sequences, Mathematical Equations, and Latin Squares.",
  },
  {
    question: "Do I need an account to use dMAT Practice?",
    answer:
      "No. dMAT Practice runs completely in your browser without accounts or sign-in. Active sessions, seen question signatures, and past scores are stored locally in browser storage.",
  },
] as const;

export default function DmatGuidePage() {
  return (
    <div className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
      <JsonLd
        data={[
          buildBreadcrumbSchema([
            { name: "Overview", path: "/" },
            { name: "dMAT Preparation Guide & FAQ", path: "/dmat-guide" },
          ]),
          buildFaqSchema(FAQ_ITEMS),
        ]}
      />

      <nav aria-label="Breadcrumb" className="text-xs text-muted">
        <Link href="/" className="hover:text-foreground transition-colors">
          Overview
        </Link>
        <span className="mx-2">/</span>
        <span className="font-medium text-foreground">
          dMAT Preparation Guide
        </span>
      </nav>

      <header className="mt-4 border-b border-border pb-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">
          Study Reference
        </p>
        <h1 className="mt-1.5 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          dMAT Preparation Guide &amp; FAQ
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted">
          A practical overview of the Digital Master Test (dMAT) structure,
          available Core Module practice formats, and how to combine untimed
          drills, timed sets, and mock examinations.
        </p>
      </header>

      {/* Core & Subject Module Structure */}
      <section className="mt-10 space-y-6">
        <h2 className="text-xl font-semibold tracking-tight text-foreground">
          dMAT Examination Structure
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-border-strong bg-surface p-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-foreground">
                Core Module
              </h3>
              <span className="rounded-full border border-success-border bg-success-soft px-2.5 py-0.5 text-xs font-medium text-success">
                90 Minutes · Live
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Assesses cross-disciplinary reasoning across three sections sharing
              one 90-minute timeframe:
            </p>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link
                  href="/practice/figure-sequences"
                  className="font-medium text-accent hover:underline"
                >
                  Figure Sequences
                </Link>{" "}
                <span className="text-muted">
                  — 4 given + 2 missing 4×4 coloured matrices with movement,
                  acceleration, rotation, and colour rules.
                </span>
              </li>
              <li>
                <Link
                  href="/practice/mathematical-equations"
                  className="font-medium text-accent hover:underline"
                >
                  Mathematical Equations
                </Link>{" "}
                <span className="text-muted">
                  — Integer systems (A–D from 1 to 20) solved by substitution
                  and elimination.
                </span>
              </li>
              <li>
                <Link
                  href="/practice/latin-squares"
                  className="font-medium text-accent hover:underline"
                >
                  Latin Squares
                </Link>{" "}
                <span className="text-muted">
                  — 5×5 symbolic deduction (A–E) with α–ε / 1–5 step paths.
                </span>
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-border bg-surface/70 p-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-foreground">
                General Academic Module (Subject Module)
              </h3>
              <span className="rounded-full border border-border bg-surface-muted px-2.5 py-0.5 text-xs font-medium text-muted">
                90 Minutes · Planned
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              The Subject Module (for the Indian APS route, the General Academic
              Module) carries an official 90-minute duration after a 30-minute
              break following the Core Module. Support for the General Academic
              Module and full combined Core + Subject mock examinations is
              planned for a future update. Note: during the official test, notes
              are not permitted and guessing unanswered items is recommended.
            </p>
            <p className="mt-4 text-xs text-muted">
              Until then, you can build speed and accuracy across all three Core
              Module sections in the{" "}
              <Link
                href="/exam"
                className="font-medium text-accent hover:underline"
              >
                Core Module Mock Examination
              </Link>
              .
            </p>
          </div>
        </div>
      </section>

      {/* Recommended Preparation Workflow */}
      <section className="mt-12 rounded-xl border border-border bg-surface p-6 sm:p-8">
        <h2 className="text-lg font-semibold tracking-tight text-foreground">
          Recommended Preparation Workflow
        </h2>
        <div className="mt-5 grid gap-6 sm:grid-cols-3">
          <div>
            <p className="font-mono text-xs font-semibold text-accent">
              STEP 01
            </p>
            <h3 className="mt-1 text-sm font-semibold text-foreground">
              Build Accuracy Untimed
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">
              Start with Easy and Medium untimed sets in each module to master
              deduction patterns and review step-by-step solutions immediately.
            </p>
          </div>
          <div>
            <p className="font-mono text-xs font-semibold text-accent">
              STEP 02
            </p>
            <h3 className="mt-1 text-sm font-semibold text-foreground">
              Add Custom Timed Drills
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">
              Switch to Timed Practice inside any module to practice pacing,
              marking uncertain questions, and withholding solutions until
              submission.
            </p>
          </div>
          <div>
            <p className="font-mono text-xs font-semibold text-accent">
              STEP 03
            </p>
            <h3 className="mt-1 text-sm font-semibold text-foreground">
              Take 90-Min Core Mock Exams
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">
              Simulate full Core Module endurance across all three sections on a
              single 90-minute clock and track section-wise accuracy over time.
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-border pt-6">
          <Link
            href="/exam"
            className="inline-flex items-center gap-2 rounded-md bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
          >
            <span>Open 90-Min Mock Exam</span>
            <span aria-hidden="true">→</span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center rounded-md border border-border-strong bg-surface px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-muted"
          >
            Browse All Modules
          </Link>
          <Link
            href="/feedback?topic=feedback"
            className="ml-auto text-xs font-medium text-muted hover:text-accent transition-colors"
          >
            Missing something? Send feedback →
          </Link>
        </div>
      </section>

      {/* Frequently Asked Questions */}
      <section className="mt-12 space-y-5">
        <h2 className="text-xl font-semibold tracking-tight text-foreground">
          Frequently Asked Questions
        </h2>
        <div className="divide-y divide-border rounded-xl border border-border bg-surface">
          {FAQ_ITEMS.map((item) => (
            <div key={item.question} className="p-5 sm:p-6">
              <h3 className="text-sm font-semibold text-foreground sm:text-base">
                {item.question}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {item.answer}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
