"use client";

import { useSyncExternalStore } from "react";
import { type LoadedStart, themeOf } from "../../theme/make-theme";
import {
  defaultSettings,
  fromQuery,
  sameSettings,
  settingsOf,
  startOf,
  type ThemeSettings,
  toQuery,
} from "../../theme/settings";
import { loadStart } from "../../theme/theme-from";
import { keptIn, previewTheme } from "../theme/apply";
import { HOME_THEME_KEY, type KeptVisit } from "./home-script";
import { BASE_HUE, hueOf, LAST_HUE } from "./lamp-color";

/*
 * What a visitor makes of this page with the lamp, the themes and the corners: tried on here, and kept
 * for the visit. The theme that the whole site wears stays as it is, and is what the page starts from.
 */

/** What is chosen here, or `null` as long as the page wears what the site wears. */
let chosen: ThemeSettings | null = null;
/** The theme that the last settings started from, unless that is our own. */
let start: LoadedStart | undefined;
const listeners = new Set<() => void>();
const tell = () => {
  for (const listener of listeners) listener();
};

let known: { id: string | undefined; settings: ThemeSettings } | undefined;

/** The settings of the theme that the site wears. The same object until that changes. */
function worn(): ThemeSettings {
  const id = keptIn("theme")?.id;
  if (!known || known.id !== id) {
    const from = id === undefined ? undefined : startOf(id);
    known = {
      id,
      settings: id?.startsWith("custom:")
        ? fromQuery(id.slice("custom:".length))
        : from
          ? settingsOf(from)
          : defaultSettings,
    };
  }
  return known.settings;
}

const current = () => chosen ?? worn();

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

/** The colour, corners and start of what the front page wears. */
export const useHomeSettings = (): ThemeSettings =>
  useSyncExternalStore(subscribe, current, () => defaultSettings);

/** Whether the page wears something that was chosen here, and whether the site has a theme to go back to. */
export const useChanged = (): boolean =>
  useSyncExternalStore(
    subscribe,
    () => chosen !== null,
    () => false,
  );
export const useHasOwn = (): boolean =>
  useSyncExternalStore(
    subscribe,
    () => keptIn("theme") !== null,
    () => false,
  );

function keep(visit: KeptVisit | null): void {
  try {
    if (visit) sessionStorage.setItem(HOME_THEME_KEY, JSON.stringify(visit));
    else sessionStorage.removeItem(HOME_THEME_KEY);
  } catch {
    // Storage is blocked: it holds until the page is left.
  }
}

/** Where a brand stands on the lamp, 0 to 1. */
const placeOf = (brand: string) => hueOfBrand(brand) / LAST_HUE;

export const hueOfBrand = (brand: string): number =>
  brand === defaultSettings.brand ? BASE_HUE : Math.min(LAST_HUE, hueOf(brand));

/** The start of a theme, if it is here already. Our own always is. */
export const startNow = (from: string): LoadedStart | undefined =>
  start?.theme.id === from ? start : undefined;

let asked = 0;

/**
 * Dresses the page, and every frame in it, and keeps it for this visit. At once, unless the settings
 * start from a theme that has to be fetched first: it rejects when that can't be had.
 */
export async function setHomeSettings(next: ThemeSettings): Promise<void> {
  if (sameSettings(next, worn())) return resetHomeSettings();
  asked += 1;
  const mine = asked;
  if (next.from !== defaultSettings.from && !startNow(next.from)) {
    const loaded = await loadStart(next.from);
    // Somebody has chosen another meanwhile.
    if (mine !== asked) return;
    start = loaded;
  }
  const theme = themeOf(next, startNow(next.from));
  chosen = next;
  previewTheme(theme);
  keep({ query: toQuery(next), css: theme.css, t: placeOf(next.brand) });
  tell();
}

/** Back to what the site wears. */
export function resetHomeSettings(): void {
  asked += 1;
  chosen = null;
  previewTheme(null);
  keep(null);
  tell();
}

/** What the whole site wore when this was last looked at. */
let siteWore: string | undefined;

/** A theme that is put on the whole site, or taken off it, is what this page wears from then on too. */
export function followSite(): void {
  const id = keptIn("theme")?.id;
  if (id === siteWore) return;
  siteWore = id;
  resetHomeSettings();
}

function read(): KeptVisit | null {
  try {
    return JSON.parse(sessionStorage.getItem(HOME_THEME_KEY) ?? "null") as KeptVisit | null;
  } catch {
    // Storage is blocked, or somebody has written in it.
    return null;
  }
}

/** On arrival, also by a link inside the site, when the inline script doesn't run. It gives what leaves again. */
export function enterHome(): () => void {
  siteWore = keptIn("theme")?.id;
  const visit = read();
  if (visit) {
    chosen = fromQuery(visit.query);
    previewTheme({ id: `custom:${visit.query.slice(1)}`, title: "Your theme", css: visit.css });
    // The lamp needs it as soon as it moves. Until then it isn't missed.
    if (chosen.from !== defaultSettings.from)
      loadStart(chosen.from).then(
        (loaded) => {
          start = loaded;
        },
        () => {},
      );
  } else chosen = null;
  tell();
  return () => {
    asked += 1;
    chosen = null;
    previewTheme(null);
    document.documentElement.style.removeProperty("--t");
  };
}
