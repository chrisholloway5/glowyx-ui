/**
 * themes/mode-contrast.css: a theme with more contrast, for who asks the system or the app for it. It keeps
 * the hues of the theme, and moves everything towards its text colour until words have 7:1 and lines 4.5:1.
 *
 * It works from the theme's sources, so one file serves every theme, brand, grey and night. The colours of a
 * chart stay as they are: they have 3:1 already, and closer to the text they would come closer to each other.
 */
import { defaultValues, loadGroups, type Mode } from "../tokens.ts";
import { eitherWay, ladder, themed } from "../write-css.ts";
import { rule } from "./colour-css.ts";

/** Words of every kind take the text colour: anything paler misses 7:1 in a theme with coloured surfaces. */
export const words = ["card", "popover", "muted", "secondary", "accent"].map(
  (surface) => `${surface}-foreground`,
);

/** The quiet fills lose half their tint, and get a line instead. */
export const fills = ["muted", "secondary", "accent"];

/**
 * How much of its own colour a filled tone keeps by day and by night, in percent. The rest is the text
 * colour, and its label is the page. Yellow is light already, so it needs more by day and nothing by night.
 */
export const tones: Readonly<Record<string, Shares>> = {
  primary: [50, 50],
  destructive: [50, 50],
  success: [50, 50],
  warning: [30, 100],
  info: [50, 50],
};
/** Under the pointer and pressed, a tone goes on towards the text, so its label gets clearer. */
const states = { hover: 0.7, active: 0.4 };

/**
 * The share of the text colour in every line and in the edge of a field, in percent. A switch that is off and
 * the rest of a slider are filled with the same: any darker, and they would look like what is on.
 */
export const line = 60;

/** Code takes these from the series of a chart, with less of the text in them than 7:1 needs. */
const code = {
  "code-string": "chart-2",
  "code-number": "chart-3",
  "code-type": "chart-4",
  "code-property": "chart-5",
};

const defaults = defaultValues(loadGroups());
/** The theme's own, or else the default theme's. */
const own = (token: string, mode: Mode) =>
  `var(--glowyx-${mode}-${token}, ${defaults[mode][token]})`;
const mix = (one: string, other: string) => `color-mix(in oklab, ${one}, ${other})`;

const text = "var(--foreground)";
const page = "var(--background)";

type Shares = readonly [light: number, dark: number];
/** "red 50%": a colour of the theme and how much of it stays. */
type Part = (token: string, shares: Shares) => string;

function values(part: Part): Record<string, string> {
  const tone = (token: string, state = 1) => {
    const [light, dark] = tones[token] ?? [50, 50];
    return mix(part(token, [Math.round(light * state), Math.round(dark * state)]), text);
  };
  return Object.fromEntries([
    ...words.map((token) => [token, text]),
    ...fills.map((token) => [token, mix(part(token, [50, 50]), page)]),
    ...["border", "input"].map((token) => [token, mix(`${text} ${line}%`, page)]),
    ...Object.keys(tones).flatMap((token) => [
      [token, tone(token)],
      [`${token}-foreground`, page],
    ]),
    ...["primary", "destructive"].flatMap((token) =>
      Object.entries(states).map(([state, share]) => [`${token}-${state}`, tone(token, share)]),
    ),
    ...Object.entries(code).map(([token, chart]) => [token, mix(`var(--${chart}) 50%`, text)]),
    ["ring", "var(--primary)"],
    ["overlay", "oklch(0 0 0 / 0.7)"],
    ["popup-shadow", `0 0 0 1px ${text}`],
  ]);
}

/** What the mode makes of a theme by day or by night, as expressions over its sources, text and page. */
export const contrastValues = (mode: Mode) =>
  values((token, shares) => `${own(token, mode)} ${shares[mode === "light" ? 0 : 1]}%`);

/** The same for the mode that is on where the class stands. */
const lifted = () =>
  values((token, [light, dark]) =>
    light === dark
      ? `${eitherWay(own(token, "light"), own(token, "dark"))} ${light}%`
      : eitherWay(`${own(token, "light")} ${light}%`, `${own(token, "dark")} ${dark}%`),
  );

/** What the same variables are without the mode. A night around the part has its own rule for that. */
const plain = () =>
  Object.fromEntries(
    Object.keys(contrastValues("light")).map((token) => [
      token,
      token in code
        ? "initial"
        : defaults.light[token] === undefined
          ? themed(token)
          : eitherWay(own(token, "light"), own(token, "dark")),
    ]),
  );

