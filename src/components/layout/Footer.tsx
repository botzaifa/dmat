import Link from "next/link";

const DEVELOPER_LINKS = [
  {
    label: "botzaifa.com",
    href: "https://botzaifa.com",
    external: true,
  },
  {
    label: "GitHub",
    href: "https://github.com/botzaifa",
    external: true,
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/botzaifa/",
    external: true,
  },
  {
    label: "X",
    href: "https://x.com/botzaifa",
    external: true,
  },
  {
    label: "Email",
    href: "mailto:workwithhuzi@gmail.com",
    external: false,
  },
] as const;

export function Footer() {
  const currentYear = 2026;

  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-12">
          {/* Platform Identity */}
          <div className="sm:col-span-2 lg:col-span-5">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              <span
                aria-hidden="true"
                className="grid h-7 w-7 grid-cols-2 gap-0.5 rounded-md border border-border-strong bg-surface-muted p-1"
              >
                <span className="rounded-[2px] bg-foreground" />
                <span className="rounded-[2px] bg-border-strong" />
                <span className="rounded-[2px] bg-border-strong" />
                <span className="rounded-[2px] bg-accent" />
              </span>
              <span className="text-sm font-semibold tracking-tight text-foreground">
                dMAT Practice
              </span>
            </Link>

            <p className="mt-3 max-w-sm text-xs leading-relaxed text-muted">
              Focused preparation for the Digital Master Test (dMAT), featuring
              programmatically generated practice questions, configurable timed
              drills, and a 90-minute Core Module mock examination.
            </p>
            <p className="mt-2.5 text-[11px] font-medium text-muted/85">
              Browser-local progress · No login or account required
            </p>
          </div>

          {/* Practice Modules */}
          <div className="lg:col-span-3">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted">
              Practice &amp; Exam
            </p>
            <ul className="mt-3 space-y-2 text-xs text-muted">
              <li>
                <Link
                  href="/practice/latin-squares"
                  className="hover:text-foreground transition-colors"
                >
                  Latin Squares
                </Link>
              </li>
              <li>
                <Link
                  href="/practice/figure-sequences"
                  className="hover:text-foreground transition-colors"
                >
                  Figure Sequences
                </Link>
              </li>
              <li>
                <Link
                  href="/practice/mathematical-equations"
                  className="hover:text-foreground transition-colors"
                >
                  Mathematical Equations
                </Link>
              </li>
              <li>
                <Link
                  href="/exam"
                  className="font-medium text-accent hover:underline"
                >
                  90-Min Core Mock Exam
                </Link>
              </li>
            </ul>
          </div>

          {/* Resources */}
          <div className="lg:col-span-2">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted">
              Resources
            </p>
            <ul className="mt-3 space-y-2 text-xs text-muted">
              <li>
                <Link href="/" className="hover:text-foreground transition-colors">
                  Overview
                </Link>
              </li>
              <li>
                <Link
                  href="/dmat-guide"
                  className="hover:text-foreground transition-colors"
                >
                  dMAT Guide &amp; FAQ
                </Link>
              </li>
              <li>
                <Link
                  href="/feedback"
                  className="hover:text-foreground transition-colors"
                >
                  Feedback
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy"
                  className="hover:text-foreground transition-colors"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/terms"
                  className="hover:text-foreground transition-colors"
                >
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <a
                  href="/sitemap.xml"
                  className="hover:text-foreground transition-colors"
                >
                  Sitemap
                </a>
              </li>
            </ul>
          </div>

          {/* Developer Attribution & Links */}
          <div className="lg:col-span-2">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted">
              Developer
            </p>
            <p className="mt-3 text-xs font-medium text-foreground">
              Huzaifa Khan{" "}
              <span className="font-normal text-muted">(botzaifa)</span>
            </p>
            <p className="mt-1.5 text-[11px] text-muted">
              <Link
                href="/feedback?topic=feedback"
                className="hover:text-accent transition-colors underline underline-offset-4 decoration-border-strong hover:decoration-accent"
              >
                Found a bug? Send feedback
              </Link>
            </p>
            <ul className="mt-2.5 space-y-1.5 text-xs text-muted">
              {DEVELOPER_LINKS.map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    target={item.external ? "_blank" : undefined}
                    rel={item.external ? "noopener noreferrer" : undefined}
                    className="inline-flex items-center gap-1 hover:text-accent transition-colors"
                  >
                    <span>{item.label}</span>
                    <span aria-hidden="true" className="text-[10px]">
                      ↗
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Attribution & Disclaimer Bar */}
        <div className="mt-8 flex flex-col gap-2.5 border-t border-border pt-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] leading-relaxed text-muted/90">
            <span>
              © {currentYear} dMAT Practice · Independent study tool, not
              affiliated with the official dMAT examination body.
            </span>
            <span aria-hidden="true">·</span>
            <Link href="/privacy" className="hover:text-foreground transition-colors">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-foreground transition-colors">
              Terms
            </Link>
          </div>
          <p className="text-xs text-muted shrink-0">
            Developed by{" "}
            <a
              href="https://botzaifa.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-foreground hover:text-accent transition-colors underline underline-offset-4 decoration-border-strong hover:decoration-accent"
            >
              botzaifa.com
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
