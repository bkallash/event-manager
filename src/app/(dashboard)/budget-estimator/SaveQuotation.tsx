"use client";

import { Button, NativeSelect, Stack } from "@mantine/core";
import { IconDeviceFloppy } from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { EventOption } from "@/core/interfaces/IEventRepo";
import { ApiError, callApi } from "@/lib/callApi";
import { notifyError, notifySuccess } from "@/lib/notify";
import type { BudgetInput } from "@/lib/schemas/budget";

export function SaveQuotation({ input, events }: { input: BudgetInput; events: EventOption[] }) {
  const router = useRouter();
  const [eventId, setEventId] = useState("");
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    setError(undefined);
    try {
      const body = { ...input, save: true, eventId: eventId || undefined };
      const { id } = await callApi<{ id: string }>("POST", "/api/budget/estimate", body);
      notifySuccess("Quotation saved");
      router.push(`/budget-estimator/quotations/${id}`);
    } catch (failure) {
      const field = failure instanceof ApiError && failure.details.find(({ path }) => path === "eventId");
      if (field) setError(field.message);
      else notifyError(failure instanceof Error ? failure.message : "Something went wrong");
      setSaving(false);
    }
  }

  return (
    <Stack>
      <NativeSelect
        label="Link to event (optional)"
        data={[{ value: "", label: "No event" }, ...events.map(({ id, title }) => ({ value: id, label: title }))]}
        value={eventId}
        onChange={(event) => setEventId(event.currentTarget.value)}
        error={error}
      />
      <Button color="orange" leftSection={<IconDeviceFloppy size={18} aria-hidden />} loading={saving} onClick={save}>
        Save quotation
      </Button>
    </Stack>
  );
}
