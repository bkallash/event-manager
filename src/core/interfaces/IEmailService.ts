export type EmailMessage = {
  to: string;
  subject: string;
  text: string;
  html: string;
};

export interface IEmailService {
  send(messages: EmailMessage[]): Promise<void>;
}
