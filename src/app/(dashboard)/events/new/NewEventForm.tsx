"use client";

import { useRouter } from "next/navigation";
import { EventForm } from "@/components/EventForm";
import type { VenueOption } from "@/core/interfaces/IVenueRepo";
import { callApi } from "@/lib/callApi";
import { notifySuccess } from "@/lib/notify";
import type { EventInput } from "@/lib/schemas/event";

export function NewEventForm({ venues }: { venues: VenueOption[] }) {
  const router = useRouter();

  async function create(event: EventInput) {
    await callApi("POST", "/api/events", event);
    notifySuccess(event.status === "DRAFT" ? "Draft saved" : "Event published");
    router.push("/events");
  }

  return <EventForm venues={venues} onSave={create} />;
}
