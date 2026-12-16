import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  FeedbackForm,
  FeedbackFormWithQuery,
} from "@/components/feedback/FeedbackForm";
import { JsonLd } from "@/components/seo/JsonLd";
import { FEEDBACK_RECIPIENT_EMAIL } from "@/lib/feedback/schema";
import { buildPageMetadata } from "@/lib/seo/site";
import { buildBreadcrumbSchema } from "@/lib/seo/structured-data";

export const metadata: Metadata = buildPageMetadata({
  title: "Feedback & Suggestions",
  description:
    "Share feedback, report a question issue, or suggest new features and modules for dMAT Practice.",
  path: "/feedback",
  keywords: [
    "dMAT Practice feedback",
    "report dMAT question",
    "dMAT Practice contact",
  ],
});

export default function FeedbackPage() {
  return (
    <div className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Overview", path: "/" },
          { name: "Feedback", path: "/feedback" },
        ])}
      />

      <nav aria-label="Breadcrumb" className="text-xs text-muted">
        <Link href="/" className="hover:text-foreground transition-colors">
          Overview
        </Link>
        <span className="mx-2">/</span>
        <span className="font-medium text-foreground">Feedback</span>
      </nav>

      <header className="mt-4 pb-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">
          Support &amp; Suggestions
        </p>
        <h1 className="mt-1.5 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Feedback &amp; Bug Reports
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted">
          If you notice an issue with a generated question, run into a layout
          bug, or want to suggest an improvement or upcoming module, leave a
          note here.
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-8">
          <Suspense fallback={<FeedbackForm />}>
            <FeedbackFormWithQuery />
          </Suspense>
        </div>

        <aside className="space-y-4 rounded-xl border border-border bg-surface p-6 lg:col-span-4">
          <h2 className="text-sm font-semibold text-foreground">
            Direct Contact
          </h2>
          <p className="text-xs leading-relaxed text-muted">
            dMAT Practice is built and maintained by{" "}
            <strong className="font-medium text-foreground">
              Huzaifa Khan
            </strong>{" "}
            (botzaifa). You can also reach out directly via portfolio or email.
          </p>

          <dl className="space-y-3 border-t border-border pt-4 text-xs">
            <div>
              <dt className="text-muted">Developer Website</dt>
              <dd className="mt-0.5 font-medium">
                <a
                  href="https://botzaifa.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-accent hover:underline"
                >
                  botzaifa.com ↗
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-muted">Email</dt>
              <dd className="mt-0.5 font-medium">
                <a
                  href={`mailto:${FEEDBACK_RECIPIENT_EMAIL}`}
                  className="text-foreground hover:text-accent transition-colors break-all"
                >
                  {FEEDBACK_RECIPIENT_EMAIL}
                </a>
              </dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
}
