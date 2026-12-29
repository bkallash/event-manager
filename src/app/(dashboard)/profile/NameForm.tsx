"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Stack, TextInput } from "@mantine/core";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { callApi } from "@/lib/callApi";
import { notifySuccess } from "@/lib/notify";
import { type ProfileInput, profileSchema } from "@/lib/schemas/profile";
import { showFormError } from "@/lib/showFormError";

export function NameForm({ name, email }: { name: string; email: string }) {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ProfileInput>({ resolver: zodResolver(profileSchema), defaultValues: { name } });

  async function save(input: ProfileInput) {
    try {
      await callApi("PATCH", "/api/profile", input);
      notifySuccess("Name saved");
      router.refresh();
    } catch (error) {
      showFormError(error, setError);
    }
  }

  return (
    <form method="post" onSubmit={handleSubmit(save)} noValidate>
      <Stack>
        <TextInput label="Name" autoComplete="name" error={errors.name?.message} {...register("name")} />
        <TextInput label="Email" description="Your email cannot be changed." value={email} readOnly />
        <Button type="submit" loading={isSubmitting} style={{ alignSelf: "flex-end" }}>
          Save name
        </Button>
      </Stack>
    </form>
  );
}
