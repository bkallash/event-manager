export type Forecast =
  | { status: "forecast"; temperature: number; rainProbability: number }
  | { status: "tooEarly" }
  | { status: "past" }
  | { status: "unavailable" };

export interface IWeatherService {
  getForecast(query: { lat: number; lng: number; date: Date }): Promise<Forecast>;
}
