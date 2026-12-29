import "@fontsource-variable/instrument-sans";
import "@fontsource-variable/red-hat-text";
import "@mantine/core/styles.css";
import "@mantine/notifications/styles.css";
import "./globals.css";

import type { Metadata } from "next";
import { mantineHtmlProps } from "@mantine/core";
import { Notifications } from "@mantine/notifications";
import { ThemeProvider } from "@/components/ThemeProvider";
import { getPreferences } from "@/lib/getPreferences";

export const metadata: Metadata = {
  title: { default: "CampusEventHub", template: "%s | CampusEventHub" },
  description: "Plan campus events, book venues and manage registrations.",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { theme: scheme } = await getPreferences();

  return (
    <html lang="en" {...mantineHtmlProps} data-mantine-color-scheme={scheme}>
      <body>
        <ThemeProvider scheme={scheme}>
          <Notifications />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
