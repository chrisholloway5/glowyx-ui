/** Free of "use client": React runs a script only when a server has drawn it. */
import type { ReactElement } from "react";
import { cookieText } from "./remembered.js";
import { type ThemeSettings, themeClasses, themeSettings } from "./theme-settings.js";

export type ThemeMode = "light" | "dark" | "system";

/** The same for the script in the head and for `ThemeProvider`: write them once and give them to both. */
export interface ThemeScriptOptions {
  /** The key of the mode. The settings are stored under this and "-settings". Default `"theme"`. */
  storageKey?: string | undefined;
  /** Where the choice is kept: `"cookie"` where a server can read it too. Default `"local"`. */
  storage?: "local" | "cookie" | "none" | undefined;
  /** The mode until somebody chooses one. `"system"` follows the device. Default `"system"`. */
  defaultMode?: ThemeMode | undefined;
  /** One mode for the whole page, whatever is stored. */
  forcedMode?: "light" | "dark" | undefined;
  /** The other settings until somebody chooses. */
  defaultSettings?: ThemeSettings | undefined;
  /**
   * The values that count when they come from the storage. Your themes have to be listed; every other
   * setting has all its values, unless you list some.
   */
  allowed?:
    | { [Key in keyof ThemeSettings]?: readonly NonNullable<ThemeSettings[Key]>[] | undefined }
    | undefined;
}

export type AllowedValues = Readonly<Record<string, readonly (string | boolean)[]>>;

const bareName = (theme: string) => theme.replace(/^theme-/, "");

/** Every setting with the values that count. The default theme is one of them without being listed. */
export function allowedValues({
  allowed = {},
  defaultSettings,
}: ThemeScriptOptions): AllowedValues {
  const themes = [...(allowed.theme ?? []), defaultSettings?.theme]
    .filter((theme) => theme !== undefined)
    .map(bareName);
  return {
    theme: [...new Set(themes)],
    ...Object.fromEntries(
      Object.entries(themeSettings).map(([key, values]) => [
        key,
        allowed[key as keyof typeof themeSettings] ?? values,
      ]),
    ),
  };
}

/** What counts of some settings, from wherever they come. */
export function countingSettings(settings: unknown, allowed: AllowedValues): ThemeSettings {
  if (settings === null || typeof settings !== "object") return {};
  return Object.fromEntries(
    Object.entries(allowed).flatMap(([key, values]) => {
      const given: unknown = Object.hasOwn(settings, key)
        ? settings[key as keyof typeof settings]
        : undefined;
      const value = key === "theme" && typeof given === "string" ? bareName(given) : given;
      return values.some((each) => each === value) ? [[key, value]] : [];
    }),
  );
}

/** The settings in a stored text. */
export function parseSettings(
  text: string | null | undefined,
  allowed: AllowedValues,
): ThemeSettings {
  try {
    return countingSettings(JSON.parse(text ?? "null"), allowed);
  } catch {
    // Not ours, or cut short.
    return {};
  }
}

export const parseMode = (text: unknown): ThemeMode | undefined =>
  text === "light" || text === "dark" || text === "system" ? text : undefined;

/** The key of the settings, beside that of the mode. */
export const settingsKey = (storageKey: string) => `${storageKey}-settings`;

/** What stands before the values of a setting in their classes, or the whole class of one that is on. */
function classStart(key: string, listed: readonly (string | boolean)[]): string | undefined {
  // All values, since the default may be one that isn't listed.
  for (const value of key === "theme" ? listed : (allowedValues({})[key] ?? [])) {
    const name = themeClasses({ [key]: value });
    if (name) return typeof value === "string" ? name.slice(0, -value.length) : name;
  }
  return undefined;
}

