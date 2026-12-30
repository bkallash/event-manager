"use client";

import { Badge, Box, Card, Group, NativeSelect, Stack, Text } from "@mantine/core";
import { DataTable, type Column } from "@/components/DataTable";
import type { StoredAuditEntry } from "@/core/interfaces/IAuditRepo";
import { useListParams } from "@/hooks/useListParams";
import type { ActivityLogListQuery } from "@/lib/schemas/activityLog";

type Row = StoredAuditEntry & { actorName: string; time: string };

function Value({ value }: { value: unknown }): React.ReactNode {
  if (Array.isArray(value) && value.every((item) => typeof item !== "object")) return value.join(", ") || "none";
  if (value === null || typeof value !== "object") return String(value);
  const entries = Object.entries(value);
  if (entries.length === 0) return "none";
  return entries.map(([key, item]) => (
    <div key={key}>
      <Text inherit span fw={700}>
        {key}:
      </Text>{" "}
      {item !== null && typeof item === "object" ? (
        <Box pl="sm">
          <Value value={item} />
        </Box>
      ) : (
        String(item)
      )}
    </div>
  ));
}

const columns: Column<Row>[] = [
  { key: "time", header: "Time", sortable: true, render: (row) => row.time },
  { key: "actor", header: "Actor", render: (row) => <Text fw={600} size="sm">{row.actorName}</Text> },
  { key: "role", header: "Role", render: (row) => <Text size="sm" tt="capitalize">{row.actorRole}</Text> },
  {
    key: "action",
    header: "Action",
    render: (row) => (
      <Badge variant="light" miw="max-content">
        {row.action}
      </Badge>
    ),
  },
  {
    key: "entity",
    header: "Entity",
    render: (row) => (
      <>
        <Text size="sm" tt="capitalize">
          {row.entityType}
        </Text>
        <Text size="xs" ff="monospace" c="dimmed">
          {row.entityId}
        </Text>
      </>
    ),
  },
  {
    key: "metadata",
    header: "Metadata",
    render: (row) => (
      <Box fz="xs" miw={200} maw={360} style={{ overflowWrap: "anywhere" }}>
        <Value value={row.metadata ?? {}} />
      </Box>
    ),
  },
];

function options(all: string, values: string[], selected?: string) {
  const listed = selected && !values.includes(selected) ? [...values, selected] : values;
  return [{ value: "", label: all }, ...listed.map((value) => ({ value, label: value }))];
}

type Props = {
  rows: Row[];
  total: number;
  query: ActivityLogListQuery;
  actions: string[];
  entityTypes: string[];
};

export function ActivityLogList({ rows, total, query, actions, entityTypes }: Props) {
  const { setParams, pending } = useListParams();

  return (
    <Stack>
      <Card>
        <Group>
          <NativeSelect
            label="Action"
            data={options("All actions", actions, query.action)}
            value={query.action ?? ""}
            onChange={(event) => setParams({ action: event.currentTarget.value })}
          />
          <NativeSelect
            label="Entity type"
            data={options("All entity types", entityTypes, query.entityType)}
            value={query.entityType ?? ""}
            onChange={(event) => setParams({ entityType: event.currentTarget.value })}
          />
        </Group>
      </Card>
      <DataTable
        label="Activity logs"
        columns={columns}
        rows={rows}
        total={total}
        query={query}
        onChange={setParams}
        pending={pending}
        emptyMessage="No activity found."
      />
    </Stack>
  );
}
