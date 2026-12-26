import type { ThemeSettings } from "glowyx-ui";

/** How the app looks for somebody. Each setting is a name that `useTheme` and `themeClasses` know. */
export interface Look {
  /** `system` goes with the device, also when that changes in the evening. */
  mode: "system" | "light" | "dark";
  /** The main colour. `null` is that of your theme. */
  brand: NonNullable<ThemeSettings["brand"]> | null;
  text: NonNullable<ThemeSettings["text"]>;
  density: "compact" | "normal" | "touch";
  hasMoreContrast: boolean;
  hasLessMotion: boolean;
}

/** How dates and numbers are written. `null` goes by the language. */
export interface Formats {
  language: string;
  timeZone: string;
  clock: "12" | "24" | null;
  /** 0 is Sunday. */
  weekStartsOn: 0 | 1 | 6 | null;
}

export type Appearance = Look & Formats;

export const appearance: Appearance = {
  mode: "system",
  brand: null,
  text: "normal",
  density: "normal",
  hasMoreContrast: false,
  hasLessMotion: false,
  language: "en-US",
  timeZone: "Europe/London",
  clock: null,
  weekStartsOn: 1,
};

/** Main colours to choose from. `color` is the one by day, for the small circle. */
export const brands: readonly { brand: Look["brand"]; name: string; color: string }[] = [
  { brand: null, name: "Tolmere blue", color: "oklch(0.5 0.22 265)" },
  { brand: "teal", name: "Teal", color: "oklch(0.515 0.093 188)" },
  { brand: "green", name: "Green", color: "oklch(0.511 0.16 146)" },
  { brand: "amber", name: "Amber", color: "oklch(0.532 0.118 72)" },
  { brand: "rose", name: "Rose", color: "oklch(0.553 0.2 8)" },
  { brand: "violet", name: "Violet", color: "oklch(0.55 0.21 294)" },
];

/** Languages for dates and numbers, each by its own name. */
export const languages = [
  { value: "en-US", label: "English (United States)" },
  { value: "en-GB", label: "English (United Kingdom)" },
  { value: "de-DE", label: "Deutsch" },
  { value: "fr-FR", label: "Français" },
  { value: "es-ES", label: "Español" },
  { value: "pt-BR", label: "Português (Brasil)" },
  { value: "ja-JP", label: "日本語" },
];

/** The day and the sum of the line that shows how dates and numbers are written. */
export const example = { at: "2026-06-18T10:30:00Z", sum: 1234.5, currency: "USD" };

/** What stands in the small window that follows each choice. */
export const preview = {
  title: "Plans",
  action: "New plan",
  rows: [
    { name: "Quay wall, east side", state: "Approved", share: 84 },
    { name: "Boathouse roof", state: "Waits for you", share: 52 },
    { name: "Footbridge", state: "Draft", share: 23 },
  ],
};

export const labels = {
  theme: "Light or dark",
  themeText: "Each choice counts at once.",
  modes: { system: "Like the device", light: "Light", dark: "Dark" },
  brand: "Main colour",
  brandText: "For buttons, links and what is chosen.",
  /** Names the small window, for a screen reader. */
  preview: "A small window that shows your choices",

  reading: "Text and movement",
  text: "Size of the text",
  textText: "Your browser’s own size counts on top of it.",
  texts: { small: "Small", normal: "Normal", large: "Large", largest: "Largest" },
  density: "Room between things",
  densityText: "Close shows more rows. Roomy is easier to hit with a finger.",
  densities: { compact: "Close", normal: "Normal", touch: "Roomy" },
  contrast: "More contrast",
  contrastText: "Darker text and lines.",
  contrastByDevice: "Your device asks for it, so it is on.",
  motion: "Less movement",
  motionText: "Things come and go without moving.",
  motionByDevice: "Your device asks for it, so it is on.",

  formats: "Dates and numbers",
  /** The line below that title, with an example. */
  looksLike: (date: string, sum: string) => `They look like this: ${date}, and ${sum}.`,
  language: "Written as in",
  zone: "Time zone",
  zoneText: "Times that others enter are shown on your clock.",
  findZone: "Search a city or a country",
  openZones: "Show the time zones",
  clock: "Clock",
  clocks: { auto: "As usual there", "12": "12 hours", "24": "24 hours" },
  week: "The week begins on",
  weeks: { auto: "As usual there", "1": "Monday", "6": "Saturday", "0": "Sunday" },

  where: "The same on all my devices",
  whereOn: "Kept in your account.",
  whereOff: "Kept in this browser alone.",
  whereSignedOut: "Kept in this browser alone, as long as you aren’t signed in.",
  reset: "Back to how it was at first",
  wasReset: "Everything here is as it was at first.",

  /** What a screen reader hears before an error, since it can't see the sign. */
  error: "Error:",
  /** The page keeps the look, so nothing goes back. */
  notSaved: "It looks like this here, but that wasn’t saved.",
  /** When your server asks to be left alone for a while. */
  wait: "It looks like this here, but that wasn’t saved. Wait a while, and save it again.",
  again: "Save again",
  saved: "Now it is saved.",
  /** What stands there until `onChange` is yours. */
  sample: "This is a sample: only the small window follows, and nothing was saved.",
};
