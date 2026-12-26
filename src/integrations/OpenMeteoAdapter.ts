import { z } from "zod";
import type { Forecast, IWeatherService } from "@/core/interfaces/IWeatherService";

const DAY_MS = 24 * 60 * 60 * 1000;
const DAYS_AHEAD = 15;

const gazaDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Gaza",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const utcDay = (time: number) => new Date(time).toISOString().slice(0, 10);

const responseSchema = z.object({
  daily: z.object({
    temperature_2m_max: z.tuple([z.number()]),
    precipitation_probability_max: z.tuple([z.number()]),
  }),
});

export class OpenMeteoAdapter implements IWeatherService {
  constructor(private readonly baseUrl: string) {}

  async getForecast({ lat, lng, date }: { lat: number; lng: number; date: Date }): Promise<Forecast> {
    const day = gazaDay.format(date);
    if (day < gazaDay.format(new Date())) return { status: "past" };
    if (day > utcDay(Date.now() + DAYS_AHEAD * DAY_MS)) return { status: "tooEarly" };

    const url = new URL("/v1/forecast", this.baseUrl);
    url.search = new URLSearchParams({
      latitude: String(lat),
      longitude: String(lng),
      daily: "temperature_2m_max,precipitation_probability_max",
      timezone: "auto",
      start_date: day,
      end_date: day,
    }).toString();

    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(3000),
        next: { revalidate: 3600 },
      });
      if (!response.ok) return { status: "unavailable" };
      const { daily } = responseSchema.parse(await response.json());
      return {
        status: "forecast",
        temperature: daily.temperature_2m_max[0],
        rainProbability: daily.precipitation_probability_max[0],
      };
    } catch {
      return { status: "unavailable" };
    }
  }
}
