import type { Metadata } from "next";
import Link from "next/link";
import { PracticeWorkspace } from "@/components/practice/math-equations/PracticeWorkspace";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildPageMetadata } from "@/lib/seo/site";
import {
  buildBreadcrumbSchema,
  buildLearningResourceSchema,
} from "@/lib/seo/structured-data";

export const metadata: Metadata = buildPageMetadata({
  title: "dMAT Mathematical Equations Practice Questions",
  description:
    "Practice dMAT Mathematical Equations with programmatically generated systems of equations, substitution, elimination, and step-by-step verified solutions across Easy, Medium, and Hard levels.",
  path: "/practice/mathematical-equations",
  keywords: [
    "dMAT Mathematical Equations practice",
    "Digital Master Test Mathematical Equations",
    "dMAT quantitative reasoning",
    "dMAT practice questions",
  ],
});

export default function MathematicalEquationsPracticePage() {
  return (
    <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <JsonLd
        data={[
          buildBreadcrumbSchema([
            { name: "Overview", path: "/" },
            {
              name: "Mathematical Equations Practice",
              path: "/practice/mathematical-equations",
            },
          ]),
          buildLearningResourceSchema({
            name: "dMAT Mathematical Equations Practice",
            description:
              "Programmatically generated algebraic equations and multi-step variable systems with step-by-step solutions.",
            path: "/practice/mathematical-equations",
            learningResourceType: "Practice Problems",
          }),
        ]}
      />

      <PracticeWorkspace />

      <section
        aria-labelledby="me-guide-heading"
        className="mx-auto mt-14 max-w-4xl border-t border-border pt-10 text-sm text-muted"
      >
        <h2
          id="me-guide-heading"
          className="text-base font-semibold text-foreground"
        >
          About dMAT Mathematical Equations
        </h2>
        <p className="mt-2 leading-relaxed">
          Mathematical Equations test quantitative deduction using systems of
          equations with shared unknown variables. Every generated problem is
          independently verified to guarantee one unique solution and includes
          step-by-step derivations covering substitution, elimination, cyclic
          sums, structural linear combinations, and coupled operations. Practise
          with custom timers or take the full{" "}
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
