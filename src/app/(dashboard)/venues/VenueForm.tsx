"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Checkbox, Group, SimpleGrid, Stack, TextInput } from "@mantine/core";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import type { Venue } from "@/core/interfaces/IVenueRepo";
import { callApi } from "@/lib/callApi";
import { notifySuccess } from "@/lib/notify";
import { type VenueInput, venueSchema } from "@/lib/schemas/venue";
import { showFormError } from "@/lib/showFormError";

export function VenueForm({ venue, onClose }: { venue?: Venue; onClose: () => void }) {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<VenueInput>({
    resolver: zodResolver(venueSchema),
    defaultValues: venue ?? { isOutdoor: false },
  });

  async function save(input: VenueInput) {
    try {
      if (venue) await callApi("PATCH", `/api/venues/${venue.id}`, input);
      else await callApi("POST", "/api/venues", input);
    } catch (error) {
      showFormError(error, setError);
      return;
    }
    notifySuccess(venue ? "Venue updated" : "Venue added");
    onClose();
    router.refresh();
  }

  const number = (name: "capacity" | "lat" | "lng") => ({
    type: "number",
    error: errors[name]?.message,
    ...register(name, { valueAsNumber: true }),
  });

  return (
    <form method="post" onSubmit={handleSubmit(save)} noValidate>
      <Stack>
        <TextInput label="Name" data-autofocus error={errors.name?.message} {...register("name")} />
        <TextInput label="Location" error={errors.location?.message} {...register("location")} />
        <SimpleGrid cols={{ base: 1, xs: 2 }}>
          <TextInput label="Capacity" {...number("capacity")} />
          <TextInput
            label="Hourly rate (USD)"
            inputMode="decimal"
            error={errors.hourlyRate?.message}
            {...register("hourlyRate")}
          />
          <TextInput label="Latitude" step="any" {...number("lat")} />
          <TextInput label="Longitude" step="any" {...number("lng")} />
        </SimpleGrid>
        <Checkbox label="Outdoor venue" {...register("isOutdoor")} />
        <Group justify="flex-end">
          <Button variant="default" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={isSubmitting}>
            {venue ? "Save changes" : "Add venue"}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
