"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Card, NativeSelect, SimpleGrid, Stack, TextInput, Title } from "@mantine/core";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import type { EventOption } from "@/core/interfaces/IEventRepo";
import type { VenueOption } from "@/core/interfaces/IVenueRepo";
import { callApi } from "@/lib/callApi";
import {
  budgetFormSchema,
  type BudgetFormValues,
  type BudgetInput,
  type BudgetResult,
  CATERING_RATES,
} from "@/lib/schemas/budget";
import { showFormError } from "@/lib/showFormError";
import { BudgetResults } from "./BudgetResults";
import { SaveQuotation } from "./SaveQuotation";

const tiers = Object.entries(CATERING_RATES).map(([value, rate]) => ({
  value,
  label: `${value[0]}${value.slice(1).toLowerCase()} ($${rate} per person)`,
}));

export function BudgetEstimator({ venues, events }: { venues: VenueOption[]; events: EventOption[] }) {
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<BudgetFormValues, unknown, BudgetInput>({
    resolver: zodResolver(budgetFormSchema),
    defaultValues: { venueId: "", cateringTier: "NONE", discountRate: "0", targetMargin: "20", ticketPrice: "" },
  });
  const [estimate, setEstimate] = useState<{ input: BudgetInput; result: BudgetResult; capacity: number }>();
  const venueId = useWatch({ control, name: "venueId" });
  const venue = venues.find(({ id }) => id === venueId);

  async function calculate(input: BudgetInput) {
    try {
      const result = await callApi<BudgetResult>("POST", "/api/budget/estimate", input);
      setEstimate({ input, result, capacity: venues.find(({ id }) => id === input.venueId)!.capacity });
    } catch (error) {
      showFormError(error, setError);
    }
  }

  const decimal = (name: "durationHours" | "discountRate" | "targetMargin" | "ticketPrice") => ({
    inputMode: "decimal" as const,
    error: errors[name]?.message,
    ...register(name),
  });

  return (
    <SimpleGrid cols={{ base: 1, md: 2 }} style={{ alignItems: "start" }}>
      <Card>
        <form method="post" onSubmit={handleSubmit(calculate)} onChange={() => setEstimate(undefined)} noValidate>
          <Stack>
            <Title order={2} size="h4">
              Event details
            </Title>
            <NativeSelect
              label="Venue"
              required
              data={[{ value: "", label: "Choose a venue" }, ...venues.map(({ id, name }) => ({ value: id, label: name }))]}
              description={venue && `$${venue.hourlyRate} per hour, capacity ${venue.capacity}`}
              error={errors.venueId?.message}
              {...register("venueId")}
            />
            <TextInput label="Duration (hours)" required {...decimal("durationHours")} />
            <TextInput
              type="number"
              inputMode="numeric"
              min={1}
              max={venue?.capacity}
              label="Expected attendees"
              required
              error={errors.expectedAttendees?.message}
              {...register("expectedAttendees", { valueAsNumber: true })}
            />
            <NativeSelect label="Catering" data={tiers} error={errors.cateringTier?.message} {...register("cateringTier")} />
            <TextInput label="Discount (%)" required {...decimal("discountRate")} />
            <TextInput label="Target margin (%)" required {...decimal("targetMargin")} />
            <TextInput
              label="Ticket price (USD, optional)"
              description="Leave empty to use the recommended price"
              {...decimal("ticketPrice")}
            />
            <Button type="submit" color="orange" loading={isSubmitting}>
              Calculate
            </Button>
          </Stack>
        </form>
      </Card>
      <Card aria-live="polite">
        <Stack>
          <Title order={2} size="h4">
            Estimate
          </Title>
          <BudgetResults estimate={estimate} />
          {estimate && <SaveQuotation input={estimate.input} events={events} />}
        </Stack>
      </Card>
    </SimpleGrid>
  );
}
