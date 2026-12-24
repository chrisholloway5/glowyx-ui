/**
 * themes/preset-brand.css: eighteen main colours, one for each coloured family of ../color-scales.ts.
 *
 * Step 9 of a family can't simply be the button. White on it fails for orange, amber, yellow, lime, cyan and
 * sky, and yellow has no edge on white. So each fill was moved until its label and its edge held on every
 * surface of a light and of a dark page.
 */
import { themed } from "../write-css.ts";
import { onAny, onElement, rule, sheet, sources } from "./colour-css.ts";

type Three = readonly [fill: string, hover: string, press: string];

export interface Brand {
  hue: number;
  /** Lightness and chroma of the fill, under the pointer and pressed. */
  light: Three;
  dark: Three;
}

export const brands: Readonly<Record<string, Brand>> = {
  red: {
    hue: 25,
    light: ["0.561 0.21", "0.533 0.21", "0.503 0.208"],
    dark: ["0.768 0.137", "0.798 0.115", "0.834 0.091"],
  },
  vermilion: {
    hue: 37,
    light: ["0.556 0.19", "0.528 0.18", "0.494 0.169"],
    dark: ["0.768 0.14", "0.798 0.118", "0.836 0.092"],
  },
  orange: {
    hue: 52,
    light: ["0.547 0.144", "0.519 0.136", "0.487 0.128"],
    dark: ["0.764 0.157", "0.794 0.133", "0.832 0.105"],
  },
  amber: {
    hue: 72,
    light: ["0.541 0.118", "0.513 0.112", "0.481 0.105"],
    dark: ["0.8 0.165", "0.832 0.137", "0.872 0.102"],
  },
  yellow: {
    hue: 95,
    light: ["0.535 0.112", "0.507 0.106", "0.475 0.1"],
    dark: ["0.88 0.175", "0.916 0.133", "0.962 0.06"],
  },
  lime: {
    hue: 122,
    light: ["0.527 0.131", "0.499 0.124", "0.469 0.117"],
    dark: ["0.84 0.19", "0.876 0.19", "0.92 0.19"],
  },
  green: {
    hue: 146,
    light: ["0.519 0.16", "0.491 0.154", "0.461 0.144"],
    dark: ["0.736 0.16", "0.77 0.16", "0.808 0.16"],
  },
  emerald: {
    hue: 162,
    light: ["0.521 0.116", "0.493 0.11", "0.463 0.104"],
    dark: ["0.736 0.13", "0.77 0.13", "0.808 0.13"],
  },
  teal: {
    hue: 188,
    light: ["0.523 0.093", "0.495 0.088", "0.465 0.083"],
    dark: ["0.74 0.12", "0.774 0.12", "0.812 0.12"],
  },
  cyan: {
    hue: 212,
    light: ["0.526 0.094", "0.498 0.089", "0.468 0.084"],
    dark: ["0.74 0.12", "0.774 0.12", "0.812 0.12"],
  },
  sky: {
    hue: 233,
    light: ["0.529 0.112", "0.501 0.106", "0.471 0.1"],
    dark: ["0.748 0.13", "0.782 0.13", "0.822 0.107"],
  },
  blue: {
    hue: 252,
    light: ["0.536 0.164", "0.508 0.155", "0.476 0.146"],
    dark: ["0.752 0.131", "0.784 0.112", "0.824 0.09"],
  },
  cobalt: {
    hue: 265,
    light: ["0.52 0.22", "0.494 0.22", "0.464 0.22"],
    dark: ["0.756 0.124", "0.788 0.106", "0.826 0.086"],
  },
  indigo: {
    hue: 278,
    light: ["0.52 0.2", "0.494 0.2", "0.464 0.2"],
    dark: ["0.76 0.124", "0.792 0.106", "0.83 0.085"],
  },
  violet: {
    hue: 294,
    light: ["0.55 0.21", "0.524 0.21", "0.492 0.21"],
    dark: ["0.764 0.134", "0.796 0.114", "0.832 0.092"],
  },
  purple: {
    hue: 310,
    light: ["0.56 0.21", "0.532 0.21", "0.502 0.21"],
    dark: ["0.772 0.156", "0.802 0.134", "0.838 0.108"],
  },
  magenta: {
    hue: 338,
    light: ["0.564 0.22", "0.536 0.22", "0.506 0.22"],
    dark: ["0.776 0.185", "0.806 0.155", "0.84 0.123"],
  },
  rose: {
    hue: 8,
    light: ["0.561 0.2", "0.533 0.2", "0.503 0.2"],
    dark: ["0.772 0.139", "0.802 0.117", "0.838 0.092"],
  },
};

/** The label by day, and by night, where the fills are light. */
const label = { light: "0.99 0.004", dark: "0.17 0.03" };

/** What a brand gives of its own, by the name of the token. */
export const brandValues = ({ hue, ...brand }: Brand, mode: "light" | "dark") => ({
  primary: `oklch(${brand[mode][0]} ${hue})`,
  "primary-hover": `oklch(${brand[mode][1]} ${hue})`,
  "primary-active": `oklch(${brand[mode][2]} ${hue})`,
  "primary-foreground": `oklch(${label[mode]} ${hue})`,
});

/** What every brand works out of these: the ring is the fill, the first light the fill of the night. */
const shared = {
  ring: ["var(--glowyx-light-primary)", "var(--glowyx-dark-primary)"],
  "glow-1": ["var(--glowyx-dark-primary)", "var(--glowyx-dark-primary)"],
} as const;

const about = `
Brand colours: \`brand-<name>\` on html, or on any part of a page, gives buttons, links, switches, the focus
ring and the first light another colour, by day and by night. It goes over any theme and any grey: a
theme on the same element loses, one further inside keeps its own.

Written by \`node scripts/theme/presets/colour-files.ts\` from the table in brand.ts. Don't edit it.
`;

export const brandCss = () => {
  const names = Object.keys(brands);
  const own = Object.entries(brands).map(([name, brand]) => {
    const [light, dark] = [brandValues(brand, "light"), brandValues(brand, "dark")];
    const tokens = Object.keys(light) as (keyof typeof light)[];
    return rule(
      onElement(`brand-${name}`, 2),
      tokens.flatMap((token) => sources(token, light[token], dark[token])),
    );
  });
  const tokens = ["primary", "primary-hover", "primary-active", "primary-foreground"];
  return sheet(about, [
    ...own,
    rule(
      onAny(
        "brand-",
        names.map((name) => `brand-${name}`),
      ),
      [
        ...Object.entries(shared).flatMap(([token, [light, dark]]) => sources(token, light, dark)),
        ...[...tokens, ...Object.keys(shared)].map((token) => `--${token}: ${themed(token)};`),
        ...["primary", "primary-foreground"].map(
          (token) => `--glowyx-base-${token}: ${themed(token)};`,
        ),
      ],
    ),
  ]);
};
