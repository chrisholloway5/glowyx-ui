import { createElement, type ReactElement } from "react";
import { type AnyColor, contrastRatio, convertColor, parseColor } from "./color-math.js";

/*
 * Kept free of "use client", so that a page can write its look on the server. The components stay as
 * they are: a look only gives the variables that they read other values.
 */

/** A colour as the tokens have it: "oklch(0.5 0.22 265)". */
export type LookColor = `oklch(${string})`;

/** The default theme's colours, for checkPageLook alone: an app that doesn't check leaves them out. */
const usualLight = {
  background: "oklch(0.99 0.003 260)",
  foreground: "oklch(0.18 0.02 265)",
  card: "oklch(1 0 0)",
  "card-foreground": "oklch(0.18 0.02 265)",
  popover: "oklch(1 0 0)",
  "popover-foreground": "oklch(0.18 0.02 265)",
  primary: "oklch(0.5 0.22 265)",
  "primary-foreground": "oklch(0.99 0.004 265)",
  secondary: "oklch(0.95 0.01 265)",
  "secondary-foreground": "oklch(0.18 0.02 265)",
  muted: "oklch(0.955 0.006 265)",
  "muted-foreground": "oklch(0.47 0.02 265)",
  accent: "oklch(0.94 0.04 30)",
  "accent-foreground": "oklch(0.42 0.14 30)",
  destructive: "oklch(0.53 0.21 27)",
  "destructive-foreground": "oklch(0.99 0.004 27)",
  border: "oklch(0.9 0.008 265)",
  input: "oklch(0.65 0.015 265)",
  ring: "oklch(0.55 0.22 265)",
  success: "oklch(0.5 0.13 150)",
  "success-foreground": "oklch(0.99 0.004 150)",
  warning: "oklch(0.84 0.16 85)",
  "warning-foreground": "oklch(0.26 0.05 70)",
  info: "oklch(0.5 0.14 230)",
  "info-foreground": "oklch(0.99 0.004 230)",
  "glow-1": "oklch(0.58 0.22 265)",
  "glow-2": "oklch(0.7 0.19 30)",
  "glow-3": "oklch(0.87 0.16 95)",
  "chart-1": "oklch(0.5 0.22 265)",
  "chart-2": "oklch(0.59 0.17 38)",
  "chart-3": "oklch(0.65 0.13 82)",
  "chart-4": "oklch(0.6 0.09 195)",
  "chart-5": "oklch(0.42 0.14 330)",
  overlay: "oklch(0.18 0.02 265 / 0.22)",
} as const satisfies Readonly<Record<string, LookColor>>;

/** A colour of the theme, named as in its variable without the two dashes. */
export type LookToken = keyof typeof usualLight;

const usualDark: Readonly<Record<LookToken, LookColor>> = {
  background: "oklch(0.15 0.01 265)",
  foreground: "oklch(0.97 0.004 265)",
  card: "oklch(0.19 0.012 265)",
  "card-foreground": "oklch(0.97 0.004 265)",
  popover: "oklch(0.21 0.012 265)",
  "popover-foreground": "oklch(0.97 0.004 265)",
  primary: "oklch(0.7 0.16 265)",
  "primary-foreground": "oklch(0.15 0.03 265)",
  secondary: "oklch(0.28 0.012 265)",
  "secondary-foreground": "oklch(0.97 0.004 265)",
  muted: "oklch(0.27 0.01 265)",
  "muted-foreground": "oklch(0.73 0.015 265)",
  accent: "oklch(0.3 0.06 30)",
  "accent-foreground": "oklch(0.91 0.05 30)",
  destructive: "oklch(0.67 0.2 27)",
  "destructive-foreground": "oklch(0.15 0.03 27)",
  border: "oklch(0.32 0.012 265)",
  input: "oklch(0.52 0.015 265)",
  ring: "oklch(0.7 0.16 265)",
  success: "oklch(0.75 0.15 150)",
  "success-foreground": "oklch(0.18 0.04 150)",
  warning: "oklch(0.85 0.15 85)",
  "warning-foreground": "oklch(0.24 0.05 70)",
  info: "oklch(0.73 0.12 230)",
  "info-foreground": "oklch(0.17 0.03 230)",
  "glow-1": "oklch(0.7 0.18 265)",
  "glow-2": "oklch(0.76 0.16 30)",
  "glow-3": "oklch(0.88 0.15 95)",
  "chart-1": "oklch(0.7 0.16 265)",
  "chart-2": "oklch(0.72 0.15 38)",
  "chart-3": "oklch(0.87 0.14 90)",
  "chart-4": "oklch(0.8 0.1 190)",
  "chart-5": "oklch(0.6 0.15 330)",
  overlay: "oklch(0 0 0 / 0.6)",
};

