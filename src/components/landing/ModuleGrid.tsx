"use client";

import { useState } from "react";
import Link from "next/link";
import { PLATFORM_MODULES } from "@/lib/platform/modules";

interface LandingItem {
  id: string;
  title: string;
  meta: string;
  description: string;
  href: string | null;
  actionLabel?: string;
}

const LANDING_ITEMS: readonly LandingItem[] = [
  ...PLATFORM_MODULES.map((mod) => ({
    id: mod.id,
    title: mod.title,
    meta:
      mod.status === "available"
        ? mod.id === "figure-sequences"
          ? "4×4 matrices · 20 questions"
          : mod.id === "mathematical-equations"
          ? "Integers 1–20 · 20 questions"
          : mod.id === "latin-squares"
          ? "5×5 grid · 20 questions"
          : "5 STEM fields · Basic & Advanced"
        : "Planned",
    description: mod.shortDescription,
    href: mod.href,
    actionLabel: mod.status === "available" ? "Practice" : undefined,
  })),
  {
    id: "core-mock-exam",
    title: "Core Mock Exam",
    meta: "60 questions · 90 min",
    description:
      "Timed simulation combining all three Core sections on one 90-minute countdown with section-wise results.",
    href: "/exam",
    actionLabel: "Start Exam",
  },
];

export function ModuleGrid() {
  const [openInfoId, setOpenInfoId] = useState<string | null>(null);

  return (
    <div className="divide-y divide-border rounded-xl border border-border-strong bg-surface">
      {LANDING_ITEMS.map((item) => {
        const isOpen = openInfoId === item.id;
        const isAvailable = item.href !== null;

        return (
          <div key={item.id} className="px-5 py-4 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <h3
                  className={`text-sm font-semibold sm:text-base ${
                    isAvailable ? "text-foreground" : "text-muted"
                  }`}
                >
                  {item.title}
                </h3>

                <button
                  type="button"
                  onClick={() => setOpenInfoId(isOpen ? null : item.id)}
                  aria-expanded={isOpen}
                  aria-label={`About ${item.title}`}
                  title={item.description}
                  className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border font-serif text-[11px] font-semibold italic transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 ${
                    isOpen
                      ? "border-accent bg-accent text-white"
                      : "border-border-strong bg-surface-muted text-muted hover:border-accent hover:text-accent"
                  }`}
                >
                  i
                </button>
              </div>

              <div className="flex items-center gap-4">
                <span className="font-mono text-xs text-muted">
                  {item.meta}
                </span>

                {item.href && item.actionLabel ? (
                  <Link
                    href={item.href}
                    className={`inline-flex items-center gap-1 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
                      item.id === "core-mock-exam"
                        ? "bg-foreground text-surface hover:opacity-90"
                        : "bg-accent text-white hover:bg-accent-hover"
                    }`}
                  >
                    <span>{item.actionLabel}</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                ) : (
                  <span className="text-xs font-medium text-muted/80">
                    Soon
                  </span>
                )}
              </div>
            </div>

            {isOpen && (
              <p className="mt-2.5 border-t border-border/70 pt-2.5 text-xs leading-relaxed text-muted sm:text-sm animate-fade-in">
                {item.description}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
