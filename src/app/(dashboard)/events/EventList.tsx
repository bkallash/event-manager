"use client";

import { ActionIcon, Anchor, Badge, Button, Card, Group, NativeSelect, Stack, Text } from "@mantine/core";
import { IconBan, IconCircleCheck, IconHistory, IconPencil, IconPlus, IconTrash } from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmModal } from "@/components/ConfirmModal";
import { DataTable, type Column } from "@/components/DataTable";
import { SearchInput } from "@/components/SearchInput";
import type { Role } from "@/core/actor";
import type { EventSummary } from "@/core/interfaces/IEventRepo";
import { useListParams } from "@/hooks/useListParams";
import { callApi } from "@/lib/callApi";
import { formatGaza } from "@/lib/gazaTime";
import { notifyError, notifySuccess } from "@/lib/notify";
import { EVENT_CATEGORIES, EVENT_STATUSES, type EventListQuery } from "@/lib/schemas/event";
import type { ListResult } from "@/lib/schemas/list";

type Row = EventSummary & { past: boolean; canManage: boolean };

const statuses = {
  DRAFT: { label: "Draft", color: "gray", Icon: IconPencil },
  PUBLISHED: { label: "Published", color: "teal", Icon: IconCircleCheck },
  CANCELLED: { label: "Cancelled", color: "red", Icon: IconBan },
};

const columns: Column<Row>[] = [
  {
    key: "title",
    header: "Event",
    render: (event) => (
      <>
        <Anchor component={Link} href={`/events/${event.id}`} fw={600} size="sm">
          {event.title}
        </Anchor>
        <Text size="xs" c="dimmed">
          {event.category}
        </Text>
      </>
    ),
  },
  { key: "startAt", header: "Date (Gaza time)", sortable: true, render: (event) => formatGaza(event.startAt) },
  { key: "venue", header: "Venue", render: (event) => event.venueName },
  { key: "capacity", header: "Capacity", sortable: true, render: (event) => `${event.confirmed} / ${event.capacity}` },
  {
    key: "status",
    header: "Status",
    render: ({ status, past }) => {
      const { label, color, Icon } = statuses[status];
      return (
        <Group gap={4}>
          <Badge variant="light" color={color} leftSection={<Icon size={12} aria-hidden />}>
            {label}
          </Badge>
          {past && (
            <Badge variant="outline" color="gray" leftSection={<IconHistory size={12} aria-hidden />}>
              Past
            </Badge>
          )}
        </Group>
      );
    },
  },
];

const removals = {
  cancel: {
    title: "Cancel event",
    message: (title: string) => `Cancel ${title}? Its venue slot is freed and this cannot be undone.`,
    confirmLabel: "Cancel event",
    cancelLabel: "Keep event",
    done: "Event cancelled",
  },
  delete: {
    title: "Delete event",
    message: (title: string) => `Delete ${title}? This cannot be undone.`,
    confirmLabel: "Delete",
    cancelLabel: "Cancel",
    done: "Event deleted",
  },
};

type Removal = { opened: boolean; kind: keyof typeof removals; event?: Row };

type Props = ListResult<Row> & { query: EventListQuery; role: Role };

export function EventList({ items, total, query, role }: Props) {
  const { setParams, pending } = useListParams();
  const router = useRouter();
  const [removal, setRemoval] = useState<Removal>({ opened: false, kind: "cancel" });
  const [removing, setRemoving] = useState(false);
  const closeRemoval = () => setRemoval((state) => ({ ...state, opened: false }));
  const dialog = removals[removal.kind];

  async function remove(id: string) {
    setRemoving(true);
    const deleting = removal.kind === "delete";
    try {
      if (deleting) await callApi("DELETE", `/api/events/${id}`);
      else await callApi("PATCH", `/api/events/${id}`, { status: "CANCELLED" });
      notifySuccess(dialog.done);
      if (deleting && items.length === 1 && query.page > 1) setParams({ page: query.page - 1 });
      else router.refresh();
    } catch (error) {
      notifyError(error instanceof Error ? error.message : "Something went wrong");
    }
    setRemoving(false);
    closeRemoval();
  }

  const actions: Column<Row> = {
    key: "actions",
    header: "Actions",
    render: (event) =>
      event.canManage && (
        <Group gap="xs" wrap="nowrap">
          {event.status !== "CANCELLED" && (
            <>
              <ActionIcon
                component={Link}
                href={`/events/${event.id}/edit`}
                variant="light"
                size="lg"
                aria-label={`Edit ${event.title}`}
                title="Edit"
              >
                <IconPencil size={18} aria-hidden />
              </ActionIcon>
              <ActionIcon
                variant="light"
                color="orange"
                size="lg"
                aria-label={`Cancel ${event.title}`}
                title="Cancel event"
                onClick={() => setRemoval({ opened: true, kind: "cancel", event })}
              >
                <IconBan size={18} aria-hidden />
              </ActionIcon>
            </>
          )}
          <ActionIcon
            variant="light"
            color="red"
            size="lg"
            aria-label={`Delete ${event.title}`}
            title="Delete"
            onClick={() => setRemoval({ opened: true, kind: "delete", event })}
          >
            <IconTrash size={18} aria-hidden />
          </ActionIcon>
        </Group>
      ),
  };

  return (
    <Stack>
      <Card>
        <Group align="flex-end">
          <SearchInput
            label="Search by title"
            value={query.q}
            onSearch={(q) => setParams({ q })}
            flex="1 1 220px"
            maw={360}
          />
          <NativeSelect
            label="Category"
            data={[{ value: "", label: "All categories" }, ...EVENT_CATEGORIES]}
            value={query.category ?? ""}
            onChange={(event) => setParams({ category: event.currentTarget.value })}
          />
          {role !== "attendee" && (
            <>
              <NativeSelect
                label="Status"
                data={[
                  { value: "", label: "All statuses" },
                  ...EVENT_STATUSES.map((value) => ({ value, label: statuses[value].label })),
                ]}
                value={query.status ?? ""}
                onChange={(event) => setParams({ status: event.currentTarget.value })}
              />
              <Button
                component={Link}
                href="/events/new"
                ml="auto"
                color="orange"
                leftSection={<IconPlus size={18} aria-hidden />}
              >
                New event
              </Button>
            </>
          )}
        </Group>
      </Card>
      <DataTable
        label="Events"
        columns={items.some((event) => event.canManage) ? [...columns, actions] : columns}
        rows={items}
        total={total}
        query={query}
        onChange={setParams}
        pending={pending}
        emptyMessage="No events found."
      />
      <ConfirmModal
        opened={removal.opened}
        title={dialog.title}
        message={dialog.message(removal.event?.title ?? "")}
        confirmLabel={dialog.confirmLabel}
        cancelLabel={dialog.cancelLabel}
        loading={removing}
        onConfirm={() => remove(removal.event!.id)}
        onClose={closeRemoval}
      />
    </Stack>
  );
}
