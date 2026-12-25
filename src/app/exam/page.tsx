import type { Metadata } from "next";
import Link from "next/link";
import { MockExamWorkspace } from "@/components/exam/MockExamWorkspace";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildPageMetadata } from "@/lib/seo/site";
import {
  buildBreadcrumbSchema,
  buildLearningResourceSchema,
} from "@/lib/seo/structured-data";

export const metadata: Metadata = buildPageMetadata({
  title: "Mock Examinations",
  description:
    "Take a 90-minute dMAT Core Module mock exam, 90-minute Subject Module mock exam, or complete sequential dMAT exam simulation with the 30-minute break.",
  path: "/exam",
  keywords: [
    "dMAT mock exam",
    "dMAT Core Module",
    "dMAT Subject Module mock",
    "90 minute dMAT test",
    "Digital Master Test simulator",
  ],
});

export default function ExamPage() {
  return (
    <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <JsonLd
        data={[
          buildBreadcrumbSchema([
            { name: "Overview", path: "/" },
            { name: "dMAT Mock Examinations", path: "/exam" },
          ]),
          buildLearningResourceSchema({
            name: "dMAT Mock Examinations",
            description:
              "90-minute Core Module, 90-minute Subject Module, and Full dMAT exam simulation with a 30-minute break.",
            path: "/exam",
            learningResourceType: "Mock Examination",
          }),
        ]}
      />

      <MockExamWorkspace />

      <section
        aria-labelledby="exam-overview-heading"
        className="mx-auto mt-14 max-w-4xl border-t border-border pt-10 text-sm text-muted"
      >
        <h2
          id="exam-overview-heading"
          className="text-base font-semibold text-foreground"
        >
          About dMAT Mock Examinations
        </h2>
        <p className="mt-2 leading-relaxed">
          The Digital Master Test consists of a 90-minute Core Module (Figure
          Sequences, Mathematical Equations, and Latin Squares) followed by a
          30-minute break and a 90-minute Subject Module (Basic Tasks across 5
          STEM fields plus major-specific Advanced Tasks). In this simulator,
          you can take either 90-minute module independently or run the complete
          sequential examination with persistent wall-clock timers.
        </p>
        <p className="mt-3 text-xs">
          Want to focus on one section first?{" "}
          <Link
            href="/practice/figure-sequences"
            className="font-medium text-accent hover:underline"
          >
            Figure Sequences
          </Link>{" "}
          ·{" "}
          <Link
            href="/practice/mathematical-equations"
            className="font-medium text-accent hover:underline"
          >
            Mathematical Equations
          </Link>{" "}
          ·{" "}
          <Link
            href="/practice/latin-squares"
            className="font-medium text-accent hover:underline"
          >
            Latin Squares
          </Link>{" "}
          ·{" "}
          <Link
            href="/practice/subject-module"
            className="font-medium text-accent hover:underline"
          >
            Subject Module
          </Link>{" "}
          ·{" "}
          <Link
            href="/dmat-guide"
            className="font-medium text-accent hover:underline"
          >
            dMAT Preparation Guide
          </Link>{" "}
          ·{" "}
          <Link
            href="/feedback?topic=bug"
            className="font-medium text-muted hover:text-foreground hover:underline"
          >
            Report an issue or leave feedback
          </Link>
        </p>
      </section>
    </div>
  );
}
