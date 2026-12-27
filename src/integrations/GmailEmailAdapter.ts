import nodemailer from "nodemailer";
import type { EmailMessage, IEmailService } from "@/core/interfaces/IEmailService";
import { log } from "@/lib/logger";

export type MailTransport = {
  sendMail(mail: EmailMessage & { from: string }): Promise<unknown>;
  close(): void;
};

function createGmailTransport(user: string, pass: string): MailTransport {
  return nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    pool: true,
    maxConnections: 3,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 10_000,
    auth: { user, pass },
  });
}

export class GmailEmailAdapter implements IEmailService {
  constructor(
    private readonly user: string,
    private readonly password: string,
    private readonly createTransport = createGmailTransport,
  ) {}

  async send(messages: EmailMessage[]) {
    if (messages.length === 0) return;
    const transport = this.createTransport(this.user, this.password);
    await Promise.all(
      messages.map(async (message) => {
        try {
          await transport.sendMail({ ...message, from: this.user });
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
