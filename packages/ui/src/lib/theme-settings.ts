/**
 * The values of each setting, in the order for a menu. Each is a class in a CSS file of
 * `glowyx-ui/themes/`, which the app imports by itself; `wireframe` alone is in the theme already.
 */
export const themeSettings = {
  /** The main colour, from preset-brand.css. */
  brand: [
    "red",
    "vermilion",
    "orange",
    "amber",
    "yellow",
    "lime",
    "green",
    "emerald",
    "teal",
    "cyan",
    "sky",
    "blue",
    "cobalt",
    "indigo",
    "violet",
    "purple",
    "magenta",
    "rose",
  ],
  /** The tint of the quiet colours, from preset-gray.css. */
  gray: ["gray", "slate", "heather", "sage", "sand", "clay"],
  /** From preset-radius.css. `round` is the default. */
  corners: ["square", "sharp", "small", "medium", "round", "large", "pill"],
  /** From preset-density.css. */
  density: ["compact", "cozy", "normal", "touch"],
  /** Shadows and lines, from preset-shadow.css. `quiet` is the default. */
  depth: ["flat", "line", "quiet", "soft", "deep", "hard"],
  /** From preset-field.css. `outline` is the default. */
  fields: ["outline", "filled", "underline", "plain"],
  /** What shows the focus, from preset-focus.css. `ring` is the default. */
  focus: ["ring", "double", "block", "inset", "glow"],
  /** From preset-motion.css. */
  motion: ["none", "calm", "normal", "quick", "springy"],
  /** The size of all letters, from preset-text.css. */
  text: ["small", "normal", "large", "largest"],
  /** How dark the dark mode is, from preset-night.css. */
  night: ["normal", "dim", "black"],
  /** From mode-contrast.css. `system` is the default and gives no class. */
  contrast: ["system", "more", "normal"],
  /** Signal colours that people who mix up red and green can tell apart, from mode-signals.css. */
  signals: [false, true],
  /** Grey, square and flat, to look at a layout. */
  wireframe: [false, true],
} as const;

type Values = typeof themeSettings;

/** What an app lets somebody choose about its look. What is left out stays as it is around the part. */
export type ThemeSettings = {
  /** A theme by the name of its file: `forest` for `glowyx-ui/themes/theme-forest.css`. */
  theme?: string | undefined;
} & { [Key in keyof Values]?: Values[Key][number] | undefined };

/** What stands before the value in the class. */
const prefixes = {
  brand: "brand",
  gray: "grays",
  corners: "corners",
  density: "density",
  depth: "depth",
  fields: "fields",
  focus: "focus-style",
  motion: "motion",
  text: "letters",
  night: "night",
  contrast: "contrast",
} as const;

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

const warned = new Set<string>();

/** In development, says once that a setting has no such value. */
function warnAbout(key: string, value: unknown) {
  const text = `${key}: ${JSON.stringify(value)}`;
  try {
    if (warned.has(text) || process.env.NODE_ENV === "production") return;
  } catch {
    // Without a bundler there is no `process`, and nobody is developing.
    return;
  }
  warned.add(text);
  console.warn(`Glowyx UI: the theme settings have no ${text}, so it gives no class.`);
}

function classOf(key: string, value: unknown): string {
  if (value === undefined || value === null) return "";
  if (key === "theme" && typeof value === "string" && /^[a-z0-9-]+$/.test(value)) {
    // The file is called theme-forest.css, so somebody will give that.
    return `theme-${value.replace(/^theme-/, "")}`;
  }
  const known = Object.hasOwn(themeSettings, key)
    ? (themeSettings[key as keyof Values] as readonly unknown[])
    : [];
  if (!known.includes(value)) {
    warnAbout(key, value);
    return "";
  }
  if (key === "signals") return value ? "signals-clear" : "";
  if (key === "wireframe") return value ? "wireframe" : "";
  // Following the system is what the file does by itself.
  if (key === "contrast" && value === "system") return "";
  return `${prefixes[key as keyof typeof prefixes]}-${value}`;
}

/**
 * The classes for a look: `themeClasses({ theme: "forest", density: "compact" })` gives
 * "theme-forest density-compact". They go on `html`, or on any part of a page, and nest in any order. A
 * setting that is left out gives no class, so the part takes it from around it; the name of a default,
 * such as `normal`, gives one, which takes a part back to it.
 *
 * What it doesn't know gives nothing, so the settings may come from a cookie or an address.
 */
export function themeClasses({
  mode,
  ...settings
}: ThemeSettings & { mode?: "light" | "dark" | undefined }): string {
  const day = mode === "light" || mode === "dark" ? mode : "";
  if (mode && !day) warnAbout("mode", mode);
  return [day, ...Object.entries(settings).map(([key, value]) => classOf(key, value))]
    .filter(Boolean)
    .join(" ");
}
