import { describe, expect, it, vi } from "vitest";
import { AuditLog } from "@/repositories/mongo/AuditLog";
import { MongoAuditRepo } from "@/repositories/mongo/MongoAuditRepo";

vi.mock("@/lib/mongoose", () => ({ connectMongo: async () => {} }));

describe("MongoAuditRepo", () => {
  it("logs a failed write without throwing or leaking metadata", async () => {
    vi.spyOn(AuditLog, "create").mockRejectedValue(new Error("Mongo is down"));
    const failure = vi.spyOn(console, "error").mockImplementation(() => {});

    await new MongoAuditRepo().record({
      actorId: "usr_1",
      actorRole: "admin",
      action: "CREATE",
      entityType: "venue",
      entityId: "ven_1",
      metadata: { note: "private" },
    });

    expect(failure).toHaveBeenCalledOnce();
    expect(failure.mock.calls[0][0]).toContain("Mongo is down");
    expect(failure.mock.calls[0][0]).not.toContain("private");
  });
});
