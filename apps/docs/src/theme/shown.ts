import { defaultSettings, sameSettings, type ThemeSettings } from "./settings.ts";

/** Which theme the maker shows, and which one the visitor has kept for the whole site. */
export interface Shown {
  settings: ThemeSettings;
  kept: ThemeSettings | undefined;
  /** What is shown is kept, and so is each change to it. */
  on: boolean;
}

/** The address's theme, or else the kept one, or else ours. */
export function arrive(linked: ThemeSettings, kept: ThemeSettings | undefined): Shown {
  if (kept && (sameSettings(linked, defaultSettings) || sameSettings(linked, kept))) {
    return { settings: kept, kept, on: true };
  }
  return { settings: linked, kept, on: false };
}

export function change(now: Shown, part: Partial<ThemeSettings>): Shown {
  const settings = { ...now.settings, ...part };
  return { ...now, settings, kept: now.on ? settings : now.kept };
}

export function keep(now: Shown, on: boolean): Shown {
  return { settings: now.settings, kept: on ? now.settings : undefined, on };
}

/** Whether Reset leads back to the kept theme, and not to ours. */
export const leadsBack = ({ kept, on }: Shown): boolean => kept !== undefined && !on;

export function reset(now: Shown): Shown {
  return now.kept && leadsBack(now)
    ? { settings: now.kept, kept: now.kept, on: true }
    : { settings: defaultSettings, kept: undefined, on: false };
}
