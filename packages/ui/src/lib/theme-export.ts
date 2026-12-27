import {
  type AnyColor,
  contrastRatio,
  convertColor,
  formatColor,
  parseColor,
} from "./color-math.js";
import { deriveTheme, type ThemeValues } from "./theme-derive.js";
import { tokenNames } from "./token-source.js";

/**
 * Writes a theme as the CSS of this library, as the variables of a shadcn project, as a file of design tokens
 * and as plain hex, and reads all but the last back.
 *
 * What is read may come from anybody, so no text of it is handed on: a value is a colour, a length, a number
 * or a shadow, or it is left out and named. A value that is written can't end its line for the same reason.
 */

type Mode = keyof ThemeValues;
type Values = Readonly<Record<string, string>>;
/** A theme that is only read. */
type Given = Readonly<Record<Mode, Values>>;

const modes = ["light", "dark"] as const;

// ---- What a value may be.

/** No value of a theme is longer, and no pattern below gets to see one that is. */
const LONGEST = 500;
const NUMBER = "-?(?:\\d+(?:\\.\\d+)?|\\.\\d+)";
const PLAIN = new RegExp(`^oklch\\(${NUMBER} ${NUMBER} ${NUMBER}(?: / ${NUMBER})?\\)$`);
/** `222.2 84% 4.9%`, as themes had it before Tailwind 4, with `hsl()` around it where it was used. */
const CHANNELS = new RegExp(`^${NUMBER}(?:deg)?,? ${NUMBER}%,? ${NUMBER}%(?: / ${NUMBER}%?)?$`);
const LENGTH = new RegExp(`^(${NUMBER})(px|rem|em|%)?$`);
const TIME = new RegExp(`^(${NUMBER})(ms|s)$`);

/** A colour as `oklch()`, as it is written if it has that form already. */
function colorText(value: string): string | undefined {
  if (PLAIN.test(value)) return value;
  const color = parseColor(CHANNELS.test(value) ? `hsl(${value})` : value);
  return color ? formatColor(color, "oklch") : undefined;
}

/** The parts of a text between commas or blanks, but for those inside of brackets. */
function partsOf(text: string, between: "," | " "): string[] {
  const parts = [""];
  let depth = 0;
  for (const sign of text) {
    if (sign === "(") depth++;
    else if (sign === ")") depth--;
    if (sign === between && depth === 0) parts.push("");
    else parts[parts.length - 1] += sign;
  }
  return parts.map((part) => part.trim());
}

interface Shadow {
  isInset: boolean;
  /** To the right, down, the blur and the spread, as they are written. */
  lengths: string[];
  color: string;
}

/** "0 12px 32px oklch(0 0 0 / 0.2)", one shadow or several. */
function readShadows(value: string): Shadow[] | undefined {
  const all = partsOf(value, ",").map((one): Shadow | undefined => {
    const words = partsOf(one, " ");
    const isInset = words.includes("inset");
    const rest = words.filter((word) => word !== "inset");
    const lengths = rest.filter((word) => LENGTH.test(word));
    const [paint, more] = rest.filter((word) => !LENGTH.test(word));
    const color = paint && more === undefined ? colorText(paint) : undefined;
    return color && lengths.length > 1 && lengths.length < 5
      ? { isInset, lengths: lengths.map((word) => (Number.parseFloat(word) ? word : "0")), color }
      : undefined;
  });
  return all.every((one) => one !== undefined) ? all : undefined;
}

const shadowText = (all: readonly Shadow[]) =>
  all
    .map(({ isInset, lengths, color }) =>
      [isInset && "inset", ...lengths, color].filter(Boolean).join(" "),
    )
    .join(", ");

/** A value that may stand in a theme, or `undefined` for everything else. */
function valueText(text: string): string | undefined {
  const value = text.length > LONGEST * 4 ? "" : text.trim().replace(/\s+/g, " ");
  if (!value || value.length > LONGEST) return undefined;
  if (value === "none" || LENGTH.test(value) || TIME.test(value)) return value;
  const color = colorText(value);
  if (color) return color;
  const shadows = readShadows(value);
  return shadows && shadowText(shadows);
}

