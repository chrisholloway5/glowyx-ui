/** The text that stands on a chart's colours: worked out for every theme, so that nobody has to write it. */
import { wcagContrast } from "culori";

const WHITE = "oklch(1 0 0)";
const BLACK = "oklch(0 0 0)";

/**
 * White or black, whichever reads better. Pure ones: on any colour at all one of the two has at least
 * 4.58:1, and with a black that is only nearly black some colours in the middle have neither.
 */
export const textOn = (color: string) =>
  wcagContrast(WHITE, color) >= wcagContrast(BLACK, color) ? WHITE : BLACK;

/** `chart-3` has `chart-on-3`, and `chart-scale-3` has `chart-scale-on-3`. */
export function chartTextName(name: string): string | undefined {
  const [, kind, step] = /^chart-(scale-|diverging-)?(\d+)$/.exec(name) ?? [];
  return step && `chart-${kind ?? ""}on-${step}`;
}

/** A theme's values for one mode, with the text for each chart colour it states and says no text for. */
export function withChartText(values: Readonly<Record<string, string>>): Record<string, string> {
  const texts = Object.entries(values).flatMap(([name, color]) => {
    const text = chartTextName(name);
    return text && values[text] === undefined ? [[text, textOn(color)] as const] : [];
  });
  return { ...values, ...Object.fromEntries(texts) };
}
