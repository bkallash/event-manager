import mongoose from "mongoose";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { DELETE, PATCH } from "@/app/api/events/[id]/route";
import { GET, POST } from "@/app/api/events/route";
import { prisma } from "@/lib/prisma";
import { AuditLog } from "@/repositories/mongo/AuditLog";
import { createActor } from "./actors";
import { resetDatabases } from "./helpers";

type User = Awaited<ReturnType<typeof createActor>>;

let admin: User;
let organizer: User;
let other: User;
let attendee: User;
let venueId: string;

const at = (hour: number) => new Date(`2099-05-01T${String(hour).padStart(2, "0")}:00:00+03:00`);

const create = (changes: Record<string, unknown> = {}) =>
  prisma.event.create({
    data: {
      title: "Robotics night",
      description: "Build a robot",
      category: "Workshop",
      venueId,
      startAt: at(10),
      endAt: at(12),
      capacity: 20,
      status: "PUBLISHED",
      organizerId: organizer.actor.id,
      ...changes,
    },
  });

const body = (changes: Record<string, unknown> = {}) => ({
  title: "Robotics night",
  description: "Build a robot",
  category: "Workshop",
  venueId,
  startAt: at(10),
  endAt: at(12),
  capacity: 20,
  status: "PUBLISHED",
  ...changes,
});

async function register(eventId: string, count: number, status: "CONFIRMED" | "WAITLISTED" = "CONFIRMED") {
  for (let i = 0; i < count; i++) {
    const { actor } = await createActor("attendee");
    await prisma.registration.create({ data: { eventId, userId: actor.id, status } });
  }
}

async function send(method: "PATCH" | "DELETE", id: string, user: User, payload?: unknown) {
  const request = new Request(`http://localhost/api/events/${id}`, {
    method,
    headers: { cookie: user.cookie },
    body: JSON.stringify(payload),
  });
  const handler = method === "PATCH" ? PATCH : DELETE;
  const response = await handler(request, { params: Promise.resolve({ id }) });
  return { status: response.status, ...(response.status === 204 ? {} : await response.json()) };
}

const patch = (id: string, changes: Record<string, unknown> = {}, user = organizer) =>
  send("PATCH", id, user, body(changes));

const cancel = (id: string, user = organizer) => send("PATCH", id, user, { status: "CANCELLED" });

async function list(query: string, user: User) {
  const request = new Request(`http://localhost/api/events?${query}`, { headers: { cookie: user.cookie } });
  const response = await GET(request, {});
  return { status: response.status, ...(await response.json()) };
}

const titles = async (query: string, user: User) =>
  (await list(query, user)).data.map((event: { title: string }) => event.title);

beforeEach(async () => {
  await resetDatabases();
  [admin, organizer, other, attendee] = await Promise.all(
    (["admin", "organizer", "organizer", "attendee"] as const).map((role) => createActor(role)),
  );
  const venue = await prisma.venue.create({
    data: { name: "Hall", location: "Campus", capacity: 100, hourlyRate: "50", lat: 0, lng: 0 },
  });
  venueId = venue.id;
});

afterAll(async () => {
  await prisma.$disconnect();
  await mongoose.disconnect();
});

describe("GET /api/events", () => {
  beforeEach(async () => {
    await create({ title: "Mine draft", status: "DRAFT", startAt: at(8), endAt: at(9), capacity: 30 });
    await create({ title: "Mine published", capacity: 10 });
    const theirs = { organizerId: other.actor.id };
    await create({ ...theirs, title: "Their draft", status: "DRAFT", startAt: at(12), endAt: at(13) });
    await create({ ...theirs, title: "Their cancelled", status: "CANCELLED", category: "Social" });
    await create({
      ...theirs,
      title: "Old 100% fun",
      startAt: new Date("2020-01-01T10:00:00Z"),
      endAt: new Date("2020-01-01T12:00:00Z"),
    });
  });

  it("scopes rows by role", async () => {
    expect((await titles("", admin)).sort()).toEqual(
      ["Mine draft", "Mine published", "Old 100% fun", "Their cancelled", "Their draft"],
    );
    expect(await titles("", organizer)).toEqual(["Old 100% fun", "Mine draft", "Mine published"]);
    expect(await titles("", attendee)).toEqual(["Old 100% fun", "Mine published"]);
    expect(await titles("status=DRAFT", attendee)).toEqual([]);
    expect(await titles("status=DRAFT", organizer)).toEqual(["Mine draft"]);
    expect((await list("", { ...attendee, cookie: "" })).status).toBe(401);
  });

  it("combines search, filters, sorting and paging", async () => {
    expect(await titles("q=%25", admin)).toEqual(["Old 100% fun"]);
    expect(await titles("category=Social", admin)).toEqual(["Their cancelled"]);
    const result = await list("q=mine&category=Workshop&sort=capacity&order=desc&pageSize=10", admin);
    expect(result.data.map((event: { title: string }) => event.title)).toEqual(["Mine draft", "Mine published"]);
    expect(result.meta).toEqual({ page: 1, pageSize: 10, total: 2 });
    expect((await list("page=2", admin)).meta.total).toBe(5);
    expect((await list("sort=title", admin)).status).toBe(400);
  });

  it("reports venue, confirmed seats, past and who can manage", async () => {
    const event = await prisma.event.findFirstOrThrow({ where: { title: "Mine published" } });
    await register(event.id, 2);
    await register(event.id, 1, "WAITLISTED");

    const { data } = await list("", organizer);

    expect(data).toMatchObject([
      { title: "Old 100% fun", past: true, canManage: false },
      { title: "Mine draft", past: false, canManage: true },
      { title: "Mine published", venueName: "Hall", confirmed: 2, capacity: 10, canManage: true },
    ]);
  });
});

