import { Card, Stack, Text, ThemeIcon, Title } from "@mantine/core";
import { IconMapSearch } from "@tabler/icons-react";
import { BackToEvents } from "@/components/BackToEvents";

export default function NotFound() {
  return (
    <Card>
      <Stack align="center" gap="sm" py={48} ta="center">
        <ThemeIcon size={48} radius="xl" variant="light">
          <IconMapSearch aria-hidden />
        </ThemeIcon>
        <Title order={2} size="h4">
          Page not found
        </Title>
        <Text c="dimmed">It does not exist, or you do not have access to it.</Text>
        <BackToEvents />
      </Stack>
    </Card>
  );
}
