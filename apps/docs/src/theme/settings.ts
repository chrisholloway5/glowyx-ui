import { themeStarts } from "../generated/theme-starts";
import type { ThemeStart } from "./starts.ts";

/** What a visitor chooses in the theme maker. Everything else is worked out from it. */
export interface ThemeSettings {
  /** The theme it starts from: the id of an entry. "theme" is our own. */
  from: string;
  /** Six-digit hex, lower case. */
  brand: string;
  /** In rem, 0 to 1.5 in steps of 0.125, or the corner of the theme it starts from. */
  radius: number;
  /** The id of a font's entry, or "page", which leaves the page's own font alone. */
  font: string;
}

export const defaultSettings: ThemeSettings = {
  from: "theme",
  brand: "#2351de",
  radius: 1,
  font: "page",
};

export const MAX_RADIUS = 1.5;
export const RADIUS_STEP = 0.125;

/** The theme that these settings start from. */
export const startOf = (id: string): ThemeStart | undefined =>
  themeStarts.find((start) => start.id === id);

/** A theme as it is, in the page's own font. */
export const settingsOf = ({ id, brand, radius }: ThemeStart): ThemeSettings => ({
  from: id,
  brand,
  radius,
  font: defaultSettings.font,
});

const unchanged = (from: string) => {
  const start = startOf(from);
  return start ? settingsOf(start) : defaultSettings;
};

export const sameSettings = (a: ThemeSettings, b: ThemeSettings): boolean =>
  a.from === b.from && a.brand === b.brand && a.radius === b.radius && a.font === b.font;

/** "?t=theme-volcano&c=e6ff00&r=0.5&f=font-onest", with only what differs from where it starts; "" for our own theme. */
export function toQuery(settings: ThemeSettings): string {
  const start = unchanged(settings.from);
  const query = new URLSearchParams();
  if (settings.from !== defaultSettings.from) query.set("t", settings.from);
  if (settings.brand !== start.brand) query.set("c", settings.brand.slice(1));
  if (settings.radius !== start.radius) query.set("r", String(settings.radius));
  if (settings.font !== start.font) query.set("f", settings.font);
  const text = query.toString();
  return text ? `?${text}` : "";
}

/**
 * Reads a link. It can come from anyone, and what it holds ends up in a stylesheet, so each part must
 * have exactly the expected shape. Anything else is as in the theme that the link starts from.
 */
export function fromQuery(
  search: string,
  /** The ids of the fonts that may stand in it. */
  fonts: ReadonlySet<string> = new Set(),
): ThemeSettings {
  const query = new URLSearchParams(search);
  const start = unchanged(query.get("t") ?? defaultSettings.from);
  const brand = query.get("c") ?? "";
  const radius = query.get("r") ?? "";
  const font = query.get("f") ?? "";
  const steps = /^\d(\.\d{1,3})?$/.test(radius) ? Math.round(Number(radius) / RADIUS_STEP) : -1;
  return {
    from: start.from,
    brand: /^[\da-f]{6}$/i.test(brand) ? `#${brand.toLowerCase()}` : start.brand,
    radius: steps >= 0 && steps * RADIUS_STEP <= MAX_RADIUS ? steps * RADIUS_STEP : start.radius,
    font: fonts.has(font) ? font : start.font,
  };
}
