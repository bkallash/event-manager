import { describe, expect, it } from "vitest";
import { eventFormSchema, eventSchema } from "@/lib/schemas/event";

const event = {
  title: "  Robotics night ",
  description: "Build a robot",
  category: "Workshop",
  venueId: "hall",
  startAt: "2099-07-01T10:00",
  endAt: "2099-07-01T12:00",
  capacity: 20,
  status: "DRAFT",
};

const issues = (changes: Record<string, unknown>) =>
  eventFormSchema.safeParse({ ...event, ...changes }).error?.issues.map(({ path }) => path.join("."));

describe("event schema", () => {
  it("reads form times as Gaza time and trims text", () => {
    const parsed = eventFormSchema.parse(event);

    expect(parsed.title).toBe("Robotics night");
    expect(parsed.startAt).toEqual(new Date(`2099-07-01T10:00:00+03:00`));
    expect(eventSchema.parse(JSON.parse(JSON.stringify(parsed)))).toEqual(parsed);
  });

  it("reports every empty field", () => {
    const empty = { title: "", description: "", category: "", venueId: "", startAt: "", endAt: "", capacity: NaN };

    expect(issues(empty)).toEqual(Object.keys(empty));
  });

  it("requires the end after a start in the future", () => {
    expect(issues({ endAt: event.startAt })).toEqual(["endAt"]);
    expect(issues({ startAt: "2020-01-01T10:00" })).toEqual(["startAt"]);
  });

  it("requires an offset in API timestamps", () => {
    expect(eventSchema.safeParse(event).success).toBe(false);
  });
});
