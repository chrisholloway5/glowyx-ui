"use client";

import { Button, ThemeProvider, ThemeScope, useTheme } from "glowyx-ui";
import { type ReactNode, useState } from "react";

function Page({ title, children }: { title: string; children: ReactNode }) {
  const { resolvedMode, forcedMode, setMode } = useTheme();
  return (
    <ThemeScope
      mode={resolvedMode}
      className="flex w-full max-w-sm flex-col items-start gap-4 rounded-lg border border-border p-6"
    >
      <p className="font-semibold text-lg">{title}</p>
      <div className="flex flex-wrap gap-2">
        {children}
        <Button
          variant="outline"
          disabled={forcedMode !== undefined}
          aria-pressed={resolvedMode && resolvedMode === "dark"}
          onClick={() => setMode(resolvedMode === "dark" ? "light" : "dark")}
        >
          Dark mode
        </Button>
      </div>
      <p className="text-muted-foreground text-sm">
        {forcedMode ? "The cinema is always dark." : "Every other page is as you like it."}
      </p>
    </ThemeScope>
  );
}

export default function ThemeProviderForced() {
  const [inCinema, setInCinema] = useState(false);
  return (
    <ThemeProvider applyTo="none" storage="none" defaultMode="light">
      {inCinema ? (
        <ThemeProvider forcedMode="dark">
          <Page title="Cinema">
            <Button onClick={() => setInCinema(false)}>Back to the programme</Button>
          </Page>
        </ThemeProvider>
      ) : (
        <Page title="Programme">
          <Button onClick={() => setInCinema(true)}>Open the cinema</Button>
        </Page>
      )}
    </ThemeProvider>
  );
}
