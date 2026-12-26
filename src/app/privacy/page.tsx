import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/seo/JsonLd";
import { FEEDBACK_RECIPIENT_EMAIL } from "@/lib/feedback/schema";
import { buildPageMetadata } from "@/lib/seo/site";
import { buildBreadcrumbSchema } from "@/lib/seo/structured-data";

export const metadata: Metadata = buildPageMetadata({
  title: "Privacy Policy",
  description:
    "How dMAT Practice handles on-device storage across the web app and iOS/Android mobile apps, feedback submissions, and hosting data with zero accounts or tracking cookies.",
  path: "/privacy",
});

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Overview", path: "/" },
          { name: "Privacy Policy", path: "/privacy" },
        ])}
      />

      <nav aria-label="Breadcrumb" className="text-xs text-muted">
        <Link href="/" className="hover:text-foreground transition-colors">
          Overview
        </Link>
        <span className="mx-2">/</span>
        <span className="font-medium text-foreground">Privacy Policy</span>
      </nav>

      <header className="mt-4 border-b border-border pb-8">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Privacy Policy
        </h1>
        <p className="mt-3 text-sm text-muted">
          Last updated: December 26, 2026
        </p>
      </header>

      <article className="mt-8 space-y-8 text-sm leading-relaxed text-muted">
        <section className="space-y-2.5">
          <h2 className="text-base font-semibold text-foreground">
            1. Overview
          </h2>
          <p>
            <strong className="font-medium text-foreground">
              dMAT Practice
            </strong>{" "}
            is an independent study platform (available as a web application
            and as an iOS and Android mobile application) built by Huzaifa Khan
            (
            <a
              href="https://botzaifa.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent hover:underline"
            >
              botzaifa.com
            </a>
            ) to help students prepare for the Digital Master Test (dMAT). We
            collect as little information as possible and do not require user
            accounts, registration, or sign-in.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-base font-semibold text-foreground">
            2. On-Device Local Storage (Web &amp; Mobile Apps)
          </h2>
          <p>
            Your practice sessions, timed drills, mock examination state,
            countdown deadlines, seen question signatures, and score history are
            stored strictly locally on your device: inside browser{" "}
            <code className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
              localStorage
            </code>{" "}
            on the web, or inside local app preferences (SharedPreferences /
            UserDefaults) in the iOS and Android mobile apps.
          </p>
          <p>
            This data stays on your device, is processed offline without any
            user database or analytics SDK, and is never uploaded to us. You can
            delete it at any time using the in-app clear-history buttons,
            clearing site data in your browser settings, or uninstalling the
            mobile application.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-base font-semibold text-foreground">
            3. Feedback Form Submissions
          </h2>
          <p>
            If you choose to submit a message through the{" "}
            <Link href="/feedback" className="text-accent hover:underline">
              Feedback page
            </Link>{" "}
            (on the website or from the Feedback screen in the mobile app), we
            process the information you voluntarily provide (your name, email
            address, selected topic, and message) solely to read your feedback
            and reply to you.
          </p>
          <p>
            Feedback submissions are sent via HTTPS to our email delivery
            service (Resend) and forwarded to{" "}
            <a
              href={`mailto:${FEEDBACK_RECIPIENT_EMAIL}`}
              className="text-foreground underline underline-offset-4 decoration-border-strong hover:text-accent"
            >
              {FEEDBACK_RECIPIENT_EMAIL}
            </a>
            . We do not sell, rent, or use your email address for marketing
            mailings.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-base font-semibold text-foreground">
            4. Cookies, App Permissions &amp; Hosting Infrastructure
          </h2>
          <p>
            dMAT Practice does not set advertising, cross-site tracking, or
            user-profiling cookies, and the mobile app includes no advertising or
            behavioral tracking SDKs. Network access on mobile is used solely
            when you explicitly submit the Feedback form or open external links
            in your device browser. The web platform and feedback API are hosted
            on Vercel, which may process standard technical request logs (such
            as IP address, user agent, and requested URL) temporarily to operate,
            secure, and deliver the service reliably.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-base font-semibold text-foreground">
            5. External Links
          </h2>
          <p>
            The website and mobile app include links to external websites
            (such as{" "}
            <a
              href="https://botzaifa.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent hover:underline"
            >
              botzaifa.com
            </a>
            , GitHub, LinkedIn, and X). Once you leave dMAT Practice, the
            privacy policies of those external services apply.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-base font-semibold text-foreground">
            6. Contact &amp; Data Inquiries
          </h2>
          <p>
            If you have any questions about this Privacy Policy or would like us
            to delete an email or feedback submission you previously sent, please
            reach out via{" "}
            <Link href="/feedback" className="text-accent hover:underline">
              the Feedback page
            </Link>{" "}
            or email{" "}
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
