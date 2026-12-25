export const FEEDBACK_RECIPIENT_EMAIL = "workwithhuzi@gmail.com";
export const FEEDBACK_FROM_EMAIL =
  "dMAT Practice Feedback <pigeon@botzaifa.com>";

export const FEEDBACK_TOPICS = [
  "Bug or question issue",
  "Missing feature or module",
  "General feedback",
  "Subject Module",
  "Other",
] as const;

export type FeedbackTopic = (typeof FEEDBACK_TOPICS)[number];

export interface FeedbackFormData {
  name: string;
  email: string;
  topic: FeedbackTopic;
  message: string;
  company: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function resolveFeedbackTopic(raw?: string | null): FeedbackTopic | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim().toLowerCase();
  if (trimmed === "feedback" || trimmed === "general") {
    return "General feedback";
  }
  if (trimmed === "bug" || trimmed === "issue") {
    return "Bug or question issue";
  }
  if (trimmed === "missing" || trimmed === "feature") {
    return "Missing feature or module";
  }
  if (trimmed === "subject" || trimmed === "general academic module") {
    return "Subject Module";
  }
  return FEEDBACK_TOPICS.find((t) => t.toLowerCase() === trimmed);
}

export function validateFeedbackPayload(input: unknown):
  | { ok: true; data: FeedbackFormData }
  | { ok: false; error: string } {
  if (!input || typeof input !== "object") {
    return { ok: false, error: "Invalid request payload." };
  }

  const raw = input as Record<string, unknown>;
  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  const email = typeof raw.email === "string" ? raw.email.trim() : "";
  const topic = typeof raw.topic === "string" ? raw.topic.trim() : "";
  const message = typeof raw.message === "string" ? raw.message.trim() : "";
  const company = typeof raw.company === "string" ? raw.company : "";

  if (name.length < 1) {
    return { ok: false, error: "Name is required." };
  }
  if (name.length > 100) {
    return { ok: false, error: "Name must be 100 characters or fewer." };
  }

  if (!EMAIL_REGEX.test(email) || email.length > 254) {
    return { ok: false, error: "Enter a valid email address." };
  }

  if (!FEEDBACK_TOPICS.includes(topic as FeedbackTopic)) {
    return { ok: false, error: "Please select a feedback topic." };
  }

  if (message.length < 10) {
    return { ok: false, error: "Message must be at least 10 characters." };
  }
  if (message.length > 5000) {
    return { ok: false, error: "Message must be 5000 characters or fewer." };
  }

  return {
    ok: true,
    data: {
      name,
      email,
      topic: topic as FeedbackTopic,
      message,
      company,
    },
  };
}
