import { describe, expect, it } from "vitest";
import { parsePageParams } from "@/lib/schemas/list";
import { venueListSchema } from "@/lib/schemas/venue";

const defaults = { q: "", page: 1, pageSize: 10, sort: "name", order: "asc" };

describe("list query", () => {
  it("fills in defaults", () => {
    expect(venueListSchema.parse({})).toEqual(defaults);
  });

  it("reads every parameter", () => {
    expect(
      venueListSchema.parse({ q: " hall ", page: "3", pageSize: "25", sort: "capacity", order: "desc", environment: "outdoor" }),
    ).toEqual({ q: "hall", page: 3, pageSize: 25, sort: "capacity", order: "desc", environment: "outdoor" });
  });

  it.each([
    { page: "0" },
    { page: "1.5" },
    { page: "1e20" },
    { pageSize: "20" },
    { sort: "lat" },
    { order: "up" },
    { environment: "roof" },
    { q: "a".repeat(101) },
    { q: "\0" },
  ])("rejects %o strictly and falls back on a page", (params) => {
    expect(venueListSchema.safeParse(params).success).toBe(false);
    expect(parsePageParams(venueListSchema, params)).toEqual(defaults);
  });

  it.each([
    [{}, 25],
    [{ pageSize: "50" }, 50],
    [{ pageSize: "10" }, 10],
    [{ pageSize: "20" }, 25],
    [{ page: "x" }, 25],
  ])("uses the saved page size for %o unless the URL sets a valid one", (params, pageSize) => {
    expect(parsePageParams(venueListSchema, params, { pageSize: 25 }).pageSize).toBe(pageSize);
  });

  it("keeps the valid parameters next to invalid ones", () => {
    expect(parsePageParams(venueListSchema, { q: "hall", page: "x", sort: ["name", "capacity"] })).toEqual({
      ...defaults,
      q: "hall",
    });
  });
});
