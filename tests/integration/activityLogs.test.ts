import mongoose from "mongoose";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { GET } from "@/app/api/activity-logs/route";
import { auditService, venueService } from "@/core/container";
import { prisma } from "@/lib/prisma";
import { activityLogListSchema } from "@/lib/schemas/activityLog";
import { AuditLog } from "@/repositories/mongo/AuditLog";
import { createActor } from "./actors";
import { resetDatabases } from "./helpers";

beforeEach(resetDatabases);

afterAll(async () => {
  await prisma.$disconnect();
  await mongoose.disconnect();
});

const get = (cookie: string, search = "") =>
  GET(new Request(`http://localhost/api/activity-logs${search}`, { headers: { cookie } }), undefined);

function entry(entityId: string, minute: number, action = "CREATE", entityType = "venue") {
  return { actorId: "gone", actorRole: "admin", action, entityType, entityId, timestamp: new Date(Date.UTC(2030, 0, 1, 0, minute)) };
}

async function ids(params: Record<string, string> = {}) {
  const { items, total } = await auditService.list(activityLogListSchema.parse(params));
  return { ids: items.map((item) => item.entityId), total };
}

describe("activity logs", () => {
  it("rejects signed-out users and non-admins", async () => {
    expect((await get("")).status).toBe(401);
    for (const role of ["organizer", "attendee"] as const) {
      expect((await get((await createActor(role)).cookie)).status).toBe(403);
    }
  });

  it("lists newest first with filters and paging together", async () => {
    await AuditLog.create([
      ...Array.from({ length: 12 }, (_, index) => entry(`v${index}`, index)),
      entry("deleted", 30, "DELETE"),
      entry("event", 31, "CREATE", "event"),
    ]);

    expect((await ids()).ids.slice(0, 3)).toEqual(["event", "deleted", "v11"]);
    expect(await ids({ action: "CREATE", entityType: "venue", page: "2" })).toEqual({ ids: ["v1", "v0"], total: 12 });
    expect((await ids({ order: "asc" })).ids[0]).toBe("v0");
    expect(await auditService.filterValues()).toEqual({ actions: ["CREATE", "DELETE"], entityTypes: ["event", "venue"] });
  });

  it("breaks time ties so pages do not overlap", async () => {
    await AuditLog.create(Array.from({ length: 15 }, (_, index) => entry(`v${index}`, 0)));

    const pages = [await ids(), await ids({ page: "2" })];

    expect(new Set(pages.flatMap((page) => page.ids)).size).toBe(15);
  });

  it("shows an action done in the app with the actor's name, or the id once the user is gone", async () => {
    const { actor, cookie } = await createActor("admin");
    await venueService.create(
      { name: "Main Hall", location: "Campus", capacity: 100, hourlyRate: "50", lat: 0, lng: 0, isOutdoor: false },
      actor,
    );
    await AuditLog.create(entry("old", 0));

    const response = await get(cookie, "?entityType=venue&order=desc");
    const { data, meta } = await response.json();

    expect(response.status).toBe(200);
    expect(meta).toEqual({ page: 1, pageSize: 10, total: 2 });
    expect(data.find((item: { entityId: string }) => item.entityId === "old").actorName).toBe("gone");
    expect(data.find((item: { entityId: string }) => item.entityId !== "old")).toMatchObject({
      actorName: actor.name,
      actorRole: "admin",
      action: "CREATE",
      metadata: { name: "Main Hall" },
    });
  });

  it("does not accept query operators as filters", async () => {
    await AuditLog.create(entry("v1", 0));
    const { cookie } = await createActor("admin");

    const { data } = await (await get(cookie, "?action[$ne]=x&entityType=%7B%22%24ne%22%3Anull%7D")).json();

    expect(data).toEqual([]);
    expect((await get(cookie, `?action=${"a".repeat(101)}`)).status).toBe(400);
  });
});
