"use client";

import { Button, Toggle, ToggleGroup } from "glowyx-ui";
import type { ReactNode } from "react";
import { toQuery } from "../../theme/settings";
import { chipClass } from "../chosen";
import { TextLink } from "../prose";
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

/** There only when there is something to go back from. */
export function BackToStart() {
  const changed = useChanged();
  const own = useHasOwn();
  if (!changed) return null;
  return (
    <Button
      variant="link"
      className="h-auto p-0 text-base text-foreground underline"
      onClick={() => {
        // The button goes with what it undoes, so the focus moves on to the corners.
        document
          .querySelector<HTMLElement>("[aria-labelledby=corners] [data-pressed]")
          ?.focus({ preventScroll: true });
        resetHomeSettings().catch(() => {});
      }}
    >
      {own ? "Back to your theme" : "Back to cobalt"}
    </Button>
  );
}

/** A link to the theme maker that takes the colour, the corners and the start along. */
export function MakerLink({ children }: { children: ReactNode }) {
  const settings = useHomeSettings();
  return (
    <TextLink
      href={`/theme/${toQuery(settings)}`}
      className="font-medium decoration-1 hover:decoration-2"
    >
      {children}
    </TextLink>
  );
}
