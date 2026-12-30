"use client";

import { Button } from "@mantine/core";
import { IconPlus } from "@tabler/icons-react";
import Link from "next/link";

export function NewEventButton() {
  return (
    <Button component={Link} href="/events/new" color="orange" leftSection={<IconPlus size={18} aria-hidden />}>
      New event
    </Button>
  );
}
