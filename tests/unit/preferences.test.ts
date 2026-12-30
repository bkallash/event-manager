import { describe, expect, it, vi } from "vitest";
import { PreferencesService } from "@/services/PreferencesService";

describe("PreferencesService", () => {
  it("falls back to the defaults and logs when the read fails", async () => {
    const failure = vi.spyOn(console, "error").mockImplementation(() => {});
    const fail = async () => {
      throw new Error("Mongo is down");
    };
    const service = new PreferencesService(
      { find: fail, save: fail, alertsEnabled: fail },
      { record: async () => {}, list: vi.fn(), filterValues: vi.fn() },
    );

    expect(await service.get("usr_1")).toEqual({ theme: "light", pageSize: 10, emailAlerts: true });
    expect(failure.mock.calls[0][0]).toContain("Mongo is down");
  });
});