/** Some of the theme's colours. Those left out stay the app's. */
export type LookColors = { readonly [Token in LookToken]?: LookColor | undefined };

export interface PageLook {
  /** Tells it from other looks on the same page, so give two looks two names. */
  name: string;
  light: LookColors;
  /** Names every colour that `light` names, or light ones would stand on dark ground. */
  dark: LookColors;
  /** The corner that all others are reckoned from: "0.5rem", or "0" for square ones. */
  radius?: string | undefined;
  /** The headings' typeface, as `font-family` takes it: `"Fraunces", Georgia, serif`. Load the font yourself. */
  displayFont?: string | undefined;
  /** The same for everything else. */
  textFont?: string | undefined;
  /** The same for code. */
  monoFont?: string | undefined;
}

// TypeScript has it by itself since 5.4. The type check of an app with an older one reads this file too.
type NoInfer<T> = [T][T extends unknown ? 0 : never];

/** What `definePageLook` takes: a look whose `dark` has every colour that its `light` has. */
export type PageLookInput<Token extends LookToken> = Omit<PageLook, "light" | "dark"> & {
  light: { readonly [Light in Token]: LookColor };
  dark: LookColors & { readonly [Light in NoInfer<Token>]: LookColor };
};

/**
 * Where a look holds. "document": the whole page, with the dialogs and menus at the end of its body.
 * "element": only inside elements with `data-page-look={look.name}`; popups keep the app's colours.
 */
export type PageLookScope = "document" | "element";

/**
 * A value that is safe in a style element. That text isn't escaped, so a tag, or a bracket or a quotation mark
 * that stays open, would end or swallow what comes after it. `what` names the value in the error.
 */
