"use client";

import { Button, Toggle, ToggleGroup } from "glowyx-ui";
import { flushSync } from "react-dom";
import { chipClass } from "../chosen";
import {
  resetHomeSettings,
  setHomeSettings,
  useChanged,
  useHasOwn,
  useHomeSettings,
} from "./home-theme";

const corners = [
  ["0", "Square"],
  ["0.5", "Soft"],
  ["1", "Round"],
] as const;

/** The corners of the whole page, whatever its colours are. */
export function Corners() {
  const settings = useHomeSettings();
  return (
    <div data-needs-script="" className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <span id="corners" className="font-medium text-sm">
        Corners
      </span>
      <ToggleGroup
        aria-labelledby="corners"
        variant="outline"
        size="sm"
        value={[String(settings.radius)]}
        // Pressing the chosen one again would leave none chosen.
        onValueChange={([radius]) => {
          if (radius !== undefined)
            setHomeSettings({ ...settings, radius: Number(radius) }).catch(() => {});
        }}
      >
        {corners.map(([value, name]) => (
          <Toggle key={value} value={value} className={chipClass}>
            {name}
          </Toggle>
        ))}
      </ToggleGroup>
    </div>
  );
}

/** There only when there is something to go back from. `onBack` says that it is done. */
export function BackToStart({ onBack }: { onBack: () => void }) {
  const changed = useChanged();
  const own = useHasOwn();
  if (!changed) return null;
  return (
    <Button
      variant="link"
      className="h-auto p-0 text-base text-foreground underline"
      onClick={() => {
        // At once, so that the pressed corner below is the one that is back.
        flushSync(resetHomeSettings);
        // The button went with what it undid, so the focus moves on to the corners. A theme of the
        // visitor's own may have others than these three.
        const group = document.querySelector("[aria-labelledby=corners]");
        const next = group?.querySelector<HTMLElement>("[data-pressed]");
        (next ?? group?.querySelector("button"))?.focus({ preventScroll: true });
        onBack();
      }}
    >
      {own ? "Back to your theme" : "Back to cobalt"}
    </Button>
  );
}
