"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Alert, Button, PasswordInput, Stack, Text, TextInput, Title } from "@mantine/core";
import { IconAlertCircle, IconArrowRight } from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { authClient } from "@/lib/authClient";
import { type LoginInput, loginSchema } from "@/lib/schemas/login";

const failures: Record<number, string> = {
  401: "Email or password is incorrect.",
  429: "Too many attempts. Wait a few seconds and try again.",
};

export function LoginForm() {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isSubmitSuccessful },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  async function signIn(input: LoginInput) {
    const { error } = await authClient.signIn
      .email(input)
      .catch(() => ({ error: { status: 0 } }));
    if (error) {
      setError("root", { message: failures[error.status] ?? "Could not sign in. Try again." });
    } else {
      router.replace("/dashboard");
    }
  }

  return (
    <form method="post" onSubmit={handleSubmit(signIn)} noValidate>
      <Stack>
        <div>
          <Title order={1} size="h2">
            Welcome back
          </Title>
          <Text c="dimmed">Sign in to access your campus workspace.</Text>
        </div>
        {errors.root && (
          <Alert color="red" role="alert" icon={<IconAlertCircle aria-hidden />}>
            {errors.root.message}
          </Alert>
        )}
        <TextInput
          label="Email"
          type="email"
          autoComplete="username"
          placeholder="you@example.com"
          error={errors.email?.message}
          {...register("email")}
        />
        <PasswordInput
          label="Password"
          autoComplete="current-password"
          visibilityToggleButtonProps={{ "aria-label": "Show password", tabIndex: 0 }}
          error={errors.password?.message}
          {...register("password")}
        />
        <Button
          type="submit"
          color="orange"
          size="md"
          rightSection={<IconArrowRight size={18} aria-hidden />}
          loading={isSubmitting || isSubmitSuccessful}
        >
          Sign in
        </Button>
      </Stack>
    </form>
  );
}
