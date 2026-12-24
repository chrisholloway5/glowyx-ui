import type { PairContrast } from "../../theme/pairs.ts";

/** A ratio with one digit, cut and never rounded up: 4.49 isn't 4.5. */
export const cut = (ratio: number) => (Math.floor(ratio * 10) / 10).toFixed(1);

/** The lowest contrast of a colour in one mode, with the two values that give it. */
export type Measured = readonly [ratio: number, mark: string, ground: string];

/** One colour on all the grounds it stands on, with the hardest of them by day and by night. */
export interface MarkRow {
  mark: string;
  grounds: readonly string[];
  light: Measured;
  dark: Measured;
}

/** A mode's pairs, and the values they were measured from. */
export interface MeasuredMode {
  pairs: readonly PairContrast[];
  values: Readonly<Record<string, string>>;
}

/** A row for each colour, of the pairs that ask for the same contrast. */
export function markRows(
  light: MeasuredMode,
  dark: MeasuredMode,
  least: PairContrast["least"],
): MarkRow[] {
  const of = ({ pairs }: MeasuredMode, mark: string) =>
    pairs.filter((pair) => pair.least === least && pair.mark === mark);
  const lowest = (mode: MeasuredMode, mark: string): Measured | undefined => {
    const [low] = of(mode, mark).sort((a, b) => a.ratio - b.ratio);
    if (!low) return undefined;
    return [low.ratio, mode.values[`--${mark}`] ?? "", mode.values[`--${low.surface}`] ?? ""];
  };
  const marks = new Set(light.pairs.filter((pair) => pair.least === least).map(({ mark }) => mark));
  return [...marks].flatMap((mark) => {
    const [day, night] = [lowest(light, mark), lowest(dark, mark)];
    const grounds = of(light, mark).map(({ surface }) => surface);
    return day && night ? [{ mark, grounds, light: day, dark: night }] : [];
  });
}
