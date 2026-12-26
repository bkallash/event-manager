import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OpenMeteoAdapter } from "@/integrations/OpenMeteoAdapter";

const adapter = new OpenMeteoAdapter("https://weather.example.com");
const fakeFetch = vi.fn<typeof fetch>();

const reply = (body: unknown, status = 200) =>
  fakeFetch.mockResolvedValue(new Response(JSON.stringify(body), { status }));

const forecastFor = (date: string) =>
  adapter.getForecast({ lat: 31.5, lng: 34.46, date: new Date(date) });

const good = { daily: { temperature_2m_max: [20.4], precipitation_probability_max: [30] } };

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-06-10T09:00:00Z"));
  vi.stubGlobal("fetch", fakeFetch);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  fakeFetch.mockReset();
});

describe("OpenMeteoAdapter", () => {
  it("returns the forecast for a near date and caches it for an hour", async () => {
    reply(good);

    expect(await forecastFor("2026-06-12T15:00:00Z")).toEqual({
      status: "forecast",
      temperature: 20.4,
      rainProbability: 30,
    });

    const [url, init] = fakeFetch.mock.calls[0];
    expect(String(url)).toBe(
      "https://weather.example.com/v1/forecast?latitude=31.5&longitude=34.46" +
        "&daily=temperature_2m_max%2Cprecipitation_probability_max&timezone=auto" +
        "&start_date=2026-06-12&end_date=2026-06-12",
    );
    expect(init?.next).toEqual({ revalidate: 3600 });
  });

  it.each(["2026-06-10T05:00:00Z", "2026-06-25T12:00:00Z"])("asks for %s", async (date) => {
    reply(good);
    expect((await forecastFor(date)).status).toBe("forecast");
  });

  it.each([
    ["2026-06-26T09:00:00Z", "tooEarly"],
    ["2026-09-01T09:00:00Z", "tooEarly"],
    ["2026-06-09T09:00:00Z", "past"],
    ["2025-06-12T09:00:00Z", "past"],
  ])("sends no request for %s", async (date, status) => {
    expect(await forecastFor(date)).toEqual({ status });
    expect(fakeFetch).not.toHaveBeenCalled();
  });

  it("uses the Asia/Gaza calendar day", async () => {
    reply(good);
    vi.setSystemTime(new Date("2026-06-10T22:00:00Z"));

    expect(await forecastFor("2026-06-10T09:00:00Z")).toEqual({ status: "past" });
    await forecastFor("2026-06-12T22:00:00Z");

    expect(String(fakeFetch.mock.calls[0][0])).toContain("start_date=2026-06-13");
  });

  it("stays inside the window while Gaza is a day ahead of UTC", async () => {
    vi.setSystemTime(new Date("2026-06-10T22:00:00Z"));

    expect(await forecastFor("2026-06-26T09:00:00Z")).toEqual({ status: "tooEarly" });
    expect(fakeFetch).not.toHaveBeenCalled();
  });

  it("gives up after 3 seconds", async () => {
    fakeFetch.mockImplementation(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
        }),
    );
    const started = performance.now();

    expect(await forecastFor("2026-06-12T09:00:00Z")).toEqual({ status: "unavailable" });
    expect(performance.now() - started).toBeGreaterThanOrEqual(2900);
  });

  it("is unavailable on an error response", async () => {
    reply({ error: true, reason: "Daily API request limit exceeded" }, 429);
    expect(await forecastFor("2026-06-12T09:00:00Z")).toEqual({ status: "unavailable" });
  });

  it("is unavailable when the network fails", async () => {
    fakeFetch.mockRejectedValue(new TypeError("fetch failed"));
    expect(await forecastFor("2026-06-12T09:00:00Z")).toEqual({ status: "unavailable" });
  });

  it.each([
    {},
    { daily: { temperature_2m_max: [], precipitation_probability_max: [] } },
    { daily: { temperature_2m_max: [20], precipitation_probability_max: [null] } },
  ])("is unavailable for the malformed body %j", async (body) => {
    reply(body);
    expect(await forecastFor("2026-06-12T09:00:00Z")).toEqual({ status: "unavailable" });
  });
});
