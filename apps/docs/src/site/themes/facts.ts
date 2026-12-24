/** What the gallery sorts and filters themes by, read from their colours. Plain Node reads this too. */
import { readOklch } from "../../theme/color.ts";
import { type PairContrast, pairsOf } from "../../theme/pairs.ts";
import { inMode, type ThemeTokens } from "../../theme/theme-file.ts";
import { type Corner, type Hue, hues } from "./hues.ts";

/** Below this chroma nobody names a colour. */
const GREY = 0.04;
/** The contrast that WCAG's strictest level asks of words. */
const STRICT = 7;

const wheel = (["pink", "violet", "blue", "teal", "green", "yellow", "orange", "red"] as const).map(
  (id) => [id, hues[id].from] as const,
);

export function hueOf(colour: string | undefined): Hue {
  const [, chroma = 0, angle = 0] = readOklch(colour) ?? [];
  if (chroma < GREY) return "grey";
  // The wheel's end, before red begins, is pink too.
  return wheel.find(([, from]) => angle >= from)?.[0] ?? "pink";
}

function cornerOf(radius: string | undefined): Corner {
  const rem = Number.parseFloat(radius ?? "") / (radius?.endsWith("px") ? 16 : 1);
  return rem <= 0.25 ? "square" : rem <= 0.75 ? "soft" : "round";
}

/** The pair of words and ground that is hardest to read. */
export const hardest = (pairs: readonly PairContrast[]): PairContrast | undefined =>
  pairs
    .filter(({ least }) => least === 4.5)
    .reduce<PairContrast | undefined>(
      (low, pair) => (!low || pair.ratio < low.ratio ? pair : low),
      undefined,
    );

export interface ThemeFacts {
  /** The main colour's, by day and by night: one or two. */
  hues: readonly Hue[];
  corner: Corner;
  /** Every word stands out at 7:1 or more, in both modes. */
  strict: boolean;
  /** Where the theme stands in the gallery: around the wheel, and what is grey last. */
  place: number;
}

export function factsOf(tokens: ThemeTokens): ThemeFacts {
  const modes = [inMode(tokens, "light"), inMode(tokens, "dark")];
  const colours = modes.map((values) => values["--primary"]);
  const main = colours
    .map((colour) => readOklch(colour) ?? ([0, 0, 0] as const))
    .reduce((most, colour) => (colour[1] > most[1] ? colour : most));
  const lowest = Math.min(...modes.map((values) => hardest(pairsOf(values))?.ratio ?? 0));
  // Red begins the wheel, so that pink ends it.
  const angle = (main[2] - hues.red.from + 360) % 360;
  return {
    hues: [...new Set(colours.map(hueOf))],
    corner: cornerOf(modes[0]?.["--radius"]),
    strict: lowest >= STRICT,
    place: main[1] < GREY ? 360 + (1 - main[0]) : angle,
  };
}
