/**
 * themes/preset-night.css: two other darks for any theme. Both are mixed from the theme's own colours for
 * the dark, so one file serves every theme.
 *
 * Lifting the surfaces alone would bring them closer to the words, the lines and the series of a chart, so
 * those move as well. A white label can't stand on a lifted series, and a black one can: a colour that is
 * 3:1 from a dark card, with a tenth of white in it, is light enough for black.
 */
import { defaultValues, loadGroups } from "../tokens.ts";
import { ladder } from "../write-css.ts";
import { rule, sheet } from "./colour-css.ts";

const charts = Array.from({ length: 12 }, (_, index) => index + 1);

/** What moves together. Each group has a variable that says how much of the theme's own colour stays. */
export const groups = {
  page: ["background"],
  card: ["card"],
  popup: ["popover"],
  fill: ["muted", "secondary"],
  accent: ["accent"],
  line: ["border"],
  mark: ["input", ...charts.map((number) => `chart-${number}`)],
  danger: ["destructive"],
  words: ["muted-foreground"],
  label: charts.map((number) => `chart-on-${number}`),
} as const satisfies Readonly<Record<string, readonly string[]>>;
type Group = keyof typeof groups;

interface Night {
  /** What the surfaces and the marks are mixed with. */
  with: "white" | "black";
  /** The share of the theme's own colour, in percent. */
  own: Readonly<Record<Group, number>>;
}

/**
 * How much of the danger colour stays at the least, for signals.ts to say: whiter, its orange would come
 * too close to its yellow.
 */
export const LEAST_DANGER = "--glowyx-dark-night-danger-least";

const all = { page: 100, card: 100, popup: 100, fill: 100, accent: 100, line: 100 };
export const nights: Readonly<Record<string, Night>> = {
  normal: { with: "black", own: { ...all, mark: 100, danger: 100, words: 100, label: 100 } },
  dim: {
    with: "white",
    own: {
      page: 95,
      card: 95,
      popup: 95,
      fill: 95,
      accent: 100,
      line: 95,
      mark: 90,
      danger: 90,
      words: 50,
      label: 0,
    },
  },
  black: {
    with: "black",
    own: {
      ...all,
      page: 0,
      card: 60,
      popup: 75,
      fill: 85,
      accent: 85,
      mark: 100,
      danger: 100,
      words: 100,
      label: 100,
    },
  },
};

const defaults = defaultValues(loadGroups()).dark;
/** The theme's own, or else the default theme's. */
const own = (token: string) => `var(--glowyx-dark-${token}, ${defaults[token]})`;

/** The words go towards the text, the labels towards black, and all else towards what the class says. */
const towards = (group: Group, to: string) =>
  group === "words" ? own("foreground") : group === "label" ? "black" : to;

const mix = (token: string, share: string, to: string) =>
  `color-mix(in oklab, ${own(token)} ${share}, ${to})`;

const entries = Object.entries(groups) as [Group, readonly string[]][];

/**
 * What a night makes of the colours of the dark, as expressions over the theme's sources. Of the danger
 * colour stays `leastDanger` percent or more.
 */
export const nightValues = (night: Night, leastDanger = 0): Record<string, string> =>
  Object.fromEntries(
    entries.flatMap(([group, tokens]) => {
      const share = Math.max(night.own[group], group === "danger" ? leastDanger : 0);
      return tokens.map((token) => [token, mix(token, `${share}%`, towards(group, night.with))]);
    }),
  );

const about = `
Nights: \`night-dim\` lifts the dark mode of any theme for long hours beside a lit room, \`night-black\` makes
the page true black for OLED screens, and \`night-normal\` takes a part back to the theme's own. They
stand on html or on any part, and change nothing by day.

A class only says how much of each colour stays. One rule mixes them, on the class itself and on whatever
gives a part inside other colours: \`dark\`, a theme, a grey. So the nearest night counts there too.

Written by \`node scripts/theme/presets/colour-files.ts\` from the table in night.ts. Don't edit it.
`;

const names = Object.keys(nights).map((name) => `.night-${name}`);
const any = `${'[class*="night-"]'.repeat(ladder.night - 1)}:is(${names.join(", ")})`;
/** In the dark, and with no word of its own on the mode: `light` gives its colours itself. */
const inDark = ":where(.dark, .dark *, :host(.dark) *):where(:not(.light))";
const inside = `:where(.dark, ${["theme", "grays", "signals", "contrast"]
  .map((kind) => `[class*="${kind}-"]`)
  .join(", ")})${inDark}`;

export const nightCss = () =>
  sheet(about, [
    ...Object.entries(nights).map(([name, night]) => {
      const counted = `.night-${name}`;
      return rule(
        [`:host(${counted})`, counted],
        [
          `--glowyx-dark-night-with: ${night.with};`,
          ...entries.map(([group]) => `--glowyx-dark-night-${group}: ${night.own[group]}%;`),
        ],
      );
    }),
    rule(
      [`:host(.dark${any})`, `${any}${inDark}`, `:host(${any}) ${inside}`, `${any} ${inside}`],
      entries.flatMap(([group, tokens]) =>
        tokens.map(
          (token) =>
            // By day it is what it would be without us. That needs no value of the default theme.
            `--${token}: var(--glowyx-if-light, var(--glowyx-light-${token}, inherit)) var(--glowyx-if-dark, ${mix(
              token,
              group === "danger"
                ? `max(var(--glowyx-dark-night-danger), var(${LEAST_DANGER}, 0%))`
                : `var(--glowyx-dark-night-${group})`,
              towards(group, "var(--glowyx-dark-night-with)"),
            )});`,
        ),
      ),
    ),
  ]);
