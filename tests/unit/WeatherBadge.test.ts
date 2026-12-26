import { MantineProvider } from "@mantine/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { WeatherBadge } from "@/components/WeatherBadge";
import type { Forecast } from "@/core/interfaces/IWeatherService";

const render = (forecast: Forecast) =>
  renderToStaticMarkup(
    createElement(MantineProvider, null, createElement(WeatherBadge, { forecast })),
  ).replace(/<style[\s\S]*?<\/style>/g, "");

describe("WeatherBadge", () => {
  it.each<[Forecast, string]>([
    [
      { status: "forecast", temperature: 20.4, rainProbability: 30 },
      "Forecast: 20°C, 30% chance of rain",
    ],
    [{ status: "tooEarly" }, "Forecast available 16 days before the event"],
    [{ status: "unavailable" }, "Weather unavailable"],
  ])("shows the text for %j", (forecast, text) => {
    expect(render(forecast)).toContain(text);
  });

  it("shows nothing for a past event", () => {
    expect(render({ status: "past" })).toBe("");
  });
});
