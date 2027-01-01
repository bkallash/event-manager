"use client";

import { Anchor, Group } from "@mantine/core";
import { IconArrowLeft } from "@tabler/icons-react";
import Link from "next/link";

export function BackToEvents() {
  return (
    <Anchor component={Link} href="/events" size="sm" w="fit-content">
      <Group gap={6}>
        <IconArrowLeft size={16} aria-hidden />
        Back to events
      </Group>
    </Anchor>
  );
}
