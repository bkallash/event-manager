import { Badge, Card, Stack, Title } from "@mantine/core";
import type { Metadata } from "next";
import { requireSession } from "@/lib/session";
import { NameForm } from "./NameForm";
import { PreferencesForm } from "./PreferencesForm";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const { name, email, role } = await requireSession();

  return (
    <Stack maw={640}>
      <Card>
        <Stack>
          <Title order={2} size="h4">
            Account
          </Title>
          <Badge variant="light" tt="capitalize">
            {role}
          </Badge>
          <NameForm name={name} email={email} />
        </Stack>
      </Card>
      <Card>
        <Stack>
          <Title order={2} size="h4">
            Preferences
          </Title>
          <PreferencesForm />
        </Stack>
      </Card>
    </Stack>
  );
}
