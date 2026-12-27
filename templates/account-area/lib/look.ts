"use client";

import { type ThemeSettings, useStableCallback, useTheme } from "glowyx-ui";
import type { Appearance } from "@/components/settings-appearance/settings-appearance-data";
import { keepFormats, useFormats } from "./formats";

const settingsOf = (look: Appearance): ThemeSettings => ({
  brand: look.brand ?? undefined,
  text: look.text,
  density: look.density,
  contrast: look.hasMoreContrast ? "more" : undefined,
  motion: look.hasLessMotion ? "none" : undefined,
});

export const isSameLook = (one: Appearance, other: Appearance) =>
  (Object.keys(one) as (keyof Appearance)[]).every((key) => one[key] === other[key]);

/** How it looks in this browser now, and the way to change it. `own` is the brand of the site. */
export function useLook(own: ThemeSettings["brand"]) {
  const { mode = "system", settings, setMode, setSettings } = useTheme();
  const { formats } = useFormats();
  const { brand = own, text = "normal", density = "normal" } = settings;
  const look: Appearance = {
    mode,
    brand: brand === own ? null : (brand ?? null),
    text,
    density: density === "cozy" ? "normal" : density,
    hasMoreContrast: settings.contrast === "more",
    hasLessMotion: settings.motion === "none",
    ...formats,
  };
  const put = useStableCallback((next: Appearance) => {
    if (next.mode !== mode) setMode(next.mode);
    setSettings(settingsOf(next));
    keepFormats(next);
  });
  return { look, put };
}