describe("PATCH /api/events/[id]", () => {
  it.each(["organizer", "admin"] as const)("lets the %s edit and audits the changed fields", async (role) => {
    const user = role === "admin" ? admin : organizer;
    const { id } = await create();

    const result = await patch(id, { title: "New name", capacity: 30 }, user);

    expect(result).toMatchObject({ status: 200, data: { title: "New name", capacity: 30 } });
    expect(await AuditLog.find().lean()).toMatchObject([
      { actorId: user.actor.id, action: "UPDATE", entityId: id, metadata: { changed: ["title", "capacity"] } },
    ]);
  });

  it("returns 403 for another organizer (TC-08) and for attendees, 404 for unknown", async () => {
    const { id } = await create();

    expect((await patch(id, { title: "Hijack" }, other)).status).toBe(403);
    expect((await cancel(id, other)).status).toBe(403);
    expect((await send("DELETE", id, other)).status).toBe(403);
    expect((await patch(id, {}, attendee)).status).toBe(403);
    expect((await patch("missing")).status).toBe(404);
    expect((await cancel("missing")).status).toBe(404);
    expect((await send("DELETE", "missing", admin)).status).toBe(404);
    expect(await prisma.event.findUnique({ where: { id } })).toMatchObject({
      title: "Robotics night",
      status: "PUBLISHED",
    });
  });

  it("validates input and venue capacity", async () => {
    const { id } = await create();

    for (const [path, changes] of [
      ["title", { title: "" }],
      ["endAt", { endAt: at(10) }],
      ["capacity", { capacity: 101 }],
    ] as const) {
      const result = await patch(id, changes);
      expect(result.status).toBe(400);
      expect(result.error.details).toContainEqual(expect.objectContaining({ path }));
    }
  });

  it("requires a future start only when the start changes", async () => {
    const startAt = new Date("2020-01-01T10:00:30Z");
    const { id } = await create({ startAt, endAt: new Date("2020-01-01T12:00:00Z") });
    const past = { startAt: "2020-01-01T10:00:00Z", endAt: "2020-01-01T12:00:00Z" };

    expect((await patch(id, past)).data.startAt).toBe(startAt.toISOString());
    const moved = await patch(id, { ...past, startAt: "2020-01-01T09:00:00Z" });
    expect(moved).toMatchObject({ status: 400, error: { details: [{ path: "startAt" }] } });
  });

  it("publishes a draft but never returns a published event to draft", async () => {
    const { id } = await create({ status: "DRAFT" });

    expect((await patch(id)).data.status).toBe("PUBLISHED");
    expect((await patch(id, { status: "DRAFT" })).status).toBe(409);
  });

  it("names a venue conflict", async () => {
    await create({ startAt: at(14), endAt: at(16) });
    const { id } = await create();

    const result = await patch(id, { startAt: at(15), endAt: at(17) });

    expect(result).toMatchObject({
      status: 409,
      error: { details: [{ path: "venueId", message: "This venue is already booked at that time" }] },
    });
    expect(await AuditLog.countDocuments()).toBe(0);
  });

  it("keeps capacity at or above confirmed seats and promotes nobody", async () => {
    const { id } = await create({ capacity: 2 });
    await register(id, 2);
    await register(id, 1, "WAITLISTED");

    const result = await patch(id, { capacity: 1 });

    expect(result).toMatchObject({ status: 409, error: { details: [{ path: "capacity" }] } });
    expect((await patch(id, { capacity: 2 })).status).toBe(200);
    expect((await patch(id, { capacity: 5 })).status).toBe(200);
    expect(await prisma.registration.count({ where: { status: "WAITLISTED" } })).toBe(1);
  });

  it("waits for a seat change that holds the event lock", async () => {
    const { id } = await create({ capacity: 2 });
    const { actor } = await createActor("attendee");
    let pending: ReturnType<typeof patch> | undefined;

    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM events WHERE id = ${id} FOR UPDATE`;
      await tx.registration.createMany({
        data: [actor.id, attendee.actor.id].map((userId) => ({ eventId: id, userId, status: "CONFIRMED" })),
      });
      pending = patch(id, { capacity: 1 });
      await new Promise((resolve) => setTimeout(resolve, 500));
    });

    expect((await pending!).status).toBe(409);
  });
});

describe("cancel and delete", () => {
  it("cancels, frees the slot, keeps registrations and blocks further changes", async () => {
    const { id } = await create();
    await register(id, 1);

    expect((await cancel(id)).data.status).toBe("CANCELLED");

    expect((await patch(id)).status).toBe(409);
    expect((await cancel(id)).status).toBe(409);
    expect(await prisma.registration.findMany()).toMatchObject([{ status: "CONFIRMED" }]);
    expect(await AuditLog.find().lean()).toMatchObject([{ action: "CANCEL", entityId: id }]);
    const request = new Request("http://localhost/api/events", {
      method: "POST",
      headers: { cookie: other.cookie },
      body: JSON.stringify(body()),
    });
    expect((await POST(request, {})).status).toBe(201);
  });

  it("deletes an event and audits it", async () => {
    const { id } = await create();

    expect((await send("DELETE", id, organizer)).status).toBe(204);

    expect(await prisma.event.count()).toBe(0);
    expect(await AuditLog.find().lean()).toMatchObject([{ action: "DELETE", entityId: id }]);
  });

  it("refuses to delete an event with registrations", async () => {
    const { id } = await create();
    await register(id, 1);

    const result = await send("DELETE", id, admin);

    expect(result.status).toBe(409);
    expect(result.error.message).toContain("Cancel it instead");
    expect(await prisma.event.count()).toBe(1);
    expect(await AuditLog.countDocuments()).toBe(0);
  });
});
