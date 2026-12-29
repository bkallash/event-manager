import mongoose from "mongoose";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { PATCH } from "@/app/api/profile/route";
import { prisma } from "@/lib/prisma";
import { AuditLog } from "@/repositories/mongo/AuditLog";
import { createActor } from "./actors";
import { resetDatabases } from "./helpers";

function save(cookie: string, body: object) {
  return PATCH(
    new Request("http://localhost/api/profile", {
      method: "PATCH",
      headers: { cookie },
      body: JSON.stringify(body),
    }),
    undefined,
  );
}

const nameOf = async (id: string) => (await prisma.user.findUniqueOrThrow({ where: { id } })).name;

beforeEach(resetDatabases);

afterAll(async () => {
  await prisma.$disconnect();
  await mongoose.disconnect();
});

describe("profile", () => {
  it("changes only the signed-in user's name and audits it", async () => {
    const [first, second] = [await createActor(), await createActor()];

    const response = await save(first.cookie, { name: "  New Name ", id: second.actor.id, role: "admin" });

    expect(response.status).toBe(200);
    expect(await prisma.user.findUniqueOrThrow({ where: { id: first.actor.id } })).toMatchObject({
      name: "New Name",
      role: "attendee",
    });
    expect(await nameOf(second.actor.id)).toBe(second.actor.name);
    expect(await AuditLog.find().lean()).toMatchObject([
      { action: "UPDATE", entityType: "user", entityId: first.actor.id, metadata: { name: "New Name" } },
    ]);
  });

  it.each(["", "   ", "a".repeat(101)])("rejects the name %o", async (name) => {
    const { actor, cookie } = await createActor();

    expect((await save(cookie, { name })).status).toBe(400);
    expect(await nameOf(actor.id)).toBe(actor.name);
  });

  it("requires a session", async () => {
    expect((await save("", { name: "Visitor" })).status).toBe(401);
  });
});
