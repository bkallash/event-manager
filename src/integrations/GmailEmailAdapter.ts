import nodemailer from "nodemailer";
import type { EmailMessage, IEmailService } from "@/core/interfaces/IEmailService";
import { getEnv } from "@/lib/env";
import { log } from "@/lib/logger";

export type MailTransport = {
  sendMail(mail: EmailMessage & { from: string }): Promise<unknown>;
  close(): void;
};

function createGmailTransport(): MailTransport {
  const env = getEnv();
  return nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    pool: true,
    maxConnections: 3,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 10_000,
    auth: { user: env.GMAIL_USER, pass: env.GMAIL_APP_PASSWORD },
  });
}

export class GmailEmailAdapter implements IEmailService {
  constructor(private readonly createTransport: () => MailTransport = createGmailTransport) {}

  async send(messages: EmailMessage[]) {
    if (messages.length === 0) return;
    let transport: MailTransport;
    let from: string;
    try {
      from = getEnv().GMAIL_USER;
      transport = this.createTransport();
    } catch (error) {
      messages.forEach((message) => logFailure(message, error));
      return;
    }
    await Promise.all(
      messages.map(async (message) => {
        try {
          await transport.sendMail({ ...message, from });
        } catch (error) {
          logFailure(message, error);
        }
      }),
    );
    transport.close();
  }
}

function logFailure({ to, subject }: EmailMessage, error: unknown) {
  log("error", "Email failed to send", {
    to,
    subject,
    error: error instanceof Error ? error.message : String(error),
  });
}
