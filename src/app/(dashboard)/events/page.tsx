import { Group, Stack } from "@mantine/core";
import type { Metadata } from "next";
import { ModulePlaceholder } from "@/components/ModulePlaceholder";
import { requireSession } from "@/lib/session";
import { NewEventButton } from "./NewEventButton";

export const metadata: Metadata = { title: "Events" };

export default async function EventsPage() {
  const { role } = await requireSession();

  return (
    <Stack>
      {role !== "attendee" && (
        <Group justify="flex-end">
          <NewEventButton />
        </Group>
      )}
      <ModulePlaceholder />
    </Stack>
  );
}
