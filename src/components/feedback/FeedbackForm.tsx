"use client";

import { useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import {
  FEEDBACK_RECIPIENT_EMAIL,
  FEEDBACK_TOPICS,
  resolveFeedbackTopic,
  validateFeedbackPayload,
  type FeedbackTopic,
} from "@/lib/feedback/schema";

type FormStatus = "idle" | "submitting" | "success" | "error";

interface FormState {
  name: string;
  email: string;
  topic: FeedbackTopic | "";
  message: string;
  company: string;
}

const EMPTY_FORM: FormState = {
  name: "",
  email: "",
  topic: "",
  message: "",
  company: "",
};

interface FeedbackFormProps {
  initialTopic?: FeedbackTopic;
}

export function FeedbackForm({ initialTopic }: FeedbackFormProps) {
  const [form, setForm] = useState<FormState>({
    ...EMPTY_FORM,
    topic: initialTopic ?? "",
  });
  const [status, setStatus] = useState<FormStatus>("idle");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFieldError(null);
    setServerError(null);

    const parsed = validateFeedbackPayload(form);
    if (!parsed.ok) {
      setFieldError(parsed.error);
      return;
    }

    setStatus("submitting");

    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const body = (await response.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!response.ok) {
        setServerError(
          body.error ?? "Something went wrong while sending your feedback."
        );
        setStatus("error");
        return;
      }

      setForm(EMPTY_FORM);
      setStatus("success");
    } catch {
      setServerError("Network error while sending your feedback.");
      setStatus("error");
    }
  };

  const resetForm = () => {
    setForm({ ...EMPTY_FORM, topic: initialTopic ?? "" });
    setStatus("idle");
    setFieldError(null);
    setServerError(null);
  };

  return (
    <div className="rounded-xl border border-border-strong bg-surface p-6 sm:p-8">
      <div className="border-b border-border pb-4">
        <h2 className="text-lg font-semibold tracking-tight text-foreground">
          Send Feedback
        </h2>
        <p className="mt-1 text-sm text-muted">
          Spotted a question issue, missing feature, or have a suggestion for
          dMAT Practice? Let us know below.
        </p>
      </div>

      {status === "success" ? (
        <div className="py-10 text-center animate-fade-in">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-success-border bg-success-soft text-success">
            <svg
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2.2}
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>
          <h3 className="mt-4 text-xl font-semibold tracking-tight text-foreground">
            Feedback received
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
            Thank you for helping improve dMAT Practice. Your message has been
            sent to{" "}
            <span className="font-medium text-foreground">Huzaifa Khan</span>.
          </p>
          <button
            type="button"
            onClick={resetForm}
            className="mt-6 inline-flex items-center rounded-md border border-border-strong bg-surface px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-muted cursor-pointer"
          >
            Send another message
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="feedback-name"
                className="block text-xs font-semibold uppercase tracking-wider text-muted"
              >
                Name
              </label>
              <input
                id="feedback-name"
                name="name"
                type="text"
                required
                autoComplete="name"
                disabled={status === "submitting"}
                value={form.name}
                onChange={(e) =>
                  setForm((curr) => ({ ...curr, name: e.target.value }))
                }
                placeholder="Your name"
                className="mt-1.5 w-full rounded-lg border border-border-strong bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted/70 focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:opacity-60"
              />
            </div>

            <div>
              <label
                htmlFor="feedback-email"
                className="block text-xs font-semibold uppercase tracking-wider text-muted"
              >
                Email
              </label>
              <input
                id="feedback-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                disabled={status === "submitting"}
                value={form.email}
                onChange={(e) =>
                  setForm((curr) => ({ ...curr, email: e.target.value }))
                }
                placeholder="you@example.com"
                className="mt-1.5 w-full rounded-lg border border-border-strong bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted/70 focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:opacity-60"
              />
            </div>
          </div>

          <fieldset className="space-y-2.5">
            <legend className="block text-xs font-semibold uppercase tracking-wider text-muted">
              Topic
            </legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {FEEDBACK_TOPICS.map((option) => {
                const selected = form.topic === option;
                const isLast = option === "Other";
                return (
                  <label
                    key={option}
                    className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2.5 text-sm transition-colors ${
                      isLast ? "sm:col-span-2" : ""
                    } ${
                      selected
                        ? "border-accent bg-accent-soft/55 text-foreground ring-1 ring-accent"
                        : "border-border bg-background text-muted hover:border-border-strong hover:text-foreground"
                    } ${
                      status === "submitting"
                        ? "pointer-events-none opacity-60"
                        : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="topic"
                      value={option}
                      checked={selected}
                      disabled={status === "submitting"}
                      onChange={() =>
                        setForm((curr) => ({ ...curr, topic: option }))
                      }
                      className="sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 ${
                        selected ? "border-accent" : "border-border-strong"
                      }`}
                    >
                      {selected ? (
                        <span className="h-2 w-2 rounded-full bg-accent" />
                      ) : null}
                    </span>
                    <span className="font-medium">{option}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div>
            <label
              htmlFor="feedback-message"
              className="block text-xs font-semibold uppercase tracking-wider text-muted"
            >
              Message
            </label>
            <textarea
              id="feedback-message"
              name="message"
              rows={5}
              required
              disabled={status === "submitting"}
              value={form.message}
              onChange={(e) =>
                setForm((curr) => ({ ...curr, message: e.target.value }))
              }
              placeholder="Describe what you noticed, which module you were using, or what you'd like to see added..."
              className="mt-1.5 min-h-[130px] w-full rounded-lg border border-border-strong bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted/70 focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:opacity-60"
            />
          </div>

          {/* Honeypot field */}
          <div
            className="absolute left-[-9999px] h-px w-px overflow-hidden"
            aria-hidden="true"
          >
            <label htmlFor="feedback-company">Company</label>
            <input
              id="feedback-company"
              name="company"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={form.company}
              onChange={(e) =>
                setForm((curr) => ({ ...curr, company: e.target.value }))
              }
            />
          </div>

          {fieldError && (
            <p
              role="alert"
              className="rounded-lg border border-danger-border bg-danger-soft px-3.5 py-2.5 text-sm text-danger"
            >
              {fieldError}
            </p>
          )}

          {status === "error" && (
            <p
              role="alert"
              className="rounded-lg border border-danger-border bg-danger-soft px-3.5 py-2.5 text-sm text-danger"
            >
              {serverError ?? "Something went wrong."}{" "}
              <a
                href={`mailto:${FEEDBACK_RECIPIENT_EMAIL}`}
                className="font-medium underline"
              >
                Email directly
              </a>
              .
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
            <p className="text-xs text-muted">
              Sent directly to the developer · Usually reviewed within 1–2 days
            </p>
            <button
              type="submit"
              disabled={status === "submitting"}
              className="inline-flex items-center gap-2 rounded-md bg-accent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 cursor-pointer"
            >
              <span>
                {status === "submitting" ? "Sending..." : "Send Feedback"}
              </span>
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export function FeedbackFormWithQuery() {
  const searchParams = useSearchParams();
  const initialTopic = resolveFeedbackTopic(searchParams.get("topic"));
  return <FeedbackForm key={initialTopic ?? "default"} initialTopic={initialTopic} />;
}
