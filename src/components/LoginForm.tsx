"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { PasswordInput, TextInput } from "@mantine/core";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { AuthForm, passwordToggle, tooManyAttempts } from "@/components/AuthForm";
import { authClient } from "@/lib/authClient";
import { type LoginInput, loginSchema } from "@/lib/schemas/login";

const failures: Record<number, string> = {
  401: "Email or password is incorrect.",
  429: tooManyAttempts,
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
    <AuthForm
      title="Welcome back"
      description="Sign in to access your campus workspace."
      error={errors.root?.message}
      submitLabel="Sign in"
      loading={isSubmitting || isSubmitSuccessful}
      onSubmit={handleSubmit(signIn)}
      alternative={{ question: "New to CampusEventHub?", label: "Create an account", href: "/sign-up" }}
    >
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
        visibilityToggleButtonProps={passwordToggle}
        error={errors.password?.message}
        {...register("password")}
      />
    </AuthForm>
  );
}