/** A variable's name without its dashes, but for those by which the modes and themes themselves work. */
const isName = (name: string) => /^(?!glowyx-(?:light|dark|if|base)-)[a-z][\w-]{0,80}$/i.test(name);
/** Whether a value stays on its line. What `parseTheme` and `deriveTheme` give always does. */
function isTame(value: string): boolean {
  if (!value.trim() || /[;{}<>@\\\n\r\f]|\/\*|(?:url|src|image-set)\(/i.test(value)) return false;
  // A bracket or a quote that is left open would take the lines after it along.
  const open: string[] = [];
  for (const sign of value.replace(/"[^"]*"|'[^']*'/g, "")) {
    if (sign === "(") open.push(")");
    else if (sign === "[") open.push("]");
    else if (/["'\])]/.test(sign) && open.pop() !== sign) return false;
  }
  return open.length === 0;
}

/** The values with a name. A theme that comes from a file may have something else than texts in it. */
const named = (values: Values) =>
  Object.entries(values).filter(([name, value]) => isName(name) && typeof value === "string");
const tame = (values: Values) => named(values).filter(([, value]) => isTame(value));

// ---- Writing.

/** What the stylesheet of this library takes from a source for each mode. Anything else it knows nothing of. */
const SOURCED =
  /^(?:background|foreground|(?:card|popover|secondary|muted|accent|success|warning|info)(?:-foreground)?|(?:primary|destructive)(?:-foreground|-hover|-active)?|border|input|ring|glow-\d|chart(?:-scale|-diverging)?(?:-on)?-\d+|overlay|popup-shadow|shadow-color)$/;

/** What a section in the brand's colour reads, since it gives `--primary` itself another value. */
const BASE = ["primary", "primary-foreground"];

export interface ThemeCssOptions {
  /** For a class of its own, `theme-<name>`, beside other themes. As a rule it is the theme of the page. */
  name?: string | undefined;
}

const block = (selector: string, lines: readonly string[], by = "") =>
  `${by}${selector} {\n${lines.map((line) => `${by}  ${line}\n`).join("")}${by}}\n`;

/**
 * The theme for an app that imports the stylesheet of this library: put it behind that import. It gives each
 * colour a source for day and one for night, so the library's modes and presets go on working with it. With a
 * `name` it is a class, which `ThemeScope` and `ThemeProvider` set, or you do.
 */
export function themeToCss(theme: Given, { name }: ThemeCssOptions = {}): string {
  if (name !== undefined && !/^[a-z][\w-]*$/i.test(name))
    throw new TypeError(`themeToCss can't make a class of the name ${JSON.stringify(name)}.`);
  const day = new Map(tame(theme.light));
  const night = new Map(tame(theme.dark));
  const names = [...new Set([...day.keys(), ...night.keys()])];
  /** A colour has a value for each mode, also where the theme has the same in both. */
  const hasModes = (token: string) =>
    night.has(token) || colorText(day.get(token) ?? "") !== undefined;
  const themed = (token: string) =>
    `var(--glowyx-if-light, var(--glowyx-light-${token})) var(--glowyx-if-dark, var(--glowyx-dark-${token}))`;
  const lines = [
    ...names
      .filter(hasModes)
      .flatMap((token) => [
        `--glowyx-light-${token}: ${day.get(token) ?? night.get(token)};`,
        `--glowyx-dark-${token}: ${night.get(token) ?? day.get(token)};`,
        ...(name === undefined ? [] : [`--${token}: ${themed(token)};`]),
      ]),
    ...BASE.filter((token) => name !== undefined && names.includes(token)).map(
      (token) => `--glowyx-base-${token}: ${themed(token)};`,
    ),
    ...names.filter((token) => !hasModes(token)).map((token) => `--${token}: ${day.get(token)};`),
  ];
  const selector = name === undefined ? ":root" : `:host(.theme-${name}),\n  .theme-${name}`;
  // A corner or a name of one's own that has a value for each mode, in every place that has a mode.
  const others = names.filter((token) => hasModes(token) && !SOURCED.test(token));
  const more =
    name === undefined && others.length > 0
      ? block(
          ":root,\n  .light,\n  .dark",
          others.map((token) => `--${token}: ${themed(token)};`),
          "  ",
        )
      : "";
  return `@layer theme {\n${block(selector, lines, "  ")}${more}}\n`;
}

/** The colours that a shadcn project has names for in Tailwind. */
const SHADCN =
  /^(?:background|foreground|(?:card|popover|primary|secondary|muted|accent)(?:-foreground)?|destructive|border|input|ring|chart-[1-5])$/;

/** Its Sidebar has colours of its own. Here each is one of the theme's. */
const SIDEBAR: Values = {
  sidebar: "card",
  "sidebar-foreground": "card-foreground",
  "sidebar-primary": "primary",
  "sidebar-primary-foreground": "primary-foreground",
  "sidebar-accent": "accent",
  "sidebar-accent-foreground": "accent-foreground",
  "sidebar-border": "border",
  "sidebar-ring": "ring",
};

/**
 * The theme for a project with shadcn/ui, where parts are copied into: put it at the end of its stylesheet. It
 * has the variables for both modes, those of the Sidebar, and names in Tailwind for the colours and corners
 * that such a project lacks.
 */
export function themeToShadcn(theme: Given): string {
  const line = ([name, value]: readonly [string, string]) => `--${name}: ${value};`;
  const day = tame(theme.light);
  const sidebar = Object.entries(SIDEBAR)
    .filter(([name]) => !Object.hasOwn(theme.light, name))
    .map(([name, ours]) => line([name, `var(--${ours})`]));
  // The library has no such name for what lets something through, as `overlay` does.
  const beyond = day.filter(
    ([name, value]) =>
      /^[^/]+$/.test(colorText(value) ?? "") &&
      !SHADCN.test(name) &&
      !/^sidebar|^glowyx-/.test(name),
  );
  return [
    block(".light,\n:root", [...day.map(line), ...sidebar]),
    block(".dark", [...tame(theme.dark).map(line), ...sidebar, "color-scheme: dark;"]),
    // In a layer, so that one the project sets itself wins.
    `@layer theme {\n${block(":root", ["color-scheme: light;"], "  ")}}\n`,
    block("@theme inline", [
      ...beyond.map(([name]) => line([`color-${name}`, `var(--${name})`])),
      line(["radius-sm", "calc(var(--radius) * 0.75)"]),
      line(["radius-md", "calc(var(--radius) * 0.875)"]),
      line(["radius-lg", "var(--radius)"]),
      line(["radius-xl", "calc(var(--radius) * 1.25)"]),
    ]),
  ].join("\n");
}

type Json = Readonly<Record<string, unknown>>;

const numbersIn = (text: string) => (text.match(/-?[\d.]+/g) ?? []).map(Number);

function colorJson(text: string): Json {
  const [l = 0, c = 0, h = 0, alpha] = numbersIn(text);
  return { colorSpace: "oklch", components: [l, c, h], ...(alpha !== undefined && { alpha }) };
}

function lengthJson(text = "0"): Json | undefined {
  const [, value, unit = "px"] = LENGTH.exec(text) ?? [];
  // The format knows these two units and no other.
  return value !== undefined && /^(?:px|rem)$/.test(unit)
    ? { value: Number(value), unit }
    : undefined;
}

function tokenJson(text: string): Json | undefined {
  const color = colorText(text);
  if (color) return { $type: "color", $value: colorJson(color) };
  const length = lengthJson(text);
  if (length) return { $type: "dimension", $value: length };
  const [, time, unit] = TIME.exec(text) ?? [];
  if (time) return { $type: "duration", $value: { value: Number(time), unit } };
  const shadows = readShadows(text)?.map(({ isInset, lengths, color }) => {
    const [offsetX, offsetY, blur, spread] = [0, 1, 2, 3].map((at) => lengthJson(lengths[at]));
    return offsetX && offsetY && blur && spread
      ? { color: colorJson(color), offsetX, offsetY, blur, spread, ...(isInset && { inset: true }) }
      : undefined;
  });
  if (!shadows || shadows.includes(undefined)) return undefined;
  return { $type: "shadow", $value: shadows.length > 1 ? shadows : shadows[0] };
}

/**
 * The theme as a file for design tools, in the format of the Design Tokens group (2025.10, designtokens.org):
 * a resolver with the tokens of the light mode, and with those that the dark one changes. A value that the
 * format has no words for, such as a length in `em`, isn't in it.
 */
export function themeToTokens(theme: Given): string {
  const group = (values: Values) => ({
    theme: Object.fromEntries(
      named(values).flatMap(([name, value]) => {
        const token = tokenJson(value);
        return token ? [[name, token]] : [];
      }),
    ),
  });
  const file = {
    version: "2025.10",
    sets: { theme: { sources: [group(theme.light)] } },
    modifiers: { mode: { contexts: { light: [], dark: [group(theme.dark)] }, default: "light" } },
    resolutionOrder: [{ $ref: "#/sets/theme" }, { $ref: "#/modifiers/mode" }],
  };
  return `${JSON.stringify(file, null, 2)}\n`;
}

/**
 * The colours of one mode as "#rrggbb", for a place without variables or `oklch()`: an e-mail, a web app's
 * manifest, a PDF, a canvas. One that lets something through is given as it looks on the page's background.
 */
export function themeToHex(theme: Given, mode: Mode): Record<string, string> {
  const values: Values = mode === "dark" ? { ...theme.light, ...theme.dark } : theme.light;
  const read = (text = "") => parseColor(colorText(text) ?? "");
  const on = (top: AnyColor, below: AnyColor): AnyColor => {
    const [a, b] = [convertColor(top, "rgb"), convertColor(below, "rgb")];
    const at = (one: "r" | "g" | "b") => a[one] * a.alpha + b[one] * (1 - a.alpha);
    return { space: "rgb", r: at("r"), g: at("g"), b: at("b"), alpha: 1 };
  };
  const white: AnyColor = { space: "rgb", r: 255, g: 255, b: 255, alpha: 1 };
  const page = on(read(values.background) ?? white, white);
  return Object.fromEntries(
    named(values).flatMap(([name, value]) => {
      const color = read(value);
      return color ? [[name, formatColor(on(color, page), "hex")]] : [];
    }),
  );
}

// ---- Reading.

export interface ParsedTheme {
  /** A whole theme: what the text says, and what it leaves out made to go with it. Colours are `oklch()`. */
  theme: ThemeValues;
  /** The names that the text has no value for. When it has none at all, it was no theme. */
  missing: Record<Mode, string[]>;
  /** What it says that has no place in a theme, or a value that isn't one: "--font-sans", "@keyframes spin". */
  ignored: string[];
}

/** The raw values of each mode, by name. A Map, since a name may be `__proto__`. */
type Raw = Record<Mode, Map<string, string>>;

const DAY =
  /^(?::root|:host|html|body|\.light|:root\.light|html\.light|\[data-(?:theme|mode)="?light"?\])$/;
const NIGHT =
  /^(?::root|:host|html|body|&)?(?:\.dark|\(\.dark\)|\[data-(?:theme|mode)="?dark"?\])$|^\.dark &$/;

/** What the inside of a block says: a mode, a theme's class, or nothing about a theme. */
type Place = Mode | "class" | "off";

function placeOf(prelude: string, around: Place | undefined): Place | undefined {
  if (around === "off") return "off";
  if (/^@(?:layer|supports)\b/.test(prelude)) return around;
  if (/^@media\b/.test(prelude)) {
    const [, mode] = /^@media \(prefers-color-scheme: ?(light|dark)\)$/.exec(prelude) ?? [];
    return (mode as Mode | undefined) ?? "off";
  }
  const selectors = partsOf(prelude, ",");
  if (selectors.some((one) => /^\.theme-[\w-]+$/.test(one))) return "class";
  if (selectors.some((one) => NIGHT.test(one))) return "dark";
  // In a block for the night `:root` is the night's.
  if (selectors.some((one) => DAY.test(one))) return around === "dark" ? "dark" : "light";
  return "off";
}

/** Goes through a stylesheet once, sign by sign: it asks for nothing but blocks and variables. */
function readCss(css: string, ignore: (what: string) => void): Raw {
  const plain: Raw = { light: new Map(), dark: new Map() };
  const classed: Raw = { light: new Map(), dark: new Map() };
  const open: (Place | undefined)[] = [];
  let piece = "";
  let from = 0;
  let depth = 0;
  const take = (to: number) => {
    const text = (piece + css.slice(from, to)).trim();
    piece = "";
    return text;
  };
  const declare = (text: string) => {
    const place = open.at(-1);
    if (!place || place === "off" || !text.startsWith("--")) return;
    const colon = text.indexOf(":");
    const name = text.slice(2, colon).trim();
    const value = text.slice(colon + 1).trim();
    if (colon < 0 || !/^[\w-]{1,100}$/.test(name)) return;
    const raw = place === "class" ? classed : plain;
    const [, when, token = ""] = /^glowyx-(light|dark)-(.+)$/.exec(name) ?? [];
    if (when) raw[when as Mode].set(token, value);
    // What makes the modes and themes nest, and is no value of a theme.
    else if (!/^glowyx-(?:if|base)-/.test(name) && !value.includes("--glowyx-if-"))
      raw[place === "dark" ? "dark" : "light"].set(name, value);
  };

  for (let at = 0; at < css.length; at++) {
    const sign = css.charAt(at);
    if (sign === "/" && css.charAt(at + 1) === "*") {
      piece += css.slice(from, at);
      const end = css.indexOf("*/", at + 2);
      from = end < 0 ? css.length : end + 2;
      at = from - 1;
    } else if (sign === '"' || sign === "'") {
      // To its end, or to that of the line for one that was never closed.
      for (at++; at < css.length && css.charAt(at) !== sign && css.charAt(at) !== "\n"; at++)
        if (css.charAt(at) === "\\") at++;
    } else if (sign === "(") depth++;
    else if (sign === ")") depth = Math.max(0, depth - 1);
    else if (depth === 0 && (sign === ";" || sign === "{" || sign === "}")) {
      const text = take(at);
      from = at + 1;
      if (sign === "{") {
        const prelude = text.length > LONGEST * 4 ? "" : text.replace(/\s+/g, " ");
        const place = placeOf(prelude, open.at(-1));
        if (place === "off" && open.at(-1) !== "off") ignore(prelude);
        open.push(place);
      } else {
        declare(text);
        if (sign === "}") open.pop();
      }
    }
  }
  return classed.light.size + classed.dark.size > 0 ? classed : plain;
}

const isObject = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const at = (value: unknown, ...path: string[]): unknown =>
  path.reduce<unknown>(
    (now, key) => (isObject(now) && Object.hasOwn(now, key) ? now[key] : undefined),
    value,
  );
const listOf = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

/** The value of a design token as CSS. */
function tokenText(value: unknown): string | undefined {
  if (typeof value === "string") {
    // `{color.primary}` stands for another token.
    const alias = /^\{(?:[^{}.]{1,100}\.){0,8}([\w-]{1,100})\}$/.exec(value.slice(0, 1000))?.[1];
    return alias ? `var(--${alias})` : value;
  }
  if (typeof value === "number") return String(value);
  if (Array.isArray(value)) {
    const all = value.slice(0, 20).map(tokenText);
    return all.includes(undefined) ? undefined : all.join(", ");
  }
  if (!isObject(value)) return undefined;
  const { colorSpace, components, alpha, hex, offsetX, offsetY, blur, spread, color, inset } =
    value;
  if (offsetX !== undefined) {
    const parts = [offsetX, offsetY, blur ?? 0, spread ?? 0, color].map(tokenText);
    if (parts.includes(undefined)) return undefined;
    // A spread that isn't there is left out, so a shadow comes back as it was written.
    if (Number.parseFloat(parts[3] ?? "") === 0) parts.splice(3, 1);
    return [inset === true && "inset", ...parts].filter(Boolean).join(" ");
  }
  if (Array.isArray(components)) {
    const [a = 0, b = 0, c = 0] = components.slice(0, 3).map((one) => (one === "none" ? 0 : one));
    const end = typeof alpha === "number" && alpha < 1 ? ` / ${alpha})` : ")";
    if (![a, b, c].every((one) => typeof one === "number" && Number.isFinite(one)))
      return undefined;
    if (colorSpace === "oklch") return `oklch(${a} ${b} ${c}${end}`;
    if (colorSpace === "srgb") return `rgb(${a * 255} ${b * 255} ${c * 255}${end}`;
    if (colorSpace === "hsl") return `hsl(${a} ${b}% ${c}%${end}`;
    return typeof hex === "string" ? hex : undefined;
  }
  return typeof value.value === "number" && typeof value.unit === "string"
    ? `${value.value}${value.unit}`
    : undefined;
}

/** Reads a registry item, a file with `light` and `dark`, or one of design tokens. */
function readJson(file: Json, isKnown: (name: string) => boolean): Raw {
  const raw: Raw = { light: new Map(), dark: new Map() };
  const vars = isObject(file.cssVars) ? file.cssVars : file;
  if (
    modes.some((mode) => Object.values(at(vars, mode) ?? {}).some((one) => typeof one === "string"))
  ) {
    for (const mode of modes)
      for (const [name, value] of Object.entries(at(vars, mode) ?? {}))
        if (typeof value === "string") raw[mode].set(name.replace(/^--/, ""), value);
    return raw;
  }

  const walk = (group: Json, mode: Mode, path: readonly string[]) => {
    for (const [key, one] of Object.entries(group)) {
      if (!isObject(one) || key.startsWith("$")) continue;
      const here = [...path, key];
      const value = Object.hasOwn(one, "$value") ? tokenText(one.$value) : undefined;
      if (value !== undefined) {
        // `color.primary.foreground` is `primary-foreground`, and `theme.primary` is `primary`.
        const names = here.map((_, from) => here.slice(from).join("-"));
        raw[mode].set(names.find(isKnown) ?? key, value);
      } else if (here.length < 12) walk(one, mode, here);
    }
  };
  const sets = at(file, "sets");
  const contexts = Object.values(at(file, "modifiers") ?? {}).map((one) => at(one, "contexts"));
  const sources = isObject(sets)
    ? [
        ...Object.values(sets).map((set) => ["light", at(set, "sources")] as const),
        ...modes.flatMap((mode) => contexts.map((one) => [mode, at(one, mode)] as const)),
      ]
    : [["light", [file]] as const];
  for (const [mode, list] of sources)
    for (const one of listOf(list)) if (isObject(one)) walk(one, mode, []);
  return raw;
}

/** A value with the variables in it looked up, as far as the text has them. */
function resolved(value: string, raw: Raw, mode: Mode): string {
  let now = value;
  for (let round = 0; round < 8 && now.length <= LONGEST && now.includes("var("); round++)
    now = now
      // What a theme's own source goes before, in the stylesheet of this library.
      .replace(/^var\(--glowyx-(?:light|dark)-[\w-]+,\s?([\s\S]*)\)$/, "$1")
      .replace(/var\( ?--([\w-]+) ?\)/g, (whole, name: string) => {
        const found = (mode === "dark" ? raw.dark.get(name) : undefined) ?? raw.light.get(name);
        // What is too long for a value isn't made longer still.
        return found !== undefined && found.length <= LONGEST ? found : whole;
      });
  return now;
}

/** The text that stands on a colour, and that colour. */
const groundOf = (name: string) =>
  name === "foreground"
    ? "background"
    : name === "muted-foreground"
      ? undefined
      : (/^(.+)-foreground$/.exec(name)?.[1] ??
        name.replace(/^(chart(?:-scale|-diverging)?)-on-(\d+)$/, "$1-$2"));

/**
 * Reads a theme that somebody pastes: the CSS of this library in each of its forms, a shadcn project's with
 * colours in any form, also as bare channels of HSL, a registry item, or a file of design tokens. It never
 * fails: `missing` and `ignored` say what it made of the text.
 *
 * Whatever the text leaves out is made to go with the rest, as `deriveTheme` makes it. What it does say stays
 * as it is, readable or not: `checkTheme` tells.
 */
export function parseTheme(text: string): ParsedTheme {
  const ignored = new Set<string>();
  const ignore = (what: string) => {
    if (ignored.size < 200 && what) ignored.add(what.length > 80 ? `${what.slice(0, 79)}…` : what);
  };
  const standard = deriveTheme({ primary: "#2351de" });
  const known: ReadonlySet<string> = new Set(tokenNames);
  const isKnown = (name: string) => known.has(`--${name}`);

  let file: unknown;
  if (/^\s*\{/.test(text)) {
    try {
      file = JSON.parse(text);
    } catch {
      // Then it is read as a stylesheet, and most likely has nothing in it.
    }
  }
  const raw = isObject(file) ? readJson(file, isKnown) : readCss(text, ignore);

  const read = (mode: Mode, name = "") => {
    const value = raw[mode].get(name) ?? raw.light.get(name);
    return value === undefined ? undefined : valueText(resolved(value, raw, mode));
  };
  /** The Sidebar's colours are written anew, so those that say nothing else needn't be kept. */
  const isCopy = (name: string) =>
    Object.hasOwn(SIDEBAR, name) &&
    modes.every((mode) => read(mode, name) === read(mode, SIDEBAR[name]));
  const stated: ThemeValues = { light: {}, dark: {} };
  for (const mode of modes) {
    // In the order of the default theme, or a theme that is read and written again would change its places.
    const names = new Set([...Object.keys(standard.light), ...raw[mode].keys()]);
    for (const name of names) {
      if (!raw[mode].has(name) || isCopy(name)) continue;
      const value = isKnown(name) ? read(mode, name) : undefined;
      if (value === undefined) ignore(`--${name}`);
      else stated[mode][name] = value;
    }
  }

  const either = (name: string) =>
    [stated.light[name], stated.dark[name]].find((value) => value && !value.includes("/"));
  const made = deriveTheme({
    primary: either("primary") ?? "#2351de",
    background: either("background"),
    radius: 1,
  });
  const missing: ParsedTheme["missing"] = { light: [], dark: [] };
  const theme: ThemeValues = { light: {}, dark: {} };
  const isEmpty = (mode: Mode) => Object.keys(stated[mode]).length === 0;
  for (const mode of modes) {
    // As in CSS, the night has what the day says, unless the text knows no night.
    const has = (name: string) =>
      Object.hasOwn(stated[mode], name) ||
      (mode === "dark" && !isEmpty("dark") && Object.hasOwn(stated.light, name));
    for (const [name, value] of Object.entries(made[mode])) {
      const own = stated[mode][name];
      if (own !== undefined) theme[mode][name] = own;
      else if (!has(name)) {
        missing[mode].push(name);
        const ground = parseColor(stated[mode][groundOf(name) ?? ""] ?? "");
        const ink = (hex: string) => parseColor(hex) as AnyColor;
        theme[mode][name] = !ground
          ? value
          : contrastRatio(ink("#fff"), ground) >= contrastRatio(ink("#000"), ground)
            ? "oklch(1 0 0)"
            : "oklch(0 0 0)";
      }
    }
    for (const [name, value] of Object.entries(stated[mode])) theme[mode][name] ??= value;
  }
  return { theme, missing, ignored: [...ignored] };
}
