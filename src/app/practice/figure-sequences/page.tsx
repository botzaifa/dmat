import type { Metadata } from "next";
import Link from "next/link";
import { PracticeWorkspace } from "@/components/practice/figure-sequences/PracticeWorkspace";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildPageMetadata } from "@/lib/seo/site";
import {
  buildBreadcrumbSchema,
  buildLearningResourceSchema,
} from "@/lib/seo/structured-data";

export const metadata: Metadata = buildPageMetadata({
  title: "dMAT Figure Sequences Practice Questions",
  description:
    "Practice dMAT Figure Sequences with programmatically generated visual reasoning puzzles testing rotation, movement, addition/removal, shading, alternation, and combined patterns.",
  path: "/practice/figure-sequences",
  keywords: [
    "dMAT Figure Sequences practice",
    "Digital Master Test Figure Sequences",
    "dMAT abstract reasoning",
    "dMAT practice questions",
  ],
});

export default function FigureSequencesPracticePage() {
  return (
    <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <JsonLd
        data={[
          buildBreadcrumbSchema([
            { name: "Overview", path: "/" },
            {
              name: "Figure Sequences Practice",
              path: "/practice/figure-sequences",
            },
          ]),
          buildLearningResourceSchema({
            name: "dMAT Figure Sequences Practice",
            description:
              "Programmatically generated visual pattern recognition questions testing rotation, movement, shading, and combined rules.",
            path: "/practice/figure-sequences",
            learningResourceType: "Practice Problems",
          }),
        ]}
      />

      <PracticeWorkspace />

      <section
        aria-labelledby="fs-guide-heading"
        className="mx-auto mt-14 max-w-4xl border-t border-border pt-10 text-sm text-muted"
      >
        <h2
          id="fs-guide-heading"
          className="text-base font-semibold text-foreground"
        >
          About dMAT Figure Sequences
        </h2>
        <p className="mt-2 leading-relaxed">
          Figure Sequences evaluate non-verbal pattern recognition across a
          sequence of geometric figures with one missing frame. Questions cover
          clockwise and counterclockwise rotations, object movement across
          tracks, element addition and removal, size and shape progressions,
          shading alternations, and combined multi-attribute transformations.
          Combine Figure Sequences with{" "}
          <Link
            href="/practice/mathematical-equations"
            className="font-medium text-accent hover:underline"
          >
            Mathematical Equations
          </Link>{" "}
          and{" "}
          <Link
            href="/practice/latin-squares"
            className="font-medium text-accent hover:underline"
          >
            Latin Squares
          </Link>{" "}
          inside the{" "}
          <Link href="/exam" className="font-medium text-accent hover:underline">
            Core Module Mock Exam
          </Link>
          .{" "}
          <Link
            href="/feedback?topic=bug"
            className="font-medium text-muted hover:text-foreground hover:underline"
          >
            Report a question issue or leave feedback
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
