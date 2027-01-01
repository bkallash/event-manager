import { describe, expect, it, vi } from "vitest";
import type { Actor } from "@/core/actor";
import type { IAuditRepo } from "@/core/interfaces/IAuditRepo";
import type { IPreferencesRepo } from "@/core/interfaces/IPreferencesRepo";
import type { IRegistrationRepo, Seats } from "@/core/interfaces/IRegistrationRepo";
import { RegistrationService } from "@/services/RegistrationService";

const actor: Actor = { id: "u1", name: "Sara", email: "sara@example.com", role: "attendee" };

function setup(alertsEnabled: IPreferencesRepo["alertsEnabled"] = async (ids) => new Set(ids)) {
  const saved: string[] = [];
  const seats: Seats = {
    event: {
      id: "e1",
      title: "Robotics",
      status: "PUBLISHED",
      startAt: new Date("2099-01-01"),
      capacity: 1,
      organizerId: "o1",
    },
    confirmed: 0,
    waiting: 0,
    find: async () => null,
    enqueue: async (userId, status) => {
      saved.push(status);
      return { id: "r1", userId, status, queuedAt: new Date() };
    },
    setStatus: async () => {},
    nextWaiting: async () => null,
  };
  const registrations: IRegistrationRepo = { findById: async () => null, inEvent: (_id, work) => work(seats) };
  const audit = { record: vi.fn(async () => {}) };
  const email = { send: vi.fn(async () => {}) };
  const service = new RegistrationService(
    registrations,
    { alertsEnabled } as IPreferencesRepo,
    audit as unknown as IAuditRepo,
    email,
  );
  return { service, saved, audit, email };
}

describe("RegistrationService.register", () => {
  it("keeps the registration when the email fails (TC-09)", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const { service, saved, audit, email } = setup();
    email.send.mockRejectedValue(new Error("SMTP down"));

    await expect(service.register("e1", actor)).resolves.toMatchObject({ status: "CONFIRMED" });
    expect(email.send).toHaveBeenCalled();
    expect(saved).toEqual(["CONFIRMED"]);
    expect(audit.record).toHaveBeenCalledOnce();
    expect(log).toHaveBeenCalledOnce();
    log.mockRestore();
  });

  it("sends nothing when the alert setting cannot be read", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const { service, email } = setup(async () => {
      throw new Error("Mongo down");
    });

    await expect(service.register("e1", actor)).resolves.toMatchObject({ status: "CONFIRMED" });
    expect(email.send).not.toHaveBeenCalled();
    log.mockRestore();
  });
});
