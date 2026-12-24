"use client";

import { ThemeProvider, ThemeScope, Toggle, ToggleGroup, useTheme } from "glowyx-ui";
import { Monitor, Moon, Sun } from "lucide-react";
import type { ReactNode } from "react";

const modes = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const;

/** Round your whole app, `ThemeProvider` needs neither `applyTo` nor this: it changes the page itself. */
function Preview({ children }: { children: ReactNode }) {
  const { resolvedMode } = useTheme();
  return (
    <ThemeScope
      mode={resolvedMode}
      className="flex w-full max-w-sm flex-col items-start gap-4 rounded-lg border border-border p-6"
    >
      {children}
    </ThemeScope>
  );
}

function ModeChoice() {
  const { mode, setMode } = useTheme();
  return (
    <ToggleGroup
      aria-label="Colour mode"
      value={mode ? [mode] : []}
      onValueChange={([next]) => {
        const chosen = modes.find(({ value }) => value === next);
        if (chosen) setMode(chosen.value);
      }}
    >
      {modes.map(({ value, label, icon: Icon }) => (
        <Toggle key={value} value={value}>
          <Icon aria-hidden="true" />
          {label}
        </Toggle>
      ))}
    </ToggleGroup>
  );
}

export default function ThemeProviderBasic() {
  return (
    <ThemeProvider applyTo="none" storageKey="example-mode">
      <Preview>
        <ModeChoice />
        <p className="text-muted-foreground text-sm">
          Your choice is still there after a reload, and in your other tabs.
        </p>
      </Preview>
    </ThemeProvider>
  );
}
