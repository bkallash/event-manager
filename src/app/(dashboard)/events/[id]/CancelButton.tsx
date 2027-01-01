"use client";

import { Button } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { ConfirmModal } from "@/components/ConfirmModal";
import { callApi } from "@/lib/callApi";
import { notifyError, notifySuccess } from "@/lib/notify";

export function CancelButton({ registrationId, freesSeat }: { registrationId: string; freesSeat: boolean }) {
  const router = useRouter();
  const [opened, { open, close }] = useDisclosure(false);
  const [pending, startTransition] = useTransition();

  function cancel() {
    startTransition(async () => {
      try {
        await callApi("PATCH", `/api/registrations/${registrationId}`, { status: "CANCELLED" });
        notifySuccess("Your registration is cancelled");
      } catch (error) {
        notifyError(error instanceof Error ? error.message : "Something went wrong");
      }
      close();
      startTransition(() => router.refresh());
    });
  }

  return (
    <>
      <Button variant="default" c="red" onClick={open}>
        Cancel registration
      </Button>
      <ConfirmModal
        opened={opened}
        title="Cancel your registration?"
        message={
          freesSeat
            ? "Your seat goes to the next person on the waitlist. If you register again, you may have to wait."
            : "You give up your place. If you register again, you start at the back of the queue."
        }
        confirmLabel="Cancel registration"
        cancelLabel="Keep registration"
        loading={pending}
        onConfirm={cancel}
        onClose={close}
      />
    </>
  );
}
