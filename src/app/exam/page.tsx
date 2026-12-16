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
  title: "90-Minute Core Module Mock Examination",
  description:
    "Take a realistic 90-minute dMAT Core Module mock examination combining Figure Sequences, Mathematical Equations, and Latin Squares under one shared countdown timer.",
  path: "/exam",
  keywords: [
    "dMAT mock exam",
    "dMAT Core Module",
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
            { name: "Core Module Mock Examination", path: "/exam" },
          ]),
          buildLearningResourceSchema({
            name: "dMAT Core Module Mock Examination",
            description:
              "90-minute examination simulation combining Figure Sequences, Mathematical Equations, and Latin Squares.",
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
          About the dMAT Core Module Mock Examination
        </h2>
        <p className="mt-2 leading-relaxed">
          The dMAT Core Module assesses analytical and quantitative reasoning
          across three sections—Figure Sequences, Mathematical Equations, and
          Latin Squares—within a single 90-minute examination window. In this
          simulator, all three sections share one continuous countdown timer,
          allowing you to move between questions, mark items for review, and
          analyze section-wise accuracy after submission.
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
