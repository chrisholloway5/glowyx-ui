"use client";

import { ThemeMenu, ThemeProvider, ThemeScope, useTheme } from "glowyx-ui";

function Page() {
  const { mode, resolvedMode, setMode } = useTheme();
  return (
    <ThemeScope
      mode={resolvedMode}
      className="flex w-full max-w-md items-center justify-between gap-4 rounded-lg border border-border p-4"
    >
      <p className="text-muted-foreground text-sm">
        Light and Dark stay as they are. System goes along with your device.
      </p>
      <ThemeMenu value={mode} onValueChange={setMode} variant="outline" />
    </ThemeScope>
  );
}

export default function ThemeToggleMenu() {
  return (
    // applyTo is for this example alone: round your app, the provider changes the whole page.
    <ThemeProvider applyTo="none" storageKey="example-theme-menu">
      <Page />
    </ThemeProvider>
  );
}
