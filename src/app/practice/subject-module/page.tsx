import type { Metadata } from "next";
import Link from "next/link";
import { PracticeWorkspace } from "@/components/practice/subject-module/PracticeWorkspace";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildPageMetadata } from "@/lib/seo/site";
import {
  buildBreadcrumbSchema,
  buildLearningResourceSchema,
} from "@/lib/seo/structured-data";

export const metadata: Metadata = buildPageMetadata({
  title: "Subject Module",
  description:
    "Practice the dMAT Subject Module with passage-based Basic Tasks and Advanced Tasks across Chemistry, Physics, Computer Science, Electrical Engineering, and Mechanical Engineering.",
  path: "/practice/subject-module",
  keywords: [
    "dMAT Subject Module",
    "dMAT Subject Module practice",
    "Digital Master Test STEM questions",
    "dMAT Basic Tasks and Advanced Tasks",
  ],
});

export default function SubjectModulePracticePage() {
  return (
    <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <JsonLd
        data={[
          buildBreadcrumbSchema([
            { name: "Overview", path: "/" },
            {
              name: "Subject Module Practice",
              path: "/practice/subject-module",
            },
          ]),
          buildLearningResourceSchema({
            name: "dMAT Subject Module Practice",
            description:
              "Interdisciplinary STEM Basic Tasks and major-specific Advanced Tasks with technical diagrams, formulas, and step-by-step solutions.",
            path: "/practice/subject-module",
            learningResourceType: "Practice Problems",
          }),
        ]}
      />

      <PracticeWorkspace />

      <section
        aria-labelledby="sm-guide-heading"
        className="mx-auto mt-14 max-w-4xl border-t border-border pt-10 text-sm text-muted"
      >
        <h2
          id="sm-guide-heading"
          className="text-base font-semibold text-foreground"
        >
          About the dMAT Subject Module
        </h2>
        <p className="mt-2 leading-relaxed">
          Taken after the Core Module and a 30-minute break, the Subject Module
          allocates 90 minutes to two sections: Basic Tasks spanning all 5 STEM
          fields (Chemistry, Physics, Computer Science, Electrical Engineering,
          and Mechanical Engineering) and Advanced Tasks tailored to your target
          degree. Practise individual sets here or launch the{" "}
          <Link href="/exam" className="font-medium text-accent hover:underline">
            Subject Module Mock or Full dMAT Exam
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
