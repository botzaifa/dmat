"use client";

import {
  clearExamHistory,
  formatExamDifficulty,
} from "@/lib/exam/storage";
import { formatElapsedReadable } from "@/lib/exam/timer";
import type { ExamHistorySummary } from "@/lib/exam/types";

interface ExamHistoryPanelProps {
  history: ExamHistorySummary[];
  title?: string;
  subtitle?: string;
  emptyMessage?: string;
}

export function ExamHistoryPanel({
  history,
  title = "Performance History",
  subtitle = "Stored locally in your browser across completed timed sessions and mock examinations.",
  emptyMessage = "No completed timed or mock examination attempts yet.",
}: ExamHistoryPanelProps) {
  if (history.length === 0) {
    return (
      <section className="rounded-xl border border-border bg-surface p-6">
        <h2 className="text-sm font-semibold text-foreground">{title}</h2>
        <p className="mt-1 text-xs text-muted">{emptyMessage}</p>
      </section>
    );
  }

  const latest = history[0];
  const previous = history.length > 1 ? history[1] : null;
  const bestAccuracy = Math.max(...history.map((h) => h.accuracy));
  const deltaVsPrev = previous ? latest.accuracy - previous.accuracy : null;

  return (
    <section className="rounded-xl border border-border bg-surface p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-foreground">{title}</h2>
          <p className="mt-0.5 text-xs text-muted">{subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => clearExamHistory()}
          className="text-xs font-medium text-muted transition-colors hover:text-danger cursor-pointer"
        >
          Clear exam history
        </button>
      </div>

      {/* Improvement Trend Summary */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-border bg-background p-3.5">
          <p className="text-xs text-muted">Latest Attempt</p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono text-xl font-semibold text-foreground">
              {latest.accuracy}%
            </span>
            {deltaVsPrev !== null && (
              <span
                className={`font-mono text-xs font-medium ${
                  deltaVsPrev > 0
                    ? "text-success"
                    : deltaVsPrev < 0
                    ? "text-danger"
                    : "text-muted"
                }`}
              >
                {deltaVsPrev > 0 ? `+${deltaVsPrev}%` : `${deltaVsPrev}%`} vs prev
              </span>
            )}
          </div>
        </div>
        <div className="rounded-lg border border-border bg-background p-3.5">
          <p className="text-xs text-muted">Personal Best</p>
          <p className="mt-1 font-mono text-xl font-semibold text-accent">
            {bestAccuracy}%
          </p>
        </div>
        <div className="rounded-lg border border-border bg-background p-3.5">
          <p className="text-xs text-muted">Completed Attempts</p>
          <p className="mt-1 font-mono text-xl font-semibold text-foreground">
            {history.length}
          </p>
        </div>
      </div>

      {/* Attempt Table */}
      <div className="mt-5 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-border text-xs font-medium text-muted">
              <th className="pb-2.5 pr-4 font-medium">Completed</th>
              <th className="pb-2.5 pr-4 font-medium">Assessment</th>
              <th className="pb-2.5 pr-4 font-medium">Score</th>
              <th className="pb-2.5 pr-4 font-medium">Time</th>
              <th className="pb-2.5 pr-4 font-medium">Sections</th>
              <th className="pb-2.5 font-medium text-right">Accuracy</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {history.slice(0, 12).map((item) => (
              <tr key={item.id} className="text-xs sm:text-sm align-top">
                <td className="py-3 pr-4 whitespace-nowrap text-muted">
                  {new Date(item.submittedAt).toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </td>
                <td className="py-3 pr-4">
                  <p className="font-medium text-foreground">{item.title}</p>
                  <p className="text-xs text-muted">
                    {formatExamDifficulty(item.difficulty)}
                    {item.autoSubmitted ? " · Auto-submitted" : ""}
                  </p>
                </td>
                <td className="py-3 pr-4 whitespace-nowrap font-mono text-foreground">
                  {item.correctCount} / {item.totalQuestions}
                </td>
                <td className="py-3 pr-4 whitespace-nowrap font-mono text-muted">
                  {formatElapsedReadable(item.timeTakenMs)}
                </td>
                <td className="py-3 pr-4">
                  <div className="flex flex-wrap gap-1.5">
                    {item.sectionPerformance.map((sec) => (
                      <span
                        key={sec.sectionId}
                        className="rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[11px] text-muted"
                      >
                        {sec.sectionTitle.split(" ")[0]}: {sec.accuracy}%
                      </span>
                    ))}
                  </div>
                </td>
                <td className="py-3 whitespace-nowrap font-mono font-semibold text-right text-foreground">
                  {item.accuracy}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
