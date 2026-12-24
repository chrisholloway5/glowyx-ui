"use client";

import { Input, Switch, Toggle, ToggleGroup } from "glowyx-ui";

interface Settings {
  name: string;
  weekly: boolean;
  days: string[];
}

export function SettingsForm({
  settings,
  onChange,
}: {
  /** Undefined while it loads. */
  settings: Settings | undefined;
  onChange: (change: Partial<Settings>) => void;
}) {
  return (
    <form>
      <Input
        aria-label="Name"
        value={settings?.name ?? ""}
        onChange={(event) => onChange({ name: event.target.value })}
      />
      <Switch
        aria-label="Weekly report"
        checked={settings?.weekly ?? false}
        onCheckedChange={(weekly) => onChange({ weekly })}
      />
      <ToggleGroup
        aria-label="Days"
        multiple
        value={settings?.days ?? []}
        onValueChange={(days) => onChange({ days })}
      >
        <Toggle value="mon">Monday</Toggle>
        <Toggle value="tue">Tuesday</Toggle>
      </ToggleGroup>
    </form>
  );
}
