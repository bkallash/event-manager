"use client";

import { useMantineColorScheme } from "@mantine/core";
import { useRouter } from "next/navigation";
import { useEffectEvent, useLayoutEffect, useState } from "react";
import { PreferencesContext } from "@/hooks/usePreferences";
import { callApi } from "@/lib/callApi";
import { notifyError, notifySuccess } from "@/lib/notify";
import type { Preferences } from "@/lib/schemas/preferences";

export function PreferencesProvider({ initial, children }: { initial: Preferences; children: React.ReactNode }) {
  const router = useRouter();
  const [preferences, setPreferences] = useState(initial);
  const { setColorScheme } = useMantineColorScheme();
  const applyScheme = useEffectEvent(setColorScheme);

  useLayoutEffect(() => {
    applyScheme(preferences.theme);
    return () => applyScheme("light");
  }, [preferences.theme]);

  async function updatePreferences(changes: Partial<Preferences>) {
    const previous = Object.fromEntries(
      Object.keys(changes).map((key) => [key, preferences[key as keyof Preferences]]),
    );
    setPreferences((current) => ({ ...current, ...changes }));
    try {
      await callApi("PATCH", "/api/preferences", changes);
      notifySuccess("Preferences saved");
      router.refresh();
    } catch (error) {
      setPreferences((current) => ({ ...current, ...previous }));
      notifyError(error instanceof Error ? error.message : "Something went wrong");
    }
  }

  return <PreferencesContext value={{ preferences, updatePreferences }}>{children}</PreferencesContext>;
}
