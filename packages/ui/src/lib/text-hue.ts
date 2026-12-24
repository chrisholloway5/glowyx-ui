/** One of the eight colours for words and people. */
export type Hue = "hue-1" | "hue-2" | "hue-3" | "hue-4" | "hue-5" | "hue-6" | "hue-7" | "hue-8";

/*
 * Kept free of "use client", so that a server component can colour its tags. Tailwind only writes the
 * classes it finds spelled out, so each is a literal here.
 *
 * `--glowyx-hue` holds the colour, for a line or a ring of the same one. They are the colours of a
 * chart's series, which every theme sets, and keep 3:1 on a card. A theme may lack the last three:
 * their fallbacks keep 3:1 in light and dark alike.
 *
 * `--theme()` first, since `--chart-1` can hold bare HSL channels; then the variable itself, for a
 * theme that sets it without a `--color-chart-1`.
 */

/** A tint of the card, so its text is the card's; deeper in dark mode, to lift from the page. The clear line is what forced colours draw. */
const soft =
  "border border-transparent bg-[color-mix(in_oklab,var(--glowyx-hue)_calc(14%_+_6%_*_var(--glow-dark,0)),--theme(--color-card))] text-card-foreground";

const outline =
  "border border-[color-mix(in_oklab,var(--glowyx-hue)_45%,transparent)] bg-card text-card-foreground";

/**
 * Its text is black or white, worked out from the fill: `y` is the luminance that WCAG's contrast is
 * made of, and at 0.179 both have 4.58:1. So a theme can take any colour, and light and dark mode
 * need no variable for it. 0.95, 1 and 1.09 are white in XYZ.
 */
const solid =
  "border border-transparent bg-(--glowyx-hue) text-[color:color(from_var(--glowyx-hue)_xyz-d65_calc(0.9505*clamp(0,(0.179_-_y)*100000,1))_clamp(0,(0.179_-_y)*100000,1)_calc(1.089*clamp(0,(0.179_-_y)*100000,1)))] [print-color-adjust:exact]";

/** For a small shape without text. */
const dot = "border border-transparent bg-(--glowyx-hue) [print-color-adjust:exact]";

const looks = (hue: string) => ({
  soft: `${hue} ${soft}`,
  outline: `${hue} ${outline}`,
  solid: `${hue} ${solid}`,
  dot: `${hue} ${dot}`,
});

/** The classes of each hue in four looks: colours and a 1px line. Size and corners are up to you. */
export const hueClasses: Readonly<
  Record<Hue, Readonly<Record<"soft" | "outline" | "solid" | "dot", string>>>
> = {
  "hue-1": looks("[--glowyx-hue:--theme(--color-chart-1,var(--chart-1,oklch(0.5_0.22_265)))]"),
  "hue-2": looks("[--glowyx-hue:--theme(--color-chart-2,var(--chart-2,oklch(0.59_0.17_38)))]"),
  "hue-3": looks("[--glowyx-hue:--theme(--color-chart-3,var(--chart-3,oklch(0.65_0.13_82)))]"),
  "hue-4": looks("[--glowyx-hue:--theme(--color-chart-4,var(--chart-4,oklch(0.6_0.09_195)))]"),
  "hue-5": looks("[--glowyx-hue:--theme(--color-chart-5,var(--chart-5,oklch(0.42_0.14_330)))]"),
  "hue-6": looks("[--glowyx-hue:--theme(--color-chart-6,var(--chart-6,oklch(0.56_0.15_5)))]"),
  "hue-7": looks("[--glowyx-hue:--theme(--color-chart-7,var(--chart-7,oklch(0.585_0.132_160)))]"),
  "hue-8": looks("[--glowyx-hue:--theme(--color-chart-8,var(--chart-8,oklch(0.62_0.17_300)))]"),
};

/**
 * The hue of a word or a name: always the same one, on every machine and in every version. Case,
 * spaces around it and the way its accents are stored make no difference. Two words can share a hue,
 * so it helps the eye to find something, and never tells things apart by itself.
 */
export function hueFor(text: string): Hue {
  // Not toLocaleLowerCase: Turkish would give "I" another colour in a Turkish browser.
  const word = text.trim().replace(/\s+/g, " ").toLowerCase().normalize("NFC");
  if (!word) return "hue-1";
  // FNV-1a, then stirred: its lowest bits alone would only see the lowest bits of each letter.
  // Whatever changes here recolours people's screens.
  let hash = 0x811c9dc5;
  for (let at = 0; at < word.length; at += 1) {
    hash = Math.imul(hash ^ word.charCodeAt(at), 0x01000193);
  }
  hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
  hash ^= hash >>> 16;
  return `hue-${((hash >>> 0) % 8) + 1}` as Hue;
}
