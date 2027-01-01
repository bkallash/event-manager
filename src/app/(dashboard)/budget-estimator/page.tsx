import { Group, Stack } from "@mantine/core";
import { IconHistory } from "@tabler/icons-react";
import type { Metadata } from "next";
import { LinkButton } from "@/components/LinkButton";
import { budgetService, venueService } from "@/core/container";
import { requireRole } from "@/lib/session";
import { BudgetEstimator } from "./BudgetEstimator";

export const metadata: Metadata = { title: "Budget Estimator" };

export default async function BudgetEstimatorPage() {
  const actor = await requireRole("organizer", "admin");
  const [venues, events] = await Promise.all([venueService.options(), budgetService.eventOptions(actor)]);

  return (
    <Stack>
      <Group justify="flex-end">
        <LinkButton href="/budget-estimator/quotations" icon={<IconHistory size={18} aria-hidden />}>
          Saved quotations
        </LinkButton>
      </Group>
      <BudgetEstimator venues={venues} events={events} />
    </Stack>
  );
}
