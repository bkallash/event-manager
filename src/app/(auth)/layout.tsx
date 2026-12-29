import { Stack, Text } from "@mantine/core";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Logo } from "@/components/Logo";
import { getActor } from "@/lib/session";
import classes from "./layout.module.css";

export default async function AuthLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  if (await getActor(await headers())) redirect("/dashboard");
  return (
    <div className={classes.page}>
      <div className={classes.split}>
        <aside className={classes.brand}>
          <Stack gap="sm">
            <Text ff="heading" fz="2rem" fw={700} lh={1.3}>
              Bringing Campus Events Together
            </Text>
            <Text>
              Coordinate venues, manage live registrations, and estimate event budgets in one campus
              workspace.
            </Text>
          </Stack>
        </aside>
        <main className={classes.form}>
          <Stack gap="xl">
            <Logo />
            {children}
          </Stack>
        </main>
      </div>
    </div>
  );
}
