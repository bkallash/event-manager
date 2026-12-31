"use client";

import { useRouter } from "next/navigation";
import { EventForm } from "@/components/EventForm";
import type { VenueOption } from "@/core/interfaces/IVenueRepo";
import { callApi } from "@/lib/callApi";
import { notifySuccess } from "@/lib/notify";
import type { EventFormValues, EventInput } from "@/lib/schemas/event";

type Props = { id: string; venues: VenueOption[]; defaultValues: EventFormValues };

export function EditEventForm({ id, venues, defaultValues }: Props) {
  const router = useRouter();

  async function update(event: EventInput) {
    await callApi("PATCH", `/api/events/${id}`, event);
    notifySuccess("Event saved");
    router.push("/events");
  }

  return <EventForm venues={venues} defaultValues={defaultValues} editing onSave={update} />;
}
