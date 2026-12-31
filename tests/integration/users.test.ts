import mongoose from "mongoose";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { PATCH } from "@/app/api/users/[id]/route";
import { GET } from "@/app/api/users/route";
import { prisma } from "@/lib/prisma";
import { withApi } from "@/lib/withApi";
import { AuditLog } from "@/repositories/mongo/AuditLog";
import { createActor } from "./actors";
import { resetDatabases } from "./helpers";

beforeEach(resetDatabases);

afterAll(async () => {
  await prisma.$disconnect();
  await mongoose.disconnect();
});

const list = (cookie: string, search = "") =>
  GET(new Request(`http://localhost/api/users?${search}`, { headers: { cookie } }), undefined);

const change = (cookie: string, id: string, role: string) =>
  PATCH(
    new Request("http://localhost/api/users", { method: "PATCH", headers: { cookie }, body: JSON.stringify({ role }) }),
    { params: Promise.resolve({ id }) },
  );

const roleOf = async (id: string) => (await prisma.user.findUniqueOrThrow({ where: { id } })).role;

describe("users", () => {
  it.each([
    ["attendee", 403],
    ["organizer", 403],
    [undefined, 401],
  ] as const)("refuses %s with %i", async (role, status) => {
    const cookie = role ? (await createActor(role)).cookie : "";
    const { actor } = await createActor();

    const responses = await Promise.all([list(cookie), change(cookie, actor.id, "admin")]);

    expect(responses.map((response) => response.status)).toEqual([status, status]);
    expect(await roleOf(actor.id)).toBe("attendee");
  });

  it("searches name or email, filters by role, sorts and pages", async () => {
    const { cookie } = await createActor("admin");
    await prisma.user.createMany({
      data: [
        ...Array.from({ length: 11 }, (_, index) => ({ name: `Sam ${index + 10}`, email: `p${index}@example.com` })),
        { name: "Other", email: "sam.other@example.com" },
        { name: "Sam Org", email: "org@example.com", role: "organizer" },
      ],
    });

    const response = await list(cookie, "q=SAM&role=attendee&sort=name&order=desc&page=2");
    const { data, meta } = await response.json();

    expect(meta).toEqual({ page: 2, pageSize: 10, total: 12 });
    expect(data.map((user: { name: string }) => user.name)).toEqual(["Sam 10", "Other"]);
    expect(Object.keys(data[0]).sort()).toEqual(["createdAt", "email", "id", "name", "role"]);
  });

  it("changes a role, which applies to the same session, and audits it once", async () => {
    const admin = await createActor("admin");
    const { actor, cookie } = await createActor("attendee");
    const organizerOnly = withApi(["organizer"], async () => new Response());
    const visit = () => organizerOnly(new Request("http://localhost/x", { headers: { cookie } }), undefined);

    expect((await visit()).status).toBe(403);
    const response = await change(admin.cookie, actor.id, "organizer");
    expect((await change(admin.cookie, actor.id, "organizer")).status).toBe(200);

    expect((await response.json()).data).toMatchObject({ id: actor.id, role: "organizer" });
    expect((await visit()).status).toBe(200);
    expect(await AuditLog.find().lean()).toMatchObject([
      {
        action: "UPDATE_ROLE",
        entityType: "user",
        entityId: actor.id,
        actorId: admin.actor.id,
        metadata: { from: "attendee", to: "organizer" },
      },
    ]);
  });

  it("returns 409 for your own role, 404 for an unknown user and 400 for an unknown role", async () => {
    const { actor, cookie } = await createActor("admin");

    expect((await change(cookie, actor.id, "attendee")).status).toBe(409);
    expect((await change(cookie, "missing", "attendee")).status).toBe(404);
    expect((await change(cookie, "missing", "owner")).status).toBe(400);
    expect(await roleOf(actor.id)).toBe("admin");
  });

  it("keeps one admin when two demote each other at once", async () => {
    const first = await createActor("admin");
    const second = await createActor("admin");

    const responses = await Promise.all([
      change(first.cookie, second.actor.id, "attendee"),
      change(second.cookie, first.actor.id, "attendee"),
    ]);

    expect(responses.map((response) => response.status).sort()).toEqual([200, 403]);
    expect(await prisma.user.count({ where: { role: "admin" } })).toBe(1);
  });
});
