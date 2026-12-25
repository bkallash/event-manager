import { describe, expect, it } from "vitest";
import { getEnv } from "@/lib/env";

describe("getEnv", () => {
  it("returns valid variables", () => {
    const env = { OPEN_METEO_BASE_URL: "https://api.example.com" };
    expect(getEnv(env)).toEqual(env);
  });

  it.each([{}, { OPEN_METEO_BASE_URL: "not a url" }])("names the variable for %j", (source) => {
    expect(() => getEnv(source)).toThrow("OPEN_METEO_BASE_URL");
  });
});
