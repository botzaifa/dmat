import type { Metadata } from "next";
import Link from "next/link";
import { PracticeWorkspace } from "@/components/practice/latin-squares/PracticeWorkspace";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildPageMetadata } from "@/lib/seo/site";
import {
  buildBreadcrumbSchema,
  buildLearningResourceSchema,
} from "@/lib/seo/structured-data";

export const metadata: Metadata = buildPageMetadata({
  title: "dMAT Latin Squares Practice Questions",
  description:
    "Practice 5×5 dMAT Latin Squares puzzles programmatically generated with verified unique solutions across Easy, Medium, and Hard difficulty levels, in untimed or timed mode.",
  path: "/practice/latin-squares",
  keywords: [
    "dMAT Latin Squares practice",
    "5x5 Latin Squares",
    "Digital Master Test Latin Squares",
    "dMAT practice questions",
  ],
});

export default function LatinSquaresPracticePage() {
  return (
    <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <JsonLd
        data={[
          buildBreadcrumbSchema([
            { name: "Overview", path: "/" },
            { name: "Latin Squares Practice", path: "/practice/latin-squares" },
          ]),
          buildLearningResourceSchema({
            name: "dMAT Latin Squares Practice",
            description:
              "Programmatically generated 5×5 Latin Squares puzzles with Easy, Medium, and Hard difficulty tiers.",
            path: "/practice/latin-squares",
            learningResourceType: "Practice Problems",
          }),
        ]}
      />

      <PracticeWorkspace />

      <section
        aria-labelledby="ls-guide-heading"
        className="mx-auto mt-14 max-w-4xl border-t border-border pt-10 text-sm text-muted"
      >
        <h2
          id="ls-guide-heading"
          className="text-base font-semibold text-foreground"
        >
          About dMAT Latin Squares
        </h2>
        <p className="mt-2 leading-relaxed">
          dMAT Latin Squares items present a 5×5 grid containing symbols A, B,
          C, D, and E, where every symbol appears exactly once in each row and
          once in each column. Every puzzle generated here is checked
          mathematically to ensure a single unambiguous symbol belongs in the
          target cell marked with a question mark. Practise in untimed mode for
          instant verification, switch to timed drills for pacing, or test your
          speed in the{" "}
          <Link href="/exam" className="font-medium text-accent hover:underline">
            90-minute Core Module Mock Examination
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
