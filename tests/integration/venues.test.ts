import mongoose from "mongoose";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { PATCH, DELETE } from "@/app/api/venues/[id]/route";
import { POST } from "@/app/api/venues/route";
import { venueService } from "@/core/container";
import { prisma } from "@/lib/prisma";
import { venueListSchema } from "@/lib/schemas/venue";
import { AuditLog } from "@/repositories/mongo/AuditLog";
import { createActor } from "./actors";
import { resetDatabases } from "./helpers";

function venue(name: string, capacity: number, isOutdoor = false, hourlyRate = "50") {
  return { name, location: "Campus", capacity, hourlyRate, lat: 0, lng: 0, isOutdoor };
}

async function list(params: Record<string, string> = {}) {
  const { items, total } = await venueService.list(venueListSchema.parse(params));
  return { names: items.map((item) => item.name), items, total };
}

beforeEach(resetDatabases);

afterAll(async () => {
  await prisma.$disconnect();
  await mongoose.disconnect();
});

describe("venue list", () => {
  it("combines search, filter, sorting and paging", async () => {
    await prisma.venue.createMany({
      data: [
        ...Array.from({ length: 12 }, (_, index) => venue(`Hall ${index}`, index + 1)),
        venue("Hall Garden", 500, true),
        venue("Library", 900),
      ],
    });

    const result = await list({ q: "hall", environment: "indoor", sort: "capacity", order: "desc", page: "2" });

    expect(result.total).toBe(12);
    expect(result.names).toEqual(["Hall 1", "Hall 0"]);
    expect((await list({ environment: "outdoor" })).names).toEqual(["Hall Garden"]);
  });

  it("breaks ties by id so pages do not overlap", async () => {
    await prisma.venue.createMany({
      data: Array.from({ length: 15 }, (_, index) => ({ ...venue("Room", 10), id: `room-${index + 10}` })),
    });

    const pages = [await list({ sort: "capacity" }), await list({ sort: "capacity", page: "2" })];

    expect(pages.flatMap((page) => page.items.map((item) => item.id))).toEqual(
      Array.from({ length: 15 }, (_, index) => `room-${index + 10}`),
    );
  });

  it("sorts rates as numbers and returns them as exact strings", async () => {
    await prisma.venue.createMany({
      data: [venue("Dear", 1, false, "100.10"), venue("Cheap", 1, false, "9.5")],
    });

    const { items } = await list({ sort: "hourlyRate" });

    expect(items.map((item) => item.hourlyRate)).toEqual(["9.50", "100.10"]);
  });

  it.each(["%", "_", "\\"])("treats %s in a search as plain text", async (character) => {
    await prisma.venue.createMany({ data: [venue("Plain", 1), venue(`Odd ${character} name`, 1)] });

    expect((await list({ q: character })).names).toEqual([`Odd ${character} name`]);
  });

  it("returns an empty list when nothing matches", async () => {
    await prisma.venue.create({ data: venue("Plain", 1) });

    expect(await list({ q: "nothing" })).toMatchObject({ names: [], total: 0 });
  });
});

const hall = { name: "Main Hall", location: "Campus", capacity: 100, hourlyRate: "50.00", lat: 31.9, lng: 35.2, isOutdoor: false };

function request(method: string, cookie: string, body?: object) {
  return new Request("http://localhost/api/venues", { method, headers: { cookie }, body: JSON.stringify(body) });
}

const create = (cookie: string, body: object = hall) => POST(request("POST", cookie, body), undefined);
const update = (cookie: string, id: string, body: object = hall) =>
  PATCH(request("PATCH", cookie, body), { params: Promise.resolve({ id }) });
const remove = (cookie: string, id: string) =>
  DELETE(request("DELETE", cookie), { params: Promise.resolve({ id }) });