export function cssValue(value: string, what: string): string {
  let bare = value.replace(/"[^"]*"|'[^']*'/g, "");
  // From the inside out, until only what has no partner is left.
  for (let before = ""; before !== bare; ) {
    before = bare;
    bare = bare.replace(/\([^()[\]]*\)|\[[^()[\]]*\]/g, "");
  }
  if (!value.trim() || /[<{};\\\n\r\f]|\/\*/.test(value) || /["'()[\]]/.test(bare)) {
    throw new Error(`${what} can't be ${JSON.stringify(value)}: that is no single value of CSS.`);
  }
  return value;
}

/** The same for a length. A 0 gets a unit, without which `calc()` can't add to it. Any other number needs its own. */
export function cssLength(value: string, what: string): string {
  if (/^\s*0+(\.0*)?\s*$/.test(value)) return "0rem";
  if (/^\s*[+-]?[\d.]+\s*$/.test(value)) {
    throw new Error(
      `${what} can't be ${JSON.stringify(value)}: a length has a unit, as "4rem" has.`,
    );
  }
  return cssValue(value, what);
}

/** The same for a typeface. next/font often loads one into the very variable that a look sets. */
function cssFont(value: string, variable: string, what: string): string {
  if (new RegExp(`var\\(\\s*${variable}\\s*[,)]`).test(value)) {
    throw new Error(
      `${what} can't read ${variable}, which it sets itself. Load the font into a variable with another name.`,
    );
  }
  return `${variable}:${cssValue(value, what)};`;
}

/** Any text between the quotation marks of a selector. */
export const cssName = (text: string) =>
  text.replace(/[^\w .%-]/gu, (sign) => `\\${sign.codePointAt(0)?.toString(16)} `);

const inWireframe = ".wireframe,.wireframe *";

function colorsOf(look: PageLook, mode: "light" | "dark"): string {
  return Object.entries(look[mode])
    .map(([token, color]) => {
      if (color === undefined) return "";
      const what = `The colour "${token}" of the look "${look.name}"`;
      if (!/^[\w-]+$/.test(token) || !/^oklch\([\w\s.%+/-]+\)$/.test(color)) {
        throw new Error(
          `${what} can't be ${JSON.stringify(color)}. Write it like "oklch(0.5 0.22 265)".`,
        );
      }
      return `--${token}:${color};`;
    })
    .join("");
}

/**
 * The rules of a look. They stand in no layer and count at least double, so they win over a theme and
 * over an app's own `:root` and `.dark`. An element that is dark, or light, by itself gets the colours
 * again, or it would fall back to the app's. Nothing is written for the wireframe mode.
 */
function rulesOf(look: PageLook, scope: PageLookScope): string {
  const whole = scope === "document";
  const frame = `[data-page-look="${cssName(look.name)}"]`;
  const page = whole ? ":root:not(.wireframe)" : `${frame}:not(${inWireframe})`;
  const inside = whole ? "" : `${frame} `;
  const light = [page, `${inside}.light:not(${inWireframe})`];
  const dark = [`${inside}.dark:not(${inWireframe})`];
  if (!whole) {
    // Dark by something around it, unless a light part of a dark page lies between.
    dark.push(
      `.dark ${frame}:not(${inWireframe},.dark .light,.dark .light *)`,
      `${frame}.dark:not(${inWireframe})`,
    );
  }

  const { radius, displayFont, textFont, monoFont } = look;
  const value = (name: "radius" | "displayFont" | "textFont" | "monoFont") =>
    `The ${name} of the look "${look.name}"`;
  const fonts = [
    displayFont !== undefined && cssFont(displayFont, "--font-heading", value("displayFont")),
    monoFont !== undefined && cssFont(monoFont, "--font-mono", value("monoFont")),
    textFont !== undefined &&
      `${cssFont(textFont, "--font-sans", value("textFont"))}font-family:${textFont};`,
  ]
    .filter(Boolean)
    .join("");
  const corner = radius === undefined ? "" : `--radius:${cssLength(radius, value("radius"))};`;
  // On the body too: an app has its own typeface there, and often the variable of a font it loads.
  const typed = whole ? `${page},${page} body` : page;
  // In a layer, so that a class such as font-sans still wins on a heading.
  const families = [
    displayFont !== undefined &&
      `:where(${typed}) :where(h1,h2,h3,h4,h5,h6){font-family:var(--glowyx-font-heading,var(--font-heading))}`,
    monoFont !== undefined &&
      `:where(${typed}) :is(code,kbd,pre,samp){font-family:var(--font-mono,monospace)}`,
  ]
    .filter(Boolean)
    .join("");

  return [
    [light.join(), colorsOf(look, "light")],
    [dark.join(), colorsOf(look, "dark")],
    [page, corner],
    [typed, fonts],
    ["@layer base", families],
  ]
    .filter(([, text]) => text)
    .map(([selector, text]) => `${selector}{${text}}`)
    .join("\n");
}

/**
 * A look of a page: its colours by day and by night, its corners and its typefaces. A colour given
 * for one mode alone, a misspelt one and a value that isn't CSS are errors here, where the look is written.
 *
 * ```tsx
 * export const paperLook = definePageLook({
 *   name: "paper",
 *   light: { background: "oklch(0.98 0.01 85)", primary: "oklch(0.45 0.12 40)" },
 *   dark: { background: "oklch(0.17 0.01 60)", primary: "oklch(0.78 0.1 55)" },
 *   radius: "0.25rem",
 *   displayFont: "var(--font-fraunces), Georgia, serif",
 * });
 * ```
 */
export function definePageLook<Token extends LookToken>(look: PageLookInput<Token>): PageLook {
  const { name, light, dark }: PageLook = look;
  for (const token of Object.keys(light) as LookToken[]) {
    if (light[token] !== undefined && dark[token] === undefined) {
      throw new Error(`The look "${name}" has a light "${token}" and no dark one.`);
    }
  }
  rulesOf(look, "document");
  return look;
}

export interface PageLookStyleProps {
  look: PageLook;
  /** Default "document". */
  scope?: PageLookScope | undefined;
  /** The nonce of a page with a content security policy. */
  nonce?: string | undefined;
}

/**
 * Writes a look into the page, in the place where it stands, and takes it away when it goes. Without
 * `href` and `precedence`: React 19 moves such a style to the head and leaves it there, and the next
 * page would keep this one's colours. Two looks for the whole document at once are a mistake: the
 * later one wins.
 */
export function PageLookStyle({
  look,
  scope = "document",
  nonce,
}: PageLookStyleProps): ReactElement {
  return createElement("style", {
    "data-slot": "page-look",
    nonce,
    // Browsers hide a nonce from scripts, so React would find another one than it wrote.
    suppressHydrationWarning: nonce !== undefined,
    // As a child, the quotation marks of a typeface would arrive as &quot;.
    dangerouslySetInnerHTML: { __html: rulesOf(look, scope) },
  });
}

/** A colour that is too faint on another. */
export interface PageLookProblem {
  mode: "light" | "dark";
  /** The colour of the text or the mark. */
  color: LookToken;
  /** What it stands on. */
  on: LookToken;
  /** The contrast it has, rounded down. */
  ratio: number;
  /** The contrast it needs: 4.5 for text, 3 for a control's edge, the focus ring and charts. */
  needed: number;
}

const surfaces = ["background", "card", "popover"] as const;
const grounds = [...surfaces, "muted"] as const;
type Pairs = { readonly [Token in LookToken]?: readonly LookToken[] };

/** Words, and what the components set them on. */
const texts: Pairs = {
  foreground: grounds,
  "card-foreground": ["card"],
  "popover-foreground": ["popover", "muted"],
  "muted-foreground": grounds,
  primary: surfaces, // links, and the small line above a title
  destructive: grounds,
  "primary-foreground": ["primary"],
  "secondary-foreground": ["secondary"],
  "accent-foreground": ["accent"],
  "destructive-foreground": ["destructive"],
  "success-foreground": ["success"],
  "warning-foreground": ["warning"],
  "info-foreground": ["info"],
};

/** What isn't text and has to be seen. */
const marks: Pairs = {
  ring: grounds,
  input: surfaces,
  primary: ["muted"], // progress on its track
  "chart-1": surfaces,
  "chart-2": surfaces,
  "chart-3": surfaces,
  "chart-4": surfaces,
  "chart-5": surfaces,
};

/** The lights that Gradient Text writes with, and how much is left of them: the rest is the text colour. */
const lights = { "glow-1": 0.9, "glow-2": 0.7 } as const;

/** `share` of one colour in another, as `color-mix(in oklab, …)` has it. */
function mix(one: AnyColor, other: AnyColor, share: number): AnyColor {
  const [a, b] = [one, other].map((color) => {
    const { l, c, h } = convertColor(color, "oklch");
    const angle = (h * Math.PI) / 180;
    return [l, c * Math.cos(angle), c * Math.sin(angle)];
  });
  const [l = 0, x = 0, y = 0] = (a ?? []).map(
    (part, i) => part * share + (b?.[i] ?? 0) * (1 - share),
  );
  return {
    space: "oklch",
    l,
    c: Math.hypot(x, y),
    h: (Math.atan2(y, x) * 180) / Math.PI,
    alpha: 1,
  };
}

/**
 * The colours of a look that are too faint on each other, in both modes: none is what a test of the
 * look expects. Colours that the look leaves out are the default theme's; give `app` where yours differ.
 * A dark section on a light page has the dark colours, so it is checked as well.
 *
 * ```ts
 * expect(checkPageLook(paperLook)).toEqual([]);
 * ```
 */
export function checkPageLook(
  look: PageLook,
  app?: { light?: LookColors | undefined; dark?: LookColors | undefined },
): PageLookProblem[] {
  return (["light", "dark"] as const).flatMap((mode) => {
    const usual = mode === "light" ? usualLight : usualDark;
    const read = (token: LookToken): AnyColor => {
      const text = look[mode][token] ?? app?.[mode]?.[token] ?? usual[token];
      const color = parseColor(text);
      if (!color) {
        throw new Error(
          `"${token}" of the look "${look.name}" is no colour: ${JSON.stringify(text)}`,
        );
      }
      return color;
    };
    const problems: PageLookProblem[] = [];
    const check = (color: LookToken, seen: AnyColor, on: LookToken, needed: number) => {
      const ratio = contrastRatio(seen, read(on));
      if (ratio < needed) {
        problems.push({ mode, color, on, ratio: Math.floor(ratio * 100) / 100, needed });
      }
    };
    const checkAll = (pairs: Pairs, needed: number) => {
      for (const [color, all] of Object.entries(pairs) as [LookToken, readonly LookToken[]][]) {
        for (const on of all) check(color, read(color), on, needed);
      }
    };
    checkAll(texts, 4.5);
    checkAll(marks, 3);
    for (const light of ["glow-1", "glow-2"] as const) {
      const words = mix(read(light), read("foreground"), lights[light]);
      for (const on of ["background", "card", "muted"] as const) check(light, words, on, 4.5);
    }
    return problems;
  });
}
