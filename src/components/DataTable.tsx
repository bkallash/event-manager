"use client";

import { Box, Card, Group, LoadingOverlay, NativeSelect, Pagination, Table, Text, UnstyledButton } from "@mantine/core";
import { IconArrowDown, IconArrowsSort, IconArrowUp } from "@tabler/icons-react";
import type { SetListParams } from "@/hooks/useListParams";
import { PAGE_SIZES } from "@/lib/schemas/list";

export type Column<Row> = {
  key: string;
  header: string;
  render: (row: Row) => React.ReactNode;
  sortable?: boolean;
};

type Props<Row> = {
  label: string;
  columns: Column<Row>[];
  rows: Row[];
  total: number;
  query: { page: number; pageSize: number; sort: string; order: "asc" | "desc" };
  onChange: SetListParams;
  pending: boolean;
  emptyMessage: string;
};

export function DataTable<Row extends { id: string }>({
  label,
  columns,
  rows,
  total,
  query: { page, pageSize, sort, order },
  onChange,
  pending,
  emptyMessage,
}: Props<Row>) {
  const first = rows.length ? (page - 1) * pageSize + 1 : 0;
  const last = rows.length ? first + rows.length - 1 : 0;

  function header({ key, header, sortable }: Column<Row>) {
    if (!sortable) return <Table.Th key={key}>{header}</Table.Th>;
    const active = sort === key;
    const Icon = !active ? IconArrowsSort : order === "asc" ? IconArrowUp : IconArrowDown;
    return (
      <Table.Th key={key} aria-sort={active ? (order === "asc" ? "ascending" : "descending") : undefined}>
        <UnstyledButton
          fz="sm"
          fw={700}
          onClick={() => onChange({ sort: key, order: active && order === "asc" ? "desc" : "asc" })}
        >
          <Group gap={4} wrap="nowrap">
            {header}
            <Icon size={14} aria-hidden />
          </Group>
        </UnstyledButton>
      </Table.Th>
    );
  }

  return (
    <Card padding={0}>
      <Box pos="relative" aria-busy={pending}>
        <LoadingOverlay visible={pending} />
        <Table.ScrollContainer type="native" minWidth={720} role="region" aria-label={label} tabIndex={0}>
          <Table verticalSpacing="md" horizontalSpacing="lg" highlightOnHover>
            <Table.Thead>
              <Table.Tr>{columns.map(header)}</Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {rows.map((row) => (
                <Table.Tr key={row.id}>
                  {columns.map(({ key, render }) => (
                    <Table.Td key={key}>{render(row)}</Table.Td>
                  ))}
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
        {rows.length === 0 && (
          <Text c="dimmed" ta="center" py="xl" px="md">
            {emptyMessage}
          </Text>
        )}
      </Box>
      <Group justify="space-between" px="lg" py="md">
        <Text size="sm" c="dimmed" role="status">
          Showing {first}-{last} of {total}
        </Text>
        <Group gap="md">
          <NativeSelect
            size="xs"
            aria-label="Rows per page"
            data={PAGE_SIZES.map((size) => ({ value: String(size), label: `${size} per page` }))}
            value={pageSize}
            onChange={(event) => onChange({ pageSize: event.currentTarget.value })}
          />
          <Pagination
            size="sm"
            siblings={0}
            total={Math.ceil(total / pageSize)}
            value={page}
            onChange={(next) => onChange({ page: next })}
            getItemProps={(item) => ({ "aria-label": `Page ${item}` })}
            getControlProps={(control) => ({ "aria-label": `${control} page` })}
          />
        </Group>
      </Group>
    </Card>
  );
}
