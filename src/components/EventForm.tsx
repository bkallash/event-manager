"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Card, Group, NativeSelect, SimpleGrid, Stack, Textarea, TextInput } from "@mantine/core";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { VenueOption } from "@/core/interfaces/IVenueRepo";
import {
  EVENT_CATEGORIES,
  eventEditFormSchema,
  eventFormSchema,
  type EventFormValues,
  type EventInput,
} from "@/lib/schemas/event";
import { showFormError } from "@/lib/showFormError";

type Props = {
  venues: VenueOption[];
  defaultValues?: EventFormValues;
  editing?: boolean;
  onSave: (event: EventInput) => Promise<void>;
};

export function EventForm({ venues, defaultValues, editing, onSave }: Props) {
  const published = editing && defaultValues?.status === "PUBLISHED";
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<EventFormValues, unknown, EventInput>({
    resolver: zodResolver(editing ? eventEditFormSchema : eventFormSchema),
    defaultValues: defaultValues ?? { status: "DRAFT" },
  });
  const [saved, setSaved] = useState(false);
  const busy = isSubmitting || saved;

  async function save(event: EventInput) {
    try {
      await onSave(event);
      setSaved(true);
    } catch (error) {
      showFormError(error, setError);
    }
  }

  return (
    <Card>
      <form method="post" onSubmit={handleSubmit(save)} noValidate>
        <Stack>
          <TextInput label="Title" required error={errors.title?.message} {...register("title")} />
          <Textarea
            label="Description"
            required
            autosize
            minRows={4}
            error={errors.description?.message}
            {...register("description")}
          />
          <SimpleGrid cols={{ base: 1, sm: 2 }}>
            <NativeSelect
              label="Category"
              required
              data={[{ value: "", label: "Choose a category" }, ...EVENT_CATEGORIES]}
              error={errors.category?.message}
              {...register("category")}
            />
            <NativeSelect
              label="Venue"
              required
              data={[
                { value: "", label: "Choose a venue" },
                ...venues.map(({ id, name, capacity }) => ({ value: id, label: `${name} (capacity ${capacity})` })),
              ]}
              error={errors.venueId?.message}
              {...register("venueId")}
            />
            <TextInput
              type="datetime-local"
              label="Starts (Gaza time)"
              required
              error={errors.startAt?.message}
              {...register("startAt")}
            />
            <TextInput
              type="datetime-local"
              label="Ends (Gaza time)"
              required
              error={errors.endAt?.message}
              {...register("endAt")}
            />
            <TextInput
              type="number"
              inputMode="numeric"
              min={1}
              label="Capacity"
              required
              error={errors.capacity?.message}
              {...register("capacity", { valueAsNumber: true })}
            />
          </SimpleGrid>
          <Group justify="flex-end">
            {!published && (
              <Button type="submit" variant="default" disabled={busy} onClick={() => setValue("status", "DRAFT")}>
                Save as draft
              </Button>
            )}
            <Button type="submit" color="orange" disabled={busy} onClick={() => setValue("status", "PUBLISHED")}>
              {published ? "Save changes" : "Publish"}
            </Button>
          </Group>
        </Stack>
      </form>
    </Card>
  );
}
