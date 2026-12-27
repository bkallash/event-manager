import { execSync } from "node:child_process";
import mongoose from "mongoose";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { venueService } from "@/core/container";
import { prisma } from "@/lib/prisma";
import { venueListSchema } from "@/lib/schemas/venue";
import { resetDatabases } from "./helpers";

function venue(name: string, capacity: number, isOutdoor = false, hourlyRate = "50") {
  return { name, location: "Campus", capacity, hourlyRate, lat: 0, lng: 0, isOutdoor };
}

async function list(params: Record<string, string> = {}) {
  const { items, total } = await venueService.list(venueListSchema.parse(params));
  return { names: items.map((item) => item.name), items, total };
}

beforeAll(() => {
  execSync("npx prisma migrate deploy");
}, 60_000);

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
