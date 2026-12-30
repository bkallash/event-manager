import { describe, expect, it } from "vitest";
import { formatGaza, fromGazaInput, toGazaInput } from "@/lib/gazaTime";

const utc = (value: string) => fromGazaInput(value)?.toISOString();

describe("Gaza time", () => {
  it.each([
    ["2025-01-15T12:00", "2025-01-15T10:00:00.000Z"],
    ["2025-07-15T12:00", "2025-07-15T09:00:00.000Z"],
    ["2025-07-15T00:00", "2025-07-14T21:00:00.000Z"],
    ["2025-04-12T01:59", "2025-04-11T23:59:00.000Z"],
    ["2025-04-12T03:00", "2025-04-12T00:00:00.000Z"],
    ["2025-10-25T02:00", "2025-10-25T00:00:00.000Z"],
  ])("converts %s both ways", (wall, instant) => {
    expect(utc(wall)).toBe(instant);
    expect(toGazaInput(new Date(instant))).toBe(wall);
  });

  it("takes the first of a repeated hour", () => {
    expect(utc("2025-10-25T01:30")).toBe("2025-10-24T22:30:00.000Z");
  });

  it.each(["2025-04-12T02:30", "2025-02-30T10:00", "", "nonsense"])("rejects %j", (wall) => {
    expect(fromGazaInput(wall)).toBeUndefined();
  });

  it("formats in Gaza time", () => {
    expect(formatGaza(new Date("2027-01-05T22:30:00Z"))).toMatch(/6 January 2027 at 00:30/);
  });
});
