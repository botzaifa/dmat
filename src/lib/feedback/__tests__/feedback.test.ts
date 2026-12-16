import test from "node:test";
import assert from "node:assert/strict";
import { renderFeedbackEmail } from "../email";
import {
  resolveFeedbackTopic,
  validateFeedbackPayload,
} from "../schema";

test("validateFeedbackPayload validates valid inputs and rejects invalid ones", () => {
  const valid = validateFeedbackPayload({
    name: "  Alex Student  ",
    email: "alex@example.com",
    topic: "General feedback",
    message: "Really enjoying the Latin Squares drills!",
    company: "",
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.data.name, "Alex Student");
    assert.equal(valid.data.email, "alex@example.com");
    assert.equal(valid.data.topic, "General feedback");
  }

  const badEmail = validateFeedbackPayload({
    name: "Alex",
    email: "not-an-email",
    topic: "General feedback",
    message: "This is a valid length message.",
  });
  assert.equal(badEmail.ok, false);

  const shortMsg = validateFeedbackPayload({
    name: "Alex",
    email: "alex@example.com",
    topic: "General feedback",
    message: "Too short",
  });
  assert.equal(shortMsg.ok, false);

  const badTopic = validateFeedbackPayload({
    name: "Alex",
    email: "alex@example.com",
    topic: "Invalid topic",
    message: "This is a valid length message.",
  });
  assert.equal(badTopic.ok, false);
});

test("resolveFeedbackTopic maps shorthand and exact topic strings", () => {
  assert.equal(resolveFeedbackTopic("feedback"), "General feedback");
  assert.equal(resolveFeedbackTopic("bug"), "Bug or question issue");
  assert.equal(resolveFeedbackTopic("missing"), "Missing feature or module");
  assert.equal(
    resolveFeedbackTopic("general academic module"),
    "General Academic Module"
  );
  assert.equal(resolveFeedbackTopic("unknown"), undefined);
});

test("renderFeedbackEmail escapes HTML and formats both HTML and text", () => {
  const { html, text } = renderFeedbackEmail({
    name: "Sam <script>alert(1)</script>",
    email: "sam@example.com",
    topic: "Bug or question issue",
    message: "Line 1\nLine 2 <b>bold</b>",
  });

  assert.equal(html.includes("<script>"), false);
  assert.equal(html.includes("&lt;script&gt;alert(1)&lt;/script&gt;"), true);
  assert.equal(html.includes("Line 1<br>Line 2 &lt;b&gt;bold&lt;/b&gt;"), true);
  assert.equal(text.includes("Bug or question issue"), true);
  assert.equal(text.includes("Line 1\nLine 2 <b>bold</b>"), true);
});
