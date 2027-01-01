"use client";

import { Button } from "@mantine/core";
import Link from "next/link";

export function LinkButton({ href, icon, children }: { href: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <Button component={Link} href={href} variant="light" leftSection={icon}>
      {children}
    </Button>
  );
}
