import { Card, Stack, Text, ThemeIcon } from "@mantine/core";
import { IconTools } from "@tabler/icons-react";

export function ModulePlaceholder() {
  return (
    <Card>
      <Stack align="center" gap="sm" py={48}>
        <ThemeIcon size={48} radius="xl" variant="light">
          <IconTools aria-hidden />
        </ThemeIcon>
        <Text c="dimmed">This page is coming soon.</Text>
      </Stack>
    </Card>
  );
}
