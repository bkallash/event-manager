"use client";

import { Anchor, Group, Stack, Title } from "@mantine/core";
import { IconArrowLeft } from "@tabler/icons-react";
import Link from "next/link";
import { DataTable, type Column } from "@/components/DataTable";
import { LinkButton } from "@/components/LinkButton";
import type { Quotation } from "@/core/interfaces/IQuotationRepo";
import { useListParams } from "@/hooks/useListParams";
import type { QuotationListQuery } from "@/lib/schemas/budget";

type Row = Quotation & { saved: string };

const columns: Column<Row>[] = [
  {
    key: "createdAt",
    header: "Saved",
    sortable: true,
    render: ({ id, saved }) => (
      <Anchor component={Link} href={`/budget-estimator/quotations/${id}`} size="sm" fw={600}>
        {saved}
      </Anchor>
    ),
  },
  { key: "venue", header: "Venue", render: (row) => row.venueName },
  { key: "event", header: "Event", render: (row) => row.eventTitle ?? "None" },
  { key: "totalCost", header: "Total cost", sortable: true, render: (row) => `$${row.totalCost}` },
  {
    key: "projectedProfit",
    header: "Profit or loss",
    sortable: true,
    render: ({ projectedProfit }) =>
      projectedProfit.startsWith("-") ? `Loss $${projectedProfit.slice(1)}` : `Profit $${projectedProfit}`,
  },
];

const organizer: Column<Row> = { key: "organizer", header: "Organizer", render: (row) => row.organizerName };

type Props = { rows: Row[]; total: number; query: QuotationListQuery; showOrganizer: boolean };

export function QuotationList({ rows, total, query, showOrganizer }: Props) {
  const { setParams, pending } = useListParams();

  return (
    <Stack>
      <Group justify="space-between">
        <Title order={2} size="h4">
          Saved quotations
        </Title>
        <LinkButton href="/budget-estimator" icon={<IconArrowLeft size={18} aria-hidden />}>
          Calculator
        </LinkButton>
      </Group>
      <DataTable
        label="Saved quotations"
        columns={showOrganizer ? [...columns, organizer] : columns}
        rows={rows}
        total={total}
        query={query}
        onChange={setParams}
        pending={pending}
        emptyMessage="No saved quotations yet."
      />
    </Stack>
  );
}
