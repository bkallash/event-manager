import { Group, Text, ThemeIcon } from "@mantine/core";
import { IconCalendarClock, IconCloudOff, IconSun, IconUmbrella } from "@tabler/icons-react";
import type { Forecast } from "@/core/interfaces/IWeatherService";

function contentFor(forecast: Exclude<Forecast, { status: "past" }>) {
  switch (forecast.status) {
    case "forecast": {
      const { temperature, rainProbability } = forecast;
      return {
        icon: rainProbability >= 50 ? IconUmbrella : IconSun,
        color: "orange",
        text: `Forecast: ${Math.round(temperature)}°C, ${rainProbability}% chance of rain`,
      };
    }
    case "tooEarly":
      return {
        icon: IconCalendarClock,
        color: "petrol",
        text: "Forecast available 16 days before the event",
      };
    case "unavailable":
      return { icon: IconCloudOff, color: "gray", text: "Weather unavailable" };
  }
}

export function WeatherBadge({ forecast }: { forecast: Forecast }) {
  if (forecast.status === "past") return null;
  const { icon: Icon, color, text } = contentFor(forecast);
  return (
    <Group gap="xs" wrap="nowrap">
      <ThemeIcon variant="light" color={color} radius="xl">
        <Icon size={18} aria-hidden />
      </ThemeIcon>
      <Text size="sm" fw={600}>
        {text}
      </Text>
    </Group>
  );
}
