import type { EmailMessage } from "@/core/interfaces/IEmailService";

type RegistrationEmail = {
  to: string;
  name: string;
  eventTitle: string;
  startAt: Date;
};

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "full",
  timeStyle: "short",
  timeZone: "Asia/Gaza",
});

const entities: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => entities[character]);
}

function compose(
  { to, name, eventTitle, startAt }: RegistrationEmail,
  heading: string,
  sentence: string,
): EmailMessage {
  const lines = [
    `Hello ${name},`,
    sentence,
    `Event: ${eventTitle}`,
    `Starts: ${dateFormat.format(startAt)} (Gaza time)`,
  ];
  return {
    to,
    subject: `${heading}: ${eventTitle}`,
    text: lines.join("\n\n"),
    html: lines.map((line) => `<p>${escapeHtml(line)}</p>`).join(""),
  };
}

export function registrationConfirmedEmail(details: RegistrationEmail) {
  return compose(details, "Registration confirmed", "Your seat is confirmed.");
}

export function waitlistedEmail(details: RegistrationEmail & { position: number }) {
  return compose(
    details,
    "You are on the waitlist",
    `The event is full. Your waitlist position is ${details.position}.`,
  );
}

export function promotedEmail(details: RegistrationEmail) {
  return compose(
    details,
    "Promoted from the waitlist",
    "A seat opened up and your registration is now confirmed.",
  );
}

export function statusChangedEmail(
  details: RegistrationEmail & { status: "CONFIRMED" | "WAITLISTED" | "CANCELLED" },
) {
  return compose(
    details,
    "Registration status changed",
    `An organizer changed your registration status to ${details.status.toLowerCase()}.`,
  );
}
