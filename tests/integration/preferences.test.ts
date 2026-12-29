import mongoose from "mongoose";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { GET, PATCH } from "@/app/api/preferences/route";
import { prisma } from "@/lib/prisma";
import { AuditLog } from "@/repositories/mongo/AuditLog";
import { MongoPreferencesRepo } from "@/repositories/mongo/MongoPreferencesRepo";
import { createActor } from "./actors";
import { resetDatabases } from "./helpers";

const defaults = { theme: "light", pageSize: 10, emailAlerts: true };

function request(cookie: string, body?: unknown) {
  return new Request("http://localhost/api/preferences", {
    method: body ? "PATCH" : "GET",
    headers: { cookie },
    body: body ? JSON.stringify(body) : undefined,
  });
}

const read = async (cookie: string) => (await (await GET(request(cookie), undefined)).json()).data;
const save = (cookie: string, body: unknown) => PATCH(request(cookie, body), undefined);

beforeEach(resetDatabases);

afterAll(async () => {
  await prisma.$disconnect();
  await mongoose.disconnect();
});

describe("preferences", () => {
  it("returns saved preferences on the next read and audits the change (TC-06)", async () => {
    const { actor, cookie } = await createActor();

    await save(cookie, { theme: "dark", pageSize: 25 });
    await save(cookie, { emailAlerts: false });

    expect(await read(cookie)).toEqual({ theme: "dark", pageSize: 25, emailAlerts: false });
    expect(await AuditLog.find({ actorId: actor.id }).sort({ timestamp: 1 }).lean()).toMatchObject([
      { action: "UPDATE", entityType: "preferences", entityId: actor.id, metadata: { theme: "dark", pageSize: 25 } },
      { action: "UPDATE", entityType: "preferences", entityId: actor.id, metadata: { emailAlerts: false } },
    ]);
  });

  it("gives defaults to a user without a document and keeps users apart", async () => {
    const [first, second] = [await createActor(), await createActor()];

    await save(first.cookie, { pageSize: 50, userId: second.actor.id });

    expect(await read(first.cookie)).toEqual({ ...defaults, pageSize: 50 });
    expect(await read(second.cookie)).toEqual(defaults);
  });

  it.each([{}, { theme: "blue" }, { pageSize: 20 }, { pageSize: "25" }, { emailAlerts: "no" }])(
    "rejects %o",
    async (body) => {
      const { cookie } = await createActor();

      expect((await save(cookie, body)).status).toBe(400);
      expect(await read(cookie)).toEqual(defaults);
    },
  );

  it("requires a session", async () => {
    expect((await GET(request(""), undefined)).status).toBe(401);
    expect((await save("", { theme: "dark" })).status).toBe(401);
  });

  it("lists which of many users want email alerts", async () => {
    const repo = new MongoPreferencesRepo();
    await repo.save("off", { emailAlerts: false });
    await repo.save("on", { theme: "dark" });

    expect(await repo.alertsEnabled(["off", "on", "new"])).toEqual(new Set(["on", "new"]));
  });
});
