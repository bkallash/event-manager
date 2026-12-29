"use client";

import {
  AppShell as Shell,
  Avatar,
  Badge,
  Box,
  Burger,
  Drawer,
  Group,
  Stack,
  Text,
  Title,
  UnstyledButton,
} from "@mantine/core";
import { useDisclosure, useMediaQuery } from "@mantine/hooks";
import { IconLogout } from "@tabler/icons-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/Logo";
import type { Actor, Role } from "@/core/actor";
import { authClient } from "@/lib/authClient";
import { isActive, navigation, navigationFor } from "@/lib/navigation";
import { notifyError } from "@/lib/notify";
import classes from "./AppShell.module.css";

function NavLinks({
  role,
  pathname,
  onNavigate,
}: {
  role: Role;
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Main">
      <Stack gap={4}>
        {navigationFor(role).map(({ label, href, icon: Icon }) => (
          <UnstyledButton
            key={href}
            component={Link}
            href={href}
            className={classes.link}
            aria-current={isActive(pathname, href) ? "page" : undefined}
            onClick={onNavigate}
          >
            <span className={classes.icon}>
              <Icon size={20} stroke={1.75} aria-hidden />
            </span>
            {label}
          </UnstyledButton>
        ))}
      </Stack>
    </nav>
  );
}

function UserDetails({ actor }: { actor: Actor }) {
  return (
    <Box miw={0}>
      <Text size="sm" fw={600} truncate>
        {actor.name}
      </Text>
      <Badge variant="light">{actor.role}</Badge>
    </Box>
  );
}

async function signOut() {
  const { error } = await authClient.signOut().catch(() => ({ error: true }));
  if (error) {
    notifyError("Could not sign out. Try again.");
  } else {
    window.location.replace("/login");
  }
}

function SignOutButton() {
  return (
    <UnstyledButton className={classes.link} w="100%" onClick={signOut}>
      <span className={classes.icon}>
        <IconLogout size={20} stroke={1.75} aria-hidden />
      </span>
      Sign out
    </UnstyledButton>
  );
}

export function AppShell({ actor, children }: { actor: Actor; children: React.ReactNode }) {
  const pathname = usePathname();
  const [opened, { open, close }] = useDisclosure();
  const desktop = useMediaQuery("(min-width: 48em)");
  const title = navigation.find(({ href }) => isActive(pathname, href))?.label;

  return (
    <Shell
      layout="alt"
      header={{ height: 64 }}
      navbar={{ width: 256, breakpoint: "sm", collapsed: { mobile: true } }}
      padding={{ base: "md", sm: "xl" }}
    >
      <Shell.Navbar visibleFrom="sm">
        <Group h={64} px="lg" className={classes.brand}>
          <Logo />
        </Group>
        <Shell.Section p="sm" grow style={{ overflowY: "auto" }}>
          <NavLinks role={actor.role} pathname={pathname} />
        </Shell.Section>
        <Shell.Section p="sm" className={classes.footer}>
          <SignOutButton />
        </Shell.Section>
      </Shell.Navbar>
      <Shell.Header>
        <Group h="100%" px={{ base: "md", sm: "xl" }} wrap="nowrap">
          <Burger
            hiddenFrom="sm"
            size="sm"
            opened={opened}
            onClick={open}
            aria-label="Open navigation"
            aria-expanded={opened}
          />
          <Title order={1} size="h3">
            {title}
          </Title>
          <Group ml="auto" gap="xs" wrap="nowrap" miw={0}>
            <Avatar name={actor.name} color="orange" variant="filled" aria-hidden />
            <Box visibleFrom="sm" miw={0} maw={200}>
              <UserDetails actor={actor} />
            </Box>
          </Group>
        </Group>
      </Shell.Header>
      <Drawer
        opened={opened && !desktop}
        onClose={close}
        title={<Logo />}
        size={288}
        closeButtonProps={{ "aria-label": "Close navigation" }}
      >
        <Stack>
          <NavLinks role={actor.role} pathname={pathname} onNavigate={close} />
          <Stack gap="xs" pt="sm" className={classes.footer}>
            <UserDetails actor={actor} />
            <SignOutButton />
          </Stack>
        </Stack>
      </Drawer>
      <Shell.Main>{children}</Shell.Main>
    </Shell>
  );
}
