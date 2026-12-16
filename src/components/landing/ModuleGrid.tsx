import Link from "next/link";
import { PLATFORM_MODULES } from "@/lib/platform/modules";

export function ModuleGrid() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {PLATFORM_MODULES.map((mod) => {
        const isAvailable = mod.status === "available" && mod.href !== null;

        if (isAvailable && mod.href) {
          return (
            <div
              key={mod.id}
              className="group flex flex-col justify-between rounded-xl border border-border-strong bg-surface p-6 transition-all duration-150 hover:border-accent"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-medium uppercase tracking-wider text-muted">
                    {mod.category}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-success-border bg-success-soft px-2.5 py-0.5 text-xs font-medium text-success">
                    <span className="h-1.5 w-1.5 rounded-full bg-success" />
                    Available
                  </span>
                </div>

                <h3 className="mt-3 text-lg font-semibold tracking-tight text-foreground">
                  {mod.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {mod.shortDescription}
                </p>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                <span className="text-xs font-medium text-muted">
                  {mod.sessionLengthLabel}
                </span>
                <Link
                  href={mod.href}
                  className="inline-flex items-center gap-1.5 rounded-md bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                >
                  <span>Start Practice</span>
                  <span aria-hidden="true">→</span>
                </Link>
              </div>
            </div>
          );
        }

        return (
          <div
            key={mod.id}
            className="flex flex-col justify-between rounded-xl border border-border bg-surface/60 p-6"
          >
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium uppercase tracking-wider text-muted">
                  {mod.category}
                </span>
                <span className="rounded-full border border-border bg-surface-muted px-2.5 py-0.5 text-xs font-medium text-muted">
                  Upcoming
                </span>
              </div>

              <h3 className="mt-3 text-lg font-semibold tracking-tight text-foreground/85">
                {mod.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {mod.shortDescription}
              </p>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-border/70 pt-4">
              <span className="text-xs text-muted">{mod.questionFormat}</span>
              <span className="text-xs font-medium text-muted/80">
                In Roadmap
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
