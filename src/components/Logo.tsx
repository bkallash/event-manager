import { Group, Text } from "@mantine/core";

export function Logo() {
  return (
    <Group gap="xs" wrap="nowrap">
      <svg width="32" height="32" viewBox="0 0 32 32" fill="none" strokeWidth="3" aria-hidden>
        <rect x="3" y="3" width="18" height="18" rx="5" stroke="var(--mantine-primary-color-light-color)" />
        <rect x="11" y="11" width="18" height="18" rx="5" stroke="var(--mantine-primary-color-light-color)" />
        <rect x="13" y="13" width="6" height="6" rx="1" fill="var(--mantine-color-orange-6)" />
      </svg>
      <Text ff="heading" fz="xl">
        <Text span inherit fw={700}>
          CampusEvent
        </Text>
        Hub
      </Text>
    </Group>
  );
}
