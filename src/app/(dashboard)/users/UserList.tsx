"use client";

import { ActionIcon, Badge, Card, Group, NativeSelect, Stack, Text } from "@mantine/core";
import { IconUserCog } from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmModal } from "@/components/ConfirmModal";
import { DataTable, type Column } from "@/components/DataTable";
import { SearchInput } from "@/components/SearchInput";
import { type Role, roles } from "@/core/actor";
import type { User } from "@/core/interfaces/IUserRepo";
import { useListParams } from "@/hooks/useListParams";
import { callApi } from "@/lib/callApi";
import { notifyError, notifySuccess } from "@/lib/notify";
import type { ListResult } from "@/lib/schemas/list";
import type { UserListQuery } from "@/lib/schemas/user";

const roleLabels: Record<Role, string> = { admin: "Admin", organizer: "Organizer", attendee: "Attendee" };
const roleColors: Record<Role, string> = { admin: "orange", organizer: "petrol", attendee: "gray" };
const roleOptions = roles.map((value) => ({ value, label: roleLabels[value] }));

const columns: Column<User>[] = [
  { key: "name", header: "Name", sortable: true, render: (user) => <Text fw={600} size="sm">{user.name}</Text> },
  { key: "email", header: "Email", sortable: true, render: (user) => user.email },
  {
    key: "role",
    header: "Role",
    sortable: true,
    render: ({ role }) => (
      <Badge variant="light" color={roleColors[role]}>
        {roleLabels[role]}
      </Badge>
    ),
  },
  {
    key: "createdAt",
    header: "Registered",
    sortable: true,
    render: ({ createdAt }) => createdAt.toLocaleDateString("en-CA", { timeZone: "Asia/Gaza" }),
  },
];

type Props = ListResult<User> & { query: UserListQuery; actorId: string };

export function UserList({ items, total, query, actorId }: Props) {
  const { setParams, pending } = useListParams();
  const router = useRouter();
  const [change, setChange] = useState<{ opened: boolean; user?: User; role?: Role }>({ opened: false });
  const [saving, setSaving] = useState(false);
  const close = () => setChange((state) => ({ ...state, opened: false }));

  async function save(user: User, role: Role) {
    if (role === user.role) return close();
    setSaving(true);
    try {
      await callApi("PATCH", `/api/users/${user.id}`, { role });
      notifySuccess("Role changed");
      if (query.role && items.length === 1 && query.page > 1) setParams({ page: query.page - 1 });
      else router.refresh();
    } catch (error) {
      notifyError(error instanceof Error ? error.message : "Something went wrong");
    }
    setSaving(false);
    close();
  }

  const actions: Column<User> = {
    key: "actions",
    header: "Actions",
    render: (user) =>
      user.id === actorId ? (
        <Text size="sm" c="dimmed">
          Your account
        </Text>
      ) : (
        <ActionIcon
          variant="light"
          size="lg"
          aria-label={`Change role of ${user.name}`}
          title="Change role"
          onClick={() => setChange({ opened: true, user, role: user.role })}
        >
          <IconUserCog size={18} aria-hidden />
        </ActionIcon>
      ),
  };

  return (
    <Stack>
      <Card>
        <Group align="flex-end">
          <SearchInput
            label="Search by name or email"
            value={query.q}
            onSearch={(q) => setParams({ q })}
            flex="1 1 220px"
            maw={360}
          />
          <NativeSelect
            label="Role"
            data={[{ value: "", label: "All roles" }, ...roleOptions]}
            value={query.role ?? ""}
            onChange={(event) => setParams({ role: event.currentTarget.value })}
          />
        </Group>
      </Card>
      <DataTable
        label="Users"
        columns={[...columns, actions]}
        rows={items}
        total={total}
        query={query}
        onChange={setParams}
        pending={pending}
        emptyMessage="No users found."
      />
      <ConfirmModal
        opened={change.opened}
        title="Change role"
        message={
          <NativeSelect
            label={`New role for ${change.user?.name}`}
            description="It applies on their next request."
            data={roleOptions}
            value={change.role}
            onChange={(event) => {
              const role = event.currentTarget.value as Role;
              setChange((state) => ({ ...state, role }));
            }}
          />
        }
        confirmLabel="Change role"
        color="petrol"
        loading={saving}
        onConfirm={() => save(change.user!, change.role!)}
        onClose={close}
      />
    </Stack>
  );
}
