"use client";

import { createContext, useContext } from "react";
import type { Preferences } from "@/lib/schemas/preferences";

export const PreferencesContext = createContext<{
  preferences: Preferences;
  updatePreferences: (changes: Partial<Preferences>) => Promise<void>;
} | null>(null);

export function usePreferences() {
  const context = useContext(PreferencesContext);
  if (!context) throw new Error("usePreferences needs a PreferencesProvider");
  return context;
}
