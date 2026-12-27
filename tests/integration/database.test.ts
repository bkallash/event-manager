import { execSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { AuditLog } from "@/repositories/mongo/AuditLog";
import { MongoAuditRepo } from "@/repositories/mongo/MongoAuditRepo";

const run = randomUUID();
let organizerId: string;
let venueId: string;

beforeAll(async () => {
  execSync("npx prisma migrate deploy");
  const user = await prisma.user.create({
    data: { name: "Organizer", email: `${run}@example.com` },
  });
  const venue = await prisma.venue.create({
    data: { name: "Hall", location: "Campus", capacity: 100, hourlyRate: 50, lat: 0, lng: 0 },
  });
  organizerId = user.id;
  venueId = venue.id;
}, 60_000);

beforeEach(async () => {
  await prisma.event.deleteMany({ where: { venueId } });
});

afterAll(async () => {
  await prisma.event.deleteMany({ where: { venueId } });
  await prisma.venue.delete({ where: { id: venueId } });
  await prisma.user.delete({ where: { id: organizerId } });
  await AuditLog.deleteMany({ entityId: run });
  await prisma.$disconnect();
  await mongoose.disconnect();
});

function book(from: number, to: number, status: "DRAFT" | "CANCELLED" = "DRAFT") {
  return prisma.event.create({
    data: {
      title: "Talk",
      description: "A talk",
      category: "Seminar",
      startAt: new Date(Date.UTC(2030, 0, 1, from)),
      endAt: new Date(Date.UTC(2030, 0, 1, to)),
      capacity: 10,
      status,
      venueId,
      organizerId,
    },
  });
}

describe("venue overlap constraint", () => {
  it("rejects overlapping events at one venue", async () => {
    await book(10, 12);

    await expect(book(11, 13)).rejects.toThrow("events_no_venue_overlap");
  });

  it("accepts back-to-back events", async () => {
    await book(10, 12);

    await expect(book(12, 14)).resolves.toBeDefined();
    await expect(book(8, 10)).resolves.toBeDefined();
  });

  it("ignores cancelled events", async () => {
    await book(10, 12, "CANCELLED");
    await book(10, 12);

    await expect(book(10, 12, "CANCELLED")).resolves.toBeDefined();
  });
});

describe("audit log", () => {
  it("writes an entry with a timestamp", async () => {
    await new MongoAuditRepo().record({
      actorId: organizerId,
      actorRole: "organizer",
      action: "CREATE",
      entityType: "event",
      entityId: run,
      metadata: { title: "Talk" },
    });

    expect(await AuditLog.findOne({ entityId: run }).lean()).toMatchObject({
      action: "CREATE",
      metadata: { title: "Talk" },
      timestamp: expect.any(Date),
    });
  });
});
