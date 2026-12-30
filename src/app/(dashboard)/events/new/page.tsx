import { Stack, Title } from "@mantine/core";
import type { Metadata } from "next";
import { venueService } from "@/core/container";
import { requireRole } from "@/lib/session";
import { NewEventForm } from "./NewEventForm";

export const metadata: Metadata = { title: "New event" };

export default async function NewEventPage() {
  await requireRole("organizer", "admin");
  const venues = await venueService.options();

  return (
    <Stack maw={720} mx="auto">
      <Title order={2} size="h4">
        New event
      </Title>
      <NewEventForm venues={venues} />
    </Stack>
  );
}
