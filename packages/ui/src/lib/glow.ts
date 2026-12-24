/** The theme's lights: cobalt, coral, sun. The fallbacks are the light-mode values, for themes without our tokens. */
export const cobalt = "var(--glow-1, oklch(0.58 0.22 265))";
export const coral = "var(--glow-2, oklch(0.7 0.19 30))";
export const sun = "var(--glow-3, oklch(0.87 0.16 95))";

/**
 * A light for words that people read while it shines: some of the text colour is mixed in. At 90%
 * cobalt keeps 4.5:1 on `background`, `card` and `muted` in both modes; coral needs 70% or less.
 */
export function deepen(light: string, percent: number): string {
  return `color-mix(in oklab, ${light} ${percent}%, var(--foreground, oklch(0.18 0.02 265)))`;
}

/**
 * As many colours as an effect needs, from what the caller gave: the last one repeats when there are
 * too few, extra ones are ignored, and none at all means the defaults.
 */
export function pickColors(
  colors: readonly string[] | undefined,
  defaults: readonly string[],
): string[] {
  const given = colors?.length ? colors : defaults;
  return defaults.map((_, i) => given[Math.min(i, given.length - 1)] as string);
}
