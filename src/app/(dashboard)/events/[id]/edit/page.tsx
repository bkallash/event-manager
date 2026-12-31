import { Stack, Title } from "@mantine/core";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { eventService, venueService } from "@/core/container";
import { AppError } from "@/core/errors";
import { toGazaInput } from "@/lib/gazaTime";
import { requireRole } from "@/lib/session";
import { EditEventForm } from "./EditEventForm";

export const metadata: Metadata = { title: "Edit event" };

export default async function EditEventPage({ params }: PageProps<"/events/[id]/edit">) {
  const actor = await requireRole("organizer", "admin");
  const { id } = await params;
  const event = await eventService.findEditable(id, actor).catch((error) => {
    if (!(error instanceof AppError)) throw error;
    if (error.code === "NOT_FOUND") notFound();
    redirect("/events");
  });
  const venues = await venueService.options();
  const { title, description, category, venueId, startAt, endAt, capacity } = event;

  return (
    <Stack maw={720} mx="auto">
      <Title order={2} size="h4">
        Edit event
      </Title>
      <EditEventForm
        id={id}
        venues={venues}
        defaultValues={{
          title,
          description,
          category,
          venueId,
          startAt: toGazaInput(startAt),
          endAt: toGazaInput(endAt),
          capacity,
          status: event.status === "DRAFT" ? "DRAFT" : "PUBLISHED",
        }}
      />
    </Stack>
  );
}
