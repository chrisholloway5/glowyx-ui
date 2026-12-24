/** What the tests of the colour presets measure: every pair of colours that a theme is held to. */
import { formatCss, parse } from "culori";
import { checkPair, type PairResult } from "../../../packages/ui/src/lib/contrast-check.ts";
import { everyLook, type Look, resolveColor } from "../resolve.ts";
import { loadGroups } from "../tokens.ts";

export type Values = Look["values"];

const groups = loadGroups();
const tokens = groups.flatMap((group) => group.tokens);

/** The themes that are there, by day and by night. The wireframe mode takes no colours from a preset. */
export const themeLooks = everyLook(groups).filter(({ name }) => !name.includes("wireframe"));

/** A see-through surface has the page, a card or a popup below it: each is a surface of its own. */
function surfaces(name: string, values: Values): string[] {
  const surface = resolveColor(`var(--${name})`, values);
  const { alpha = 1, ...solid } = parse(surface) ?? { mode: "rgb", r: 0, g: 0, b: 0 };
  if (alpha === 1) return [surface];
  return ["background", "card", "popover"].map((below) =>
    resolveColor(
      `color-mix(in srgb, ${formatCss(solid)} ${alpha * 100}%, var(--${below}))`,
      values,
    ),
  );
}

export interface Measured extends PairResult {
  use: "text" | "edge";
  /** "primary-foreground on primary" */
  pair: string;
}

/** All pairs that the lists `text` and `edge` of the variables name, the worst on top. */
export const measured = (values: Values): Measured[] =>
  tokens
    .flatMap((token) =>
      (["text", "edge"] as const).flatMap((use) =>
        (token[use] ?? []).flatMap((partner) =>
          surfaces(partner, values).map((surface) => ({
            use,
            pair: `${token.name} on ${partner}`,
            ...checkPair(resolveColor(`var(--${token.name})`, values), surface, use),
          })),
        ),
      ),
    )
    .sort((a, b) => a.ratio - b.ratio);

/** Those that fall short, as "text primary on card: 4.21". */
export const weak = (values: Values, least = { text: 4.5, edge: 3 }): string[] =>
  measured(values)
    .filter(({ use, ratio }) => ratio < least[use])
    .map(({ use, pair, ratio }) => `${use} ${pair}: ${ratio.toFixed(2)}`);

export const ratioOf = (text: string, surface: string, values: Values) =>
  checkPair(resolveColor(text, values), resolveColor(surface, values)).ratio;