/** The page's and the theme's main colour, for a section that gives --primary another value. */
const base = ["primary", "primary-foreground"].map(
  (token) => `--glowyx-base-${token}: var(--${token});`,
);
const said = (given: Readonly<Record<string, string>>) => [
  ...Object.entries(given).map(([token, value]) => `--${token}: ${value};`),
  ...base,
];

/** Whatever gives a part inside other colours: there the mode has to be said again. */
const changers = `:where(.dark, .light, ${["theme", "brand", "grays", "night", "signals"]
  .map((kind) => `[class*="${kind}-"]`)
  .join(", ")})`;

interface Way {
  /** The element that has the mode, on a page and in a shadow root. */
  on: readonly string[];
  /** Said behind a selector: only in the mode. */
  within: string;
  /** Said behind a selector: not where a part inside says `contrast-normal`. */
  butNot: string;
  /** A part that goes back. */
  back: readonly string[];
}

const NORMAL = ".contrast-normal";
const counted = ".contrast-more".repeat(ladder.contrast);
/** With `:root` or `:host` before it, this counts as often as the class does. */
const unless = `:not(${NORMAL})`.repeat(ladder.contrast - 1);

const ways: Readonly<Record<"class" | "system", Way>> = {
  class: {
    on: [`:host(${counted})`, counted],
    within: ":where(.contrast-more, .contrast-more *, :host(.contrast-more) *)",
    butNot: `:where(:not(${NORMAL}, .contrast-more ${NORMAL} *, :host(.contrast-more) ${NORMAL} *))`,
    back: [`:where(.contrast-more, :host(.contrast-more)) ${NORMAL}`],
  },
  system: {
    on: [`:host(${unless})`, `:root${unless}`],
    within: `:where(:root:not(${NORMAL}), :root:not(${NORMAL}) *, :host(:not(${NORMAL})) *)`,
    butNot: `:where(:not(${NORMAL}, ${NORMAL} *))`,
    back: [`:where(:host(:not(${NORMAL})), :root:not(${NORMAL})) ${NORMAL}`],
  },
};

/** The variables, and a line for the quiet fills that have no shadow of their own. */
const colours = ({ on, within, butNot, back }: Way) =>
  [
    rule([...on, ...on.map((each) => `${each} ${changers}${butNot}`)], said(lifted())),
    rule(back, said(plain())),
    rule(
      [`:where(.bg-muted, .bg-secondary, .bg-accent)${within}${butNot}`],
      ["box-shadow: inset 0 0 0 1px var(--border);"],
    ),
  ].join("\n\n");

const off = ':is(:disabled, [data-disabled], [aria-disabled="true"])';
/** What no variable reaches. It has to win over the components' own classes, so it is in no layer. */
const details = ({ within, butNot }: Way) =>
  [
    ["Links", ':is(a, button)[class*="hover:underline"]', ["text-decoration-line: underline;"]],
    [
      "What is out of use, which has half its colour otherwise",
      `:is([class*="disabled:opacity-50"], [class*="disabled:not-aria-busy:opacity-50"])${off}:not([aria-busy="true"])`,
      ["opacity: 70%;"],
    ],
    [
      "Glass",
      '[class*="glass-"]',
      ["--glowyx-glass-alpha: 200%;", "--tw-inset-shadow: inset 0 0 0 1px var(--input);"],
    ],
  ]
    .map(
      ([about, selector, declarations]) =>
        `/* ${about}. */\n${rule([`${selector}${within}${butNot}`], declarations as string[])}`,
    )
    .join("\n\n");

export const contrastCss = () => `/*
 * More contrast for any theme, by day and by night: words have 7:1 or more, and lines 4.5:1. The hues stay.
 *
 * It works by itself where somebody asks their system for more contrast. The class \`contrast-more\` turns
 * it on for the page or for any part, and \`contrast-normal\` off, for an app that has a setting of its own.
 * The colours of a chart stay. Windows' forced colours are something else, and nothing here touches them.
 *
 * Written by \`node scripts/theme/presets/colour-files.ts\` from contrast.ts. Don't edit it.
 */
@layer theme {
${colours(ways.class)}

@media (prefers-contrast: more) {
${colours(ways.system)}
}
}

@media (forced-colors: none) {
${details(ways.class)}

@media (prefers-contrast: more) {
${details(ways.system)}
}
}
`;
