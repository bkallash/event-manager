import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GmailEmailAdapter } from "@/integrations/GmailEmailAdapter";

const message = (to: string) => ({ to, subject: "Hi", text: "secret body", html: "<p>secret body</p>" });

describe("GmailEmailAdapter", () => {
  const transport = { sendMail: vi.fn(), close: vi.fn() };
  const createTransport = vi.fn(() => transport);
  const adapter = new GmailEmailAdapter(createTransport);
  let errors: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.resetAllMocks();
    createTransport.mockReturnValue(transport);
    errors = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubEnv("OPEN_METEO_BASE_URL", "https://api.example.com");
    vi.stubEnv("GMAIL_USER", "sender@example.com");
    vi.stubEnv("GMAIL_APP_PASSWORD", "not-a-real-password");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("sends every message through one transport and then closes it", async () => {
    await adapter.send([message("a@example.com"), message("b@example.com")]);
    expect(createTransport).toHaveBeenCalledTimes(1);
    expect(transport.sendMail).toHaveBeenCalledTimes(2);
    expect(transport.sendMail).toHaveBeenCalledWith({ ...message("a@example.com"), from: "sender@example.com" });
    expect(transport.close).toHaveBeenCalledTimes(1);
  });

  it("does nothing for an empty list", async () => {
    await adapter.send([]);
    expect(createTransport).not.toHaveBeenCalled();
  });

  it("logs a failed message without its body and still sends the rest", async () => {
    transport.sendMail.mockRejectedValueOnce(new Error("Mailbox unavailable"));
    await expect(adapter.send([message("a@example.com"), message("b@example.com")])).resolves.toBeUndefined();
    expect(transport.sendMail).toHaveBeenCalledTimes(2);
    expect(errors).toHaveBeenCalledTimes(1);
    const line = String(errors.mock.calls[0][0]);
    expect(line).toContain("a@example.com");
    expect(line).toContain("Mailbox unavailable");
    expect(line).not.toContain("secret body");
    expect(line).not.toContain("not-a-real-password");
  });

  it("does not throw when the transport cannot be created", async () => {
    createTransport.mockImplementation(() => {
      throw new Error("Missing or invalid environment variables: GMAIL_USER");
    });
    await expect(adapter.send([message("a@example.com"), message("b@example.com")])).resolves.toBeUndefined();
    expect(errors).toHaveBeenCalledTimes(2);
  });
});
