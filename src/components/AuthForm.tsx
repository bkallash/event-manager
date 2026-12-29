import { Alert, Anchor, Button, Stack, Text, Title } from "@mantine/core";
import { IconAlertCircle, IconArrowRight } from "@tabler/icons-react";
import Link from "next/link";

export const tooManyAttempts = "Too many attempts. Wait a few seconds and try again.";

export const passwordToggle = { "aria-label": "Show password", tabIndex: 0 };

export function AuthForm({
  title,
  description,
  error,
  submitLabel,
  loading,
  onSubmit,
  alternative,
  children,
}: {
  title: string;
  description: string;
  error?: string;
  submitLabel: string;
  loading: boolean;
  onSubmit: React.SubmitEventHandler<HTMLFormElement>;
  alternative: { question: string; label: string; href: string };
  children: React.ReactNode;
}) {
  return (
    <form method="post" onSubmit={onSubmit} noValidate>
      <Stack>
        <div>
          <Title order={1} size="h2">
            {title}
          </Title>
          <Text c="dimmed">{description}</Text>
        </div>
        {error && (
          <Alert color="red" role="alert" icon={<IconAlertCircle aria-hidden />}>
            {error}
          </Alert>
        )}
        {children}
        <Button
          type="submit"
          color="orange"
          size="md"
          rightSection={<IconArrowRight size={18} aria-hidden />}
          loading={loading}
        >
          {submitLabel}
        </Button>
        <Text size="sm">
          {alternative.question}{" "}
          <Anchor component={Link} href={alternative.href} inherit fw={600} underline="always">
            {alternative.label}
          </Anchor>
        </Text>
      </Stack>
    </form>
  );
}
