"use client";

import { type MantineColorSchemeManager, MantineProvider } from "@mantine/core";
import type { Preferences } from "@/lib/schemas/preferences";
import { theme } from "@/lib/theme";

const serverDecides: MantineColorSchemeManager = {
  get: (scheme) => scheme,
  set: () => {},
  subscribe: () => {},
  unsubscribe: () => {},
  clear: () => {},
};

export function ThemeProvider({ scheme, children }: { scheme: Preferences["theme"]; children: React.ReactNode }) {
  return (
    <MantineProvider theme={theme} defaultColorScheme={scheme} colorSchemeManager={serverDecides}>
      {children}
    </MantineProvider>
  );
}
