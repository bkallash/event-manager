"use client";

import { Button } from "@mantine/core";
import { IconTicket } from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { callApi } from "@/lib/callApi";
import { notifyError, notifySuccess } from "@/lib/notify";

type Result = { status: "CONFIRMED" | "WAITLISTED"; position: number | null };

export function RegisterButton({ eventId, label }: { eventId: string; label: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function register() {
    startTransition(async () => {
      try {
        const { position } = await callApi<Result>("POST", "/api/registrations", { eventId });
        notifySuccess(position ? `You are on the waitlist at position ${position}` : "Your seat is confirmed");
      } catch (error) {
        notifyError(error instanceof Error ? error.message : "Something went wrong");
      }
      startTransition(() => router.refresh());
    });
  }

  return (
    <Button onClick={register} loading={pending} leftSection={<IconTicket size={18} aria-hidden />}>
      {label}
    </Button>
  );
}
