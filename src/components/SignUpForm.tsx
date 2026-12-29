"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { PasswordInput, TextInput } from "@mantine/core";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { AuthForm, passwordToggle, tooManyAttempts } from "@/components/AuthForm";
import { authClient } from "@/lib/authClient";
import { type SignUpInput, signUpSchema } from "@/lib/schemas/signUp";

export function SignUpForm() {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isSubmitSuccessful },
  } = useForm<SignUpInput>({ resolver: zodResolver(signUpSchema) });

  async function signUp({ name, email, password }: SignUpInput) {
    const { error } = await authClient.signUp
      .email({ name, email, password })
      .catch(() => ({ error: { status: 0, code: undefined } }));
    if (!error) {
      router.replace("/dashboard");
    } else if (error.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL") {
      setError("email", { message: "This email already has an account" }, { shouldFocus: true });
    } else {
      setError("root", {
        message: error.status === 429 ? tooManyAttempts : "Could not create the account. Try again.",
      });
    }
  }

  return (
    <AuthForm
      title="Create your account"
      description="Join to browse events and register."
      error={errors.root?.message}
      submitLabel="Create account"
      loading={isSubmitting || isSubmitSuccessful}
      onSubmit={handleSubmit(signUp)}
      alternative={{ question: "Already have an account?", label: "Sign in", href: "/login" }}
    >
      <TextInput
        label="Name"
        autoComplete="name"
        error={errors.name?.message}
        {...register("name")}
      />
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
        description="At least 8 characters"
        autoComplete="new-password"
        visibilityToggleButtonProps={passwordToggle}
        error={errors.password?.message}
        {...register("password")}
      />
      <PasswordInput
        label="Confirm password"
        autoComplete="new-password"
        visibilityToggleButtonProps={passwordToggle}
        error={errors.confirmPassword?.message}
        {...register("confirmPassword")}
      />
    </AuthForm>
  );
}
