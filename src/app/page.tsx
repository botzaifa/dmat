import type { Metadata } from "next";
import Link from "next/link";
import { HeroPreviewGrid } from "@/components/landing/HeroPreviewGrid";
import { ModuleGrid } from "@/components/landing/ModuleGrid";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildPageMetadata } from "@/lib/seo/site";
import {
  buildWebApplicationSchema,
  buildWebSiteSchema,
} from "@/lib/seo/structured-data";

export const metadata: Metadata = buildPageMetadata({
  title: "dMAT Practice",
  description:
    "Completely free Digital Master Test (dMAT) preparation with programmatically generated Figure Sequences, Mathematical Equations, and Latin Squares practice questions, custom timed drills, and a 90-minute Core Module mock exam. No sign-up and no user data stored.",
  path: "/",
  absoluteTitle: true,
});

const GUARANTEES = [
  "Completely free",
  "No sign-up",
  "Zero user data stored",
] as const;

export default function HomePage() {
  return (
    <div className="flex-1">
      <JsonLd data={[buildWebSiteSchema(), buildWebApplicationSchema()]} />

      {/* Hero */}
      <section className="border-b border-border bg-surface">
        <div className="mx-auto grid max-w-5xl gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:items-center lg:gap-12">
          <div className="lg:col-span-7">
            <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl lg:leading-[1.15]">
              Free dMAT Core practice and 90-minute mock exams.
            </h1>

            <p className="mt-3 text-base text-muted">
              Untimed practice sets and timed drills right in your browser.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/exam"
                className="inline-flex items-center gap-2 rounded-md bg-accent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
              >
                <span>Start 90-Min Mock Exam</span>
                <span aria-hidden="true">→</span>
              </Link>
              <Link
                href="/dmat-guide"
                className="inline-flex items-center rounded-md border border-border-strong bg-surface px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-surface-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
              >
                Exam Guide
              </Link>
            </div>

            <ul
              aria-label="Platform highlights"
              className="mt-6 flex flex-wrap items-center gap-2"
            >
              {GUARANTEES.map((item) => (
                <li
                  key={item}
                  className="inline-flex items-center gap-1.5 rounded-md border border-accent-border bg-accent-soft px-3 py-1 text-xs font-semibold text-accent"
                >
                  <span aria-hidden="true">✓</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-5">
            <HeroPreviewGrid />
          </div>
        </div>
      </section>

      {/* Modules */}
      <section id="modules" className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-14">
        <div className="mb-5 flex items-baseline justify-between gap-4">
          <h2 className="text-lg font-semibold tracking-tight text-foreground sm:text-xl">
            Modules
          </h2>
          <span className="text-xs text-muted">
            Tap i for details
          </span>
        </div>

        <ModuleGrid />

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-border pt-6 text-xs text-muted sm:flex-row sm:items-center">
          <span>
            Completely free with no sign-up and no server-side user tracking.
          </span>
          <div className="flex items-center gap-4">
            <Link
              href="/dmat-guide"
              className="font-medium text-accent hover:underline"
            >
              Guide &amp; FAQ
            </Link>
            <Link
              href="/feedback"
              className="font-medium text-foreground hover:text-accent transition-colors"
            >
              Feedback
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
