import { Card, Group, SimpleGrid, Stack, Text, Title } from "@mantine/core";
import { IconArrowLeft } from "@tabler/icons-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LinkButton } from "@/components/LinkButton";
import { budgetService } from "@/core/container";
import { AppError } from "@/core/errors";
import { formatGaza } from "@/lib/gazaTime";
import { requireRole } from "@/lib/session";
import { BudgetResults } from "../../BudgetResults";

export const metadata: Metadata = { title: "Saved quotation" };

const toPercent = (fraction: string) => `${+(Number(fraction) * 100).toFixed(2)}%`;

export default async function QuotationPage({ params }: PageProps<"/budget-estimator/quotations/[id]">) {
  const actor = await requireRole("organizer", "admin");
  const { id } = await params;
  const quotation = await budgetService.findById(id, actor).catch((error) => {
    if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
    throw error;
  });
  const tier = quotation.cateringTier;
  const inputs = [
    ["Saved", formatGaza(quotation.createdAt)],
    ...(actor.role === "admin" ? [["Organizer", quotation.organizerName]] : []),
    ["Event", quotation.eventTitle ?? "None"],
    ["Venue", quotation.venueName],
    ["Duration (hours)", quotation.durationHours],
    ["Expected attendees", quotation.expectedAttendees],
    ["Catering", tier[0] + tier.slice(1).toLowerCase()],
    ["Discount", toPercent(quotation.discountRate)],
    ["Target margin", toPercent(quotation.targetMargin)],
  ];

  return (
    <Stack>
      <Group>
        <LinkButton href="/budget-estimator/quotations" icon={<IconArrowLeft size={18} aria-hidden />}>
          Saved quotations
        </LinkButton>
      </Group>
      <SimpleGrid cols={{ base: 1, md: 2 }} style={{ alignItems: "start" }}>
        <Card>
          <Stack>
            <Title order={2} size="h4">
              Inputs
            </Title>
            {inputs.map(([label, value]) => (
              <Group key={label} justify="space-between" wrap="nowrap" align="flex-start">
                <Text>{label}</Text>
                <Text fw={700} ta="right" style={{ overflowWrap: "anywhere" }}>
                  {value}
                </Text>
              </Group>
            ))}
          </Stack>
        </Card>
        <Card>
          <Stack>
            <Title order={2} size="h4">
              Results
            </Title>
            <BudgetResults estimate={{ result: quotation }} />
          </Stack>
        </Card>
      </SimpleGrid>
    </Stack>
  );
}
