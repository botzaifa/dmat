import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/seo/JsonLd";
import { FEEDBACK_RECIPIENT_EMAIL } from "@/lib/feedback/schema";
import { buildPageMetadata } from "@/lib/seo/site";
import { buildBreadcrumbSchema } from "@/lib/seo/structured-data";

export const metadata: Metadata = buildPageMetadata({
  title: "Terms & Conditions",
  description:
    "Terms of use, independent educational disclaimer, acceptable use guidelines, and service limitations for the dMAT Practice web and mobile applications.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <div className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Overview", path: "/" },
          { name: "Terms & Conditions", path: "/terms" },
        ])}
      />

      <nav aria-label="Breadcrumb" className="text-xs text-muted">
        <Link href="/" className="hover:text-foreground transition-colors">
          Overview
        </Link>
        <span className="mx-2">/</span>
        <span className="font-medium text-foreground">
          Terms &amp; Conditions
        </span>
      </nav>

      <header className="mt-4 border-b border-border pb-8">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Terms &amp; Conditions
        </h1>
        <p className="mt-3 text-sm text-muted">
          Last updated: December 26, 2026
        </p>
      </header>

      <article className="mt-8 space-y-8 text-sm leading-relaxed text-muted">
        <section className="space-y-2.5">
          <h2 className="text-base font-semibold text-foreground">
            1. Acceptance of Terms
          </h2>
          <p>
            By accessing or using the{" "}
            <strong className="font-medium text-foreground">
              dMAT Practice
            </strong>{" "}
            website or iOS and Android mobile applications, you agree to these
            Terms &amp; Conditions. If you do not agree with any part of these
            terms, please discontinue use of the service.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-base font-semibold text-foreground">
            2. Independent Educational Disclaimer
          </h2>
          <p>
            dMAT Practice is an independent study and practice tool developed by
            Huzaifa Khan (
            <a
              href="https://botzaifa.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent hover:underline"
            >
              botzaifa.com
            </a>
            ). It is{" "}
            <strong className="font-medium text-foreground">
              not affiliated with, sponsored by, or endorsed by
            </strong>{" "}
            the official Digital Master Test (dMAT) examination body, TestAS, or
            APS.
          </p>
          <p>
            All practice items, mock examinations, and timed drills are
            programmatically generated approximations for personal educational
            preparation. Performance or scores on dMAT Practice do not
            guarantee specific results on any official examination.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-base font-semibold text-foreground">
            3. Permitted &amp; Acceptable Use
          </h2>
          <p>
            You may use dMAT Practice free of charge for personal,
            non-commercial exam preparation. You agree not to:
          </p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              Use automated bots or scripts to scrape content, overload the
              hosting infrastructure, or submit spam through the feedback API.
            </li>
            <li>
              Repackage, resell, or redistribute generated questions or the
              platform interface as a commercial product without permission.
            </li>
            <li>
              Attempt to bypass security controls or disrupt normal operation of
              the website, mobile application, or feedback endpoints.
            </li>
          </ul>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-base font-semibold text-foreground">
            4. Local Data &amp; Availability
          </h2>
          <p>
            Practice progress and session timers rely on your device&apos;s
            local storage (browser storage on web or local app preferences on
            iOS and Android) and device clock. Clearing browser storage,
            uninstalling the mobile app, switching devices, or using private
            browsing windows may reset saved sessions and score history.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-base font-semibold text-foreground">
            5. Disclaimer of Warranties &amp; Liability
          </h2>
          <p>
            dMAT Practice is provided on an &ldquo;as is&rdquo; and &ldquo;as
            available&rdquo; basis without warranties of any kind, whether
            express or implied, including uninterrupted availability or complete
            freedom from errors. To the fullest extent permitted by law, the
            developer shall not be liable for any indirect or consequential
            damages arising from your use of the platform.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-base font-semibold text-foreground">
            6. Updates &amp; Contact
          </h2>
          <p>
            These terms may be updated as new dMAT modules or examination
            features are added. Questions or notices can be sent via{" "}
            <Link href="/feedback" className="text-accent hover:underline">
              the Feedback page
            </Link>{" "}
            or{" "}
            <a
              href={`mailto:${FEEDBACK_RECIPIENT_EMAIL}`}
              className="text-foreground underline underline-offset-4 decoration-border-strong hover:text-accent"
            >
              {FEEDBACK_RECIPIENT_EMAIL}
            </a>
            .
          </p>
        </section>
      </article>
    </div>
  );
}
