import { describe, expect, it } from "vitest";
import {
  promotedEmail,
  registrationConfirmedEmail,
  statusChangedEmail,
  waitlistedEmail,
} from "@/lib/emailTemplates";

const details = {
  to: "student@example.com",
  name: "Sam <b>",
  eventTitle: `Robots & "AI"`,
  startAt: new Date("2027-01-05T22:30:00Z"),
};

describe("email templates", () => {
  it.each([
    [registrationConfirmedEmail(details), "Your seat is confirmed."],
    [waitlistedEmail({ ...details, position: 3 }), "Your waitlist position is 3."],
    [promotedEmail(details), "now confirmed"],
    [statusChangedEmail({ ...details, status: "CANCELLED" }), "status to cancelled."],
  ])("builds %j", (message, sentence) => {
    expect(message.to).toBe(details.to);
    expect(message.subject).toContain(details.eventTitle);
    expect(message.text).toContain(sentence);
    expect(message.html).toContain(sentence);
  });

  it("escapes user values in HTML only", () => {
    const { text, html } = registrationConfirmedEmail(details);
    expect(text).toContain("Sam <b>");
    expect(html).toContain("Sam &lt;b&gt;");
    expect(html).toContain("Robots &amp; &quot;AI&quot;");
    expect(html).not.toContain("<b>");
  });

  it("shows the start time in Asia/Gaza", () => {
    expect(registrationConfirmedEmail(details).text).toMatch(/6 January 2027 at 00:30/);
  });
});
