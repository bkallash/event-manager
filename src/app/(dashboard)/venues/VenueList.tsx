"use client";

import { Badge, Card, Group, NativeSelect, Stack, Text } from "@mantine/core";
import { IconBuilding, IconTrees } from "@tabler/icons-react";
import { DataTable, type Column } from "@/components/DataTable";
import { SearchInput } from "@/components/SearchInput";
import type { Venue } from "@/core/interfaces/IVenueRepo";
import { useListParams } from "@/hooks/useListParams";
import type { ListResult } from "@/lib/schemas/list";
import type { VenueListQuery } from "@/lib/schemas/venue";

const columns: Column<Venue>[] = [
  { key: "name", header: "Name", sortable: true, render: (venue) => <Text fw={600} size="sm">{venue.name}</Text> },
  { key: "location", header: "Location", sortable: true, render: (venue) => venue.location },
  { key: "capacity", header: "Capacity", sortable: true, render: (venue) => venue.capacity },
  { key: "hourlyRate", header: "Hourly rate", sortable: true, render: (venue) => `$${venue.hourlyRate}/hr` },
  {
    key: "environment",
    header: "Environment",
    render: ({ isOutdoor }) => (
      <Badge
        variant="light"
        color={isOutdoor ? "orange" : "petrol"}
        leftSection={isOutdoor ? <IconTrees size={12} aria-hidden /> : <IconBuilding size={12} aria-hidden />}
      >
        {isOutdoor ? "Outdoor" : "Indoor"}
      </Badge>
    ),
  },
  {
    key: "coordinates",
    header: "Coordinates",
    render: ({ lat, lng }) => (
      <Text size="xs" ff="monospace" c="dimmed">
        {lat.toFixed(4)}, {lng.toFixed(4)}
      </Text>
    ),
  },
];

export function VenueList({ items, total, query }: ListResult<Venue> & { query: VenueListQuery }) {
  const { setParams, pending } = useListParams();

  return (
    <Stack>
      <Card>
        <Group align="flex-end">
          <SearchInput
            label="Search by name"
            value={query.q}
            onSearch={(q) => setParams({ q })}
            flex="1 1 220px"
            maw={360}
          />
          <NativeSelect
            label="Environment"
            data={[
              { value: "", label: "Indoor and outdoor" },
              { value: "indoor", label: "Indoor" },
              { value: "outdoor", label: "Outdoor" },
            ]}
            value={query.environment ?? ""}
            onChange={(event) => setParams({ environment: event.currentTarget.value })}
          />
        </Group>
      </Card>
      <DataTable
        label="Venues"
        columns={columns}
        rows={items}
        total={total}
        query={query}
        onChange={setParams}
        pending={pending}
        emptyMessage="No venues found."
      />
    </Stack>
  );
}
