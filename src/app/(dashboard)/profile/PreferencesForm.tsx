"use client";

import { Input, NativeSelect, SegmentedControl, Switch } from "@mantine/core";
import { usePreferences } from "@/hooks/usePreferences";
import { PAGE_SIZES } from "@/lib/schemas/list";
import type { Preferences } from "@/lib/schemas/preferences";

export function PreferencesForm() {
  const { preferences, updatePreferences } = usePreferences();

  return (
    <>
      <Input.Wrapper label="Theme" labelElement="div">
        <SegmentedControl
          display="flex"
          w="fit-content"
          aria-label="Theme"
          data={[
            { value: "light", label: "Light" },
            { value: "dark", label: "Dark" },
          ]}
          value={preferences.theme}
          onChange={(theme) => updatePreferences({ theme: theme as Preferences["theme"] })}
        />
      </Input.Wrapper>
      <NativeSelect
        label="Default page size"
        description="Rows shown per page in lists."
        data={PAGE_SIZES.map((size) => ({ value: String(size), label: `${size} rows` }))}
        value={preferences.pageSize}
        onChange={(event) =>
          updatePreferences({ pageSize: Number(event.currentTarget.value) as Preferences["pageSize"] })
        }
      />
      <Switch
        label="Email alerts"
        description="Get an email when your registrations change."
        checked={preferences.emailAlerts}
        onChange={(event) => updatePreferences({ emailAlerts: event.currentTarget.checked })}
      />
    </>
  );
}
