"use client";

import { AppShell as Shell, Burger, Drawer, Group, Stack, Title, UnstyledButton } from "@mantine/core";
import { useDisclosure, useMediaQuery } from "@mantine/hooks";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/Logo";
import { isActive, navigation } from "@/lib/navigation";
import classes from "./AppShell.module.css";

function NavLinks({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <nav aria-label="Main">
      <Stack gap={4}>
        {navigation.map(({ label, href, icon: Icon }) => (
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

export function AppShell({ children }: { children: React.ReactNode }) {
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
          <NavLinks pathname={pathname} />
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
        </Group>
      </Shell.Header>
      <Drawer
        opened={opened && !desktop}
        onClose={close}
        title={<Logo />}
        size={288}
        closeButtonProps={{ "aria-label": "Close navigation" }}
      >
        <NavLinks pathname={pathname} onNavigate={close} />
      </Drawer>
      <Shell.Main>{children}</Shell.Main>
    </Shell>
  );
}
