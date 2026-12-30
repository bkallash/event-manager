import mongoose from "mongoose";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/events/route";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { AuditLog } from "@/repositories/mongo/AuditLog";
import { createActor } from "./actors";
import { resetDatabases } from "./helpers";

type Actors = Awaited<ReturnType<typeof createActor>>;

let organizer: Actors;
let venueId: string;

const at = (hour: number) => `2099-05-01T${String(hour).padStart(2, "0")}:00:00+03:00`;

function event(startHour: number, endHour: number, changes: Record<string, unknown> = {}) {
  return {
    title: "Robotics night",
    description: "Build a robot",
    category: "Workshop",
    venueId,
    startAt: at(startHour),
    endAt: at(endHour),
    capacity: 20,
    status: "PUBLISHED",
    ...changes,
  };
}

async function post(body: unknown, cookie = organizer.cookie) {
  const request = new Request("http://localhost/api/events", {
    method: "POST",
    headers: { cookie },
    body: JSON.stringify(body),
  });
  const response = await POST(request, {});
  return { status: response.status, ...(await response.json()) };
}

const createVenue = () =>
  prisma.venue.create({
    data: { name: "Hall", location: "Campus", capacity: 100, hourlyRate: "50", lat: 0, lng: 0 },
  });

beforeEach(async () => {
  await resetDatabases();
  organizer = await createActor("organizer");
  venueId = (await createVenue()).id;
});

afterAll(async () => {
  await prisma.$disconnect();
  await mongoose.disconnect();
});

describe("POST /api/events", () => {
  it.each(["organizer", "admin"] as const)("lets an %s create an event and audits it", async (role) => {
    const user = await createActor(role);

    const result = await post(event(10, 12, { status: "DRAFT", organizerId: organizer.actor.id }), user.cookie);

    expect(result.status).toBe(201);
    expect(result.data).toMatchObject({
      status: "DRAFT",
      organizerId: user.actor.id,
      startAt: "2099-05-01T07:00:00.000Z",
    });
    expect(await AuditLog.find().lean()).toMatchObject([
      { actorId: user.actor.id, actorRole: role, action: "CREATE", entityType: "event", entityId: result.data.id },
    ]);
  });

  it("rejects attendees and signed-out callers", async () => {
    const attendee = await createActor("attendee");

    expect((await post(event(10, 12), attendee.cookie)).status).toBe(403);
    expect((await post(event(10, 12), "")).status).toBe(401);
    expect(await prisma.event.count()).toBe(0);
  });

  it.each([
    ["title", { title: " " }],
    ["title", { title: "x".repeat(121) }],
    ["title", { title: "a\0b" }],
    ["description", { description: "" }],
    ["category", { category: "Party" }],
    ["venueId", { venueId: "missing" }],
    ["startAt", { startAt: "2020-01-01T10:00:00Z" }],
    ["startAt", { startAt: "2099-05-01T10:00:00" }],
    ["endAt", { endAt: at(10) }],
    ["capacity", { capacity: 0 }],
    ["capacity", { capacity: 1.5 }],
    ["capacity", { capacity: 101 }],
    ["status", { status: "CANCELLED" }],
  ])("returns 400 on %s for %j", async (path, changes) => {
    const result = await post(event(10, 12, changes));

    expect(result.status).toBe(400);
    expect(result.error.details).toContainEqual(expect.objectContaining({ path }));
    expect(await prisma.event.count()).toBe(0);
  });

  it("accepts the full venue capacity", async () => {
    expect((await post(event(10, 12, { capacity: 100 }))).status).toBe(201);
  });
});

describe("venue conflicts (TC-02)", () => {
  const conflict = {
    status: 409,
    error: {
      code: "CONFLICT",
      message: "This venue is already booked at that time",
      details: [{ path: "venueId", message: "This venue is already booked at that time" }],
    },
  };

  it("rejects an overlap, including one with a draft", async () => {
    await post(event(10, 12, { status: "DRAFT" }));

    expect(await post(event(11, 13))).toMatchObject(conflict);
    expect(await prisma.event.count()).toBe(1);
    expect(await AuditLog.countDocuments()).toBe(1);
  });

  it("allows back-to-back bookings, other venues and cancelled slots", async () => {
    const other = await createVenue();

    expect((await post(event(10, 12))).status).toBe(201);
    expect((await post(event(12, 14))).status).toBe(201);
    expect((await post(event(8, 10))).status).toBe(201);
    expect((await post(event(10, 12, { venueId: other.id }))).status).toBe(201);
    await prisma.event.updateMany({ data: { status: "CANCELLED" } });
    expect((await post(event(10, 12))).status).toBe(201);
  });

  it("lets exactly one of simultaneous requests win", { timeout: 60_000 }, async () => {
    for (let round = 0; round < 50; round++) {
      await prisma.event.deleteMany();

      const results = await Promise.all([post(event(10, 12)), post(event(11, 13)), post(event(9, 12))]);

      expect(results.map((result) => result.status).sort()).toEqual([201, 409, 409]);
    }
  });

  it("retries when PostgreSQL picks the insert as a deadlock victim", async () => {
    const create = vi.spyOn(prisma.event, "create").mockRejectedValueOnce(
      new Prisma.PrismaClientKnownRequestError("deadlock", { code: "P2034", clientVersion: "7" }),
    );

    expect((await post(event(10, 12))).status).toBe(201);
    expect(create).toHaveBeenCalledTimes(2);
    create.mockRestore();
  });
});
