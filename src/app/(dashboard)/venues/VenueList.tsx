"use client";

import { ActionIcon, Badge, Button, Card, Group, Modal, NativeSelect, Stack, Text } from "@mantine/core";
import { IconBuilding, IconPencil, IconPlus, IconTrash, IconTrees } from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmModal } from "@/components/ConfirmModal";
import { DataTable, type Column } from "@/components/DataTable";
import { SearchInput } from "@/components/SearchInput";
import type { Venue } from "@/core/interfaces/IVenueRepo";
import { useListParams } from "@/hooks/useListParams";
import { callApi } from "@/lib/callApi";
import { notifyError, notifySuccess } from "@/lib/notify";
import type { ListResult } from "@/lib/schemas/list";
import type { VenueListQuery } from "@/lib/schemas/venue";
import { VenueForm } from "./VenueForm";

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

type Props = ListResult<Venue> & { query: VenueListQuery; canManage: boolean };

export function VenueList({ items, total, query, canManage }: Props) {
  const { setParams, pending } = useListParams();
  const router = useRouter();
  const [form, setForm] = useState<{ opened: boolean; venue?: Venue }>({ opened: false });
  const [removal, setRemoval] = useState<{ opened: boolean; venue?: Venue }>({ opened: false });
  const [deleting, setDeleting] = useState(false);
  const closeForm = () => setForm((state) => ({ ...state, opened: false }));
  const closeRemoval = () => setRemoval((state) => ({ ...state, opened: false }));

  async function remove(venue: Venue) {
    setDeleting(true);
    try {
      await callApi("DELETE", `/api/venues/${venue.id}`);
      notifySuccess("Venue deleted");
      if (items.length === 1 && query.page > 1) setParams({ page: query.page - 1 });
      else router.refresh();
    } catch (error) {
      notifyError(error instanceof Error ? error.message : "Something went wrong");
    }
    setDeleting(false);
    closeRemoval();
  }

  const actions: Column<Venue> = {
    key: "actions",
    header: "Actions",
    render: (venue) => (
      <Group gap="xs" wrap="nowrap">
        <ActionIcon
          variant="light"
          size="lg"
          aria-label={`Edit ${venue.name}`}
          title="Edit"
          onClick={() => setForm({ opened: true, venue })}
        >
          <IconPencil size={18} aria-hidden />
        </ActionIcon>
        <ActionIcon
          variant="light"
          color="red"
          size="lg"
          aria-label={`Delete ${venue.name}`}
          title="Delete"
          onClick={() => setRemoval({ opened: true, venue })}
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
          {canManage && (
            <Button
              ml="auto"
              color="orange"
              leftSection={<IconPlus size={18} aria-hidden />}
              onClick={() => setForm({ opened: true })}
            >
              Add venue
            </Button>
          )}
        </Group>
      </Card>
      <DataTable
        label="Venues"
        columns={canManage ? [...columns, actions] : columns}
        rows={items}
        total={total}
        query={query}
        onChange={setParams}
        pending={pending}
        emptyMessage="No venues found."
      />
      {canManage && (
        <>
          <Modal
            opened={form.opened}
            onClose={closeForm}
            title={form.venue ? "Edit venue" : "Add venue"}
            closeButtonProps={{ "aria-label": "Close" }}
          >
            <VenueForm venue={form.venue} onClose={closeForm} />
          </Modal>
          <ConfirmModal
            opened={removal.opened}
            title="Delete venue"
            message={`Delete ${removal.venue?.name}? This cannot be undone.`}
            confirmLabel="Delete"
            loading={deleting}
            onConfirm={() => remove(removal.venue!)}
            onClose={closeRemoval}
          />
        </>
      )}
    </Stack>
  );
}