/** How the script reads one key. */
function readerFor(storage: ThemeScriptOptions["storage"], key: string): string {
  if (storage === "none") return "null";
  if (storage !== "cookie") return `localStorage.getItem(${JSON.stringify(key)})`;
  const name = encodeURIComponent(key).replace(/[\\.*()]/g, "\\$&");
  return `decodeURIComponent(d.cookie.match(${JSON.stringify(`(?:^|; )${name}=([^;]*)`)})[1])`;
}

/**
 * The text of a small script for the `<head>` of a static page. Before the first paint it reads the
 * stored mode and settings, and puts their classes on `<html>`. The same options give the same text, so
 * that a content policy can name its hash.
 */
export function themeScript(options: ThemeScriptOptions = {}): string {
  const { storageKey = "theme", storage = "local", defaultMode = "system", forcedMode } = options;
  const defaults: Record<string, unknown> = countingSettings(
    options.defaultSettings,
    allowedValues({ defaultSettings: options.defaultSettings }),
  );
  const settings = Object.fromEntries(
    Object.entries(allowedValues(options)).flatMap(([key, values]) => {
      const start = classStart(key, values);
      return start === undefined ? [] : [[key, [start, values, defaults[key]]]];
    }),
  );
  // No "<" in the code: below, each one is replaced, as it could end the script element.
  const code = [
    "(function(d,L){try{var e=d.documentElement,c=e.classList,s={},m,k,l,v,",
    // The class of a value: `true` has the whole, and two values have none.
    'n=function(v){return v===true?l[0]:v===false||l[0]+v=="contrast-system"?"":l[0]+v};',
    forcedMode
      ? `m=${JSON.stringify(forcedMode)};`
      : `try{m=${readerFor(storage, storageKey)}}catch(_){}if(!/^(light|dark|system)$/.test(m))m=${JSON.stringify(defaultMode)};if(m=="system")m=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";`,
    'c.remove("light","dark");c.add(m);e.style.colorScheme=m;',
    storage === "none"
      ? ""
      : `try{s=JSON.parse(${readerFor(storage, settingsKey(storageKey))})||s}catch(_){}`,
    // A class of the same setting that the server wrote gives way.
    "for(k in L){l=L[k];v=s[k];if(!l[1].includes(v))v=l[2];if(v!=null){l[1].map(n).forEach(function(x){x&&c.remove(x)});(v=n(v))&&c.add(v)}}",
    `}catch(_){}})(document,${JSON.stringify(settings)})`,
  ].join("");
  return code.replace(/</g, "\\u003c");
}

/**
 * Reads on a server what `ThemeProvider` with `storage="cookie"` stored: `header` is the request's `Cookie`
 * header. `themeClasses` makes the classes for `<html>` of it. The mode can be `"system"`, which only the
 * device can answer: for that the page needs the script as well.
 */
export function settingsFromCookie(
  header: string | null | undefined,
  options: ThemeScriptOptions = {},
): { mode: ThemeMode; settings: ThemeSettings } {
  const { storageKey = "theme", defaultMode = "system", forcedMode, defaultSettings } = options;
  return {
    mode: forcedMode ?? parseMode(cookieText(header, storageKey)) ?? defaultMode,
    settings: {
      ...defaultSettings,
      ...parseSettings(cookieText(header, settingsKey(storageKey)), allowedValues(options)),
    },
  };
}

export interface ThemeScriptProps extends ThemeScriptOptions {
  /** The number of your content policy, if it asks for one. */
  nonce?: string | undefined;
}

/**
 * `themeScript` as an element, for the `<head>` of an app that a server renders. Draw it from a server
 * component, in the root layout: React doesn't run a script that it makes in the browser.
 */
export function ThemeScript({ nonce, ...options }: ThemeScriptProps): ReactElement {
  return (
    <script
      nonce={nonce}
      // Browsers hide a nonce from scripts, and React would take that for a difference.
      suppressHydrationWarning
      // biome-ignore lint/security/noDangerouslySetInnerHtml: our own code, and every "<" in the options is escaped.
      dangerouslySetInnerHTML={{ __html: themeScript(options) }}
    />
  );
}
