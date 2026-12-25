import { Card, Container, SimpleGrid, Stack, Text, ThemeIcon, Title } from "@mantine/core";
import { IconCalendarEvent, IconTicket, IconWallet } from "@tabler/icons-react";
import { Logo } from "@/components/Logo";

const features = [
  {
    icon: IconCalendarEvent,
    title: "Events and venues",
    text: "Publish campus events and book venues without clashes.",
  },
  {
    icon: IconTicket,
    title: "Registrations",
    text: "Register for events, with a fair waitlist when seats run out.",
  },
  {
    icon: IconWallet,
    title: "Budgets",
    text: "Estimate costs, ticket prices and break-even before you commit.",
  },
];

export default function HomePage() {
  return (
    <Container size="lg" py="xl">
      <Stack gap="xl">
        <header>
          <Logo />
        </header>
        <main>
          <Stack gap="xl">
            <Card bg="petrol.6" c="white" radius="xl" p="xl">
              <Stack gap="sm" py="xl">
                <Title order={1}>Bringing Campus Events Together</Title>
                <Text size="lg" maw={560}>
                  Coordinate venues, manage live registrations, and estimate event budgets in one
                  campus workspace.
                </Text>
              </Stack>
            </Card>
            <SimpleGrid cols={{ base: 1, sm: 3 }}>
              {features.map(({ icon: Icon, title, text }) => (
                <Card key={title} withBorder shadow="sm" radius="lg" p="lg">
                  <Stack gap="sm">
                    <ThemeIcon size={44} radius="xl" color="orange">
                      <Icon aria-hidden />
                    </ThemeIcon>
                    <Title order={2} size="h4">
                      {title}
                    </Title>
                    <Text>{text}</Text>
                  </Stack>
                </Card>
              ))}
            </SimpleGrid>
          </Stack>
        </main>
      </Stack>
    </Container>
  );
}
