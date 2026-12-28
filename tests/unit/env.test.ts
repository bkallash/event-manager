import { describe, expect, it } from "vitest";
import { getEnv } from "@/lib/env";

const valid = {
  DATABASE_URL: "postgresql://localhost/app",
  MONGODB_URI: "mongodb://localhost/app",
  OPEN_METEO_BASE_URL: "https://api.example.com",
  BETTER_AUTH_SECRET: "x".repeat(32),
  BETTER_AUTH_URL: "http://localhost:3000",
  GMAIL_USER: "sender@example.com",
  GMAIL_APP_PASSWORD: "not-a-real-password",
};

describe("getEnv", () => {
  it("returns valid variables", () => {
    expect(getEnv(valid)).toEqual(valid);
  });

  it("names every missing or invalid variable", () => {
    expect(() => getEnv({ ...valid, DATABASE_URL: undefined, OPEN_METEO_BASE_URL: "not a url" })).toThrow(
      "DATABASE_URL, OPEN_METEO_BASE_URL",
    );
  });
});