async function addEvent(venueId: string, capacity: number, status: "PUBLISHED" | "CANCELLED" = "PUBLISHED", year = 2030) {
  const { actor } = await createActor("organizer");
  await prisma.event.create({
    data: {
      title: "Talk",
      description: "A talk",
      category: "Seminar",
      startAt: new Date(Date.UTC(year, 0, 1, 10)),
      endAt: new Date(Date.UTC(year, 0, 1, 12)),
      capacity,
      status,
      venueId,
      organizerId: actor.id,
    },
  });
}

describe("managing venues", () => {
  it.each([
    ["attendee", 403],
    ["organizer", 403],
    [undefined, 401],
  ] as const)("refuses %s with %i (TC-01)", async (role, status) => {
    const cookie = role ? (await createActor(role)).cookie : "";
    const { id } = await prisma.venue.create({ data: hall });

    const responses = await Promise.all([create(cookie), update(cookie, id), remove(cookie, id)]);

    expect(responses.map((response) => response.status)).toEqual([status, status, status]);
    expect(await prisma.venue.count()).toBe(1);
  });

  it("creates, updates and deletes a venue with an audit entry each", async () => {
    const { actor, cookie } = await createActor("admin");

    const created = await create(cookie);
    const { data } = await created.json();
    const updated = await update(cookie, data.id, { ...hall, capacity: 80, hourlyRate: "99999999.99" });

    expect(created.status).toBe(201);
    expect(updated.status).toBe(200);
    expect((await updated.json()).data).toMatchObject({ capacity: 80, hourlyRate: "99999999.99" });
    expect((await remove(cookie, data.id)).status).toBe(204);
    expect(await prisma.venue.count()).toBe(0);
    const entries = await AuditLog.find({ entityId: data.id }).sort({ timestamp: 1 }).lean();
    expect(entries).toMatchObject(
      ["CREATE", "UPDATE", "DELETE"].map((action) => ({
        action,
        actorId: actor.id,
        entityType: "venue",
        metadata: { name: "Main Hall" },
      })),
    );
    expect(entries[1].metadata).toMatchObject({ changed: ["capacity", "hourlyRate"] });
  });

  it.each([
    { name: " " },
    { location: "x".repeat(201) },
    { capacity: 0 },
    { capacity: 1.5 },
    { hourlyRate: "-1" },
    { hourlyRate: "1.234" },
    { hourlyRate: "100000000" },
    { lat: 90.1 },
    { lng: -180.1 },
    { isOutdoor: "yes" },
  ])("returns 400 for %o", async (invalid) => {
    const { cookie } = await createActor("admin");

    const response = await create(cookie, { ...hall, ...invalid });

    expect(response.status).toBe(400);
    expect((await response.json()).error.details[0].path).toBe(Object.keys(invalid)[0]);
    expect(await prisma.venue.count()).toBe(0);
  });

  it("returns 404 for an unknown venue", async () => {
    const { cookie } = await createActor("admin");

    expect((await update(cookie, "missing")).status).toBe(404);
    expect((await remove(cookie, "missing")).status).toBe(404);
  });

  it("returns 409 when deleting a venue that has an event", async () => {
    const { cookie } = await createActor("admin");
    const { id } = await prisma.venue.create({ data: hall });
    await addEvent(id, 10, "CANCELLED");

    const response = await remove(cookie, id);

    expect(response.status).toBe(409);
    expect((await response.json()).error.message).toContain("cannot be deleted");
    expect(await prisma.venue.count()).toBe(1);
    expect(await AuditLog.countDocuments()).toBe(0);
  });

  it("keeps capacity at least as large as upcoming events", async () => {
    const { cookie } = await createActor("admin");
    const { id } = await prisma.venue.create({ data: hall });
    await addEvent(id, 90, "CANCELLED");
    await addEvent(id, 90, "PUBLISHED", 2020);
    await addEvent(id, 60);

    expect((await update(cookie, id, { ...hall, capacity: 59 })).status).toBe(409);
    expect((await update(cookie, id, { ...hall, capacity: 60 })).status).toBe(200);
  });
});
