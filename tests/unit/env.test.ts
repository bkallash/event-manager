import { describe, expect, it } from "vitest";
import { getEnv } from "@/lib/env";

const valid = {
  DATABASE_URL: "postgresql://localhost/app",
  MONGODB_URI: "mongodb://localhost/app",
  OPEN_METEO_BASE_URL: "https://api.example.com",
};

describe("getEnv", () => {
  it("returns valid variables", () => {
    expect(getEnv(valid)).toEqual(valid);
  });

  it.each([
    ["DATABASE_URL", undefined],
    ["MONGODB_URI", ""],
    ["OPEN_METEO_BASE_URL", "not a url"],
  ])("names %s when it is %j", (name, value) => {
    expect(() => getEnv({ ...valid, [name]: value })).toThrow(name);
  });
});
