/**
 * What every background shares. The root is a div without children that wears `backgroundClasses`,
 * put first inside a parent with `relative isolate`. A prop written without its default has tone
 * "glow", quiet true, speed 1, paused false and seed 1, and `colors` takes one to three colours.
 *
 * How strong it may be: broad light leaves `muted-foreground` 4.5:1 on every pixel, in both modes.
 * Small marks (dots, lines, signs) reach 3:1 themselves, and the quiet zone, on by default, fades them
 * to 30% where the text stands, which leaves it 4.5:1 there. Strengths differ by mode through
 * `--glow-dark`, never through a `dark:` class. No React here: still backgrounds are server components.
 */
import { cobalt, coral, pickColors, sun } from "./glow.js";

/**
 * The root's classes; the caller's come after them. glowyx isn't a utility: it marks the element as
 * ours. Chromium lets light past a rounded parent's corners unless the root has them too.
 */
export const backgroundClasses =
  "glowyx pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit] forced-colors:hidden print:hidden";

/** Where the text stands, over which the marks fade. `true` is `"center"`; `"start"` and `"end"` follow the page's direction. */
export type BackgroundQuiet = boolean | "center" | "start" | "end" | "top" | "bottom";

/** Whose light it is: the theme's three lights, the primary colour or the text colour. */
export type BackgroundTone = "glow" | "primary" | "neutral";

/** The root's `data-quiet`, which `quietCss` reads. */
export function quietAttribute(
  quiet: BackgroundQuiet | undefined,
): Exclude<BackgroundQuiet, boolean> | undefined {
  return quiet === true ? "center" : quiet || undefined;
}

/** 30% of a mark. */
const faint = "#0000004d";
/** The column of text at one side, and on a phone, where it fills the section, all of it. */
const side = "max(min(44rem,62%),min(28rem,100%))";
/** A third of the height, and all of a box that is hardly higher than the text. */
const third = "max(33%,min(12rem,100%))";

const along = (angle: number, zone: string) =>
  `linear-gradient(${angle}deg,${faint} ${zone},#000 calc(${zone}*1.35))`;
const masked = (image: string) => `{-webkit-mask-image:${image};mask-image:${image}}`;
const rtl = ":where(:dir(rtl),[dir=rtl],[dir=rtl] *)";

/**
 * The rules for the quiet zone, for a component's style element. `root` selects the element with
 * `data-quiet`, such as `[data-glowyx-pattern]`. The whole of it fades, unless `marks` selects a layer
 * inside it that does so alone, such as `[data-pattern-marks]`: that layer has to fill the root and
 * can't have a mask of its own. None of & < > " ' is in the text, which React 18 would escape.
 */
export function quietCss(root: string, marks = ""): string {
  const zone = (name: string, image: string, when = "") =>
    `${root}[data-quiet=${name}]${when}${marks && ` ${marks}`}${masked(image)}`;
  const [left, right] = [along(90, side), along(270, side)];
  return [
    zone("center", `radial-gradient(32rem 15rem,${faint} 70%,#000)`),
    zone("top", along(180, third)),
    zone("bottom", along(0, third)),
    zone("start", left),
    zone("end", right),
    // After the two above: `:where` counts for nothing, so the order decides.
    zone("start", right, rtl),
    zone("end", left, rtl),
  ].join("");
}

const lights = [cobalt, coral, sun];
/** With light mode's values for a theme without our tokens, as the lights have. */
const inks = {
  primary: "var(--primary, oklch(0.5 0.22 265))",
  neutral: "var(--foreground, oklch(0.18 0.02 265))",
};

/**
 * The `count` colours a background draws with. The caller's `colors` win, and the last one repeats.
 * With more than three marks to colour, `"glow"` begins again at the first light.
 */
export function toneColors(
  tone: BackgroundTone | undefined,
  colors: readonly string[] | undefined,
  count: number,
): readonly string[] {
  const own = Array.from({ length: count }, (_, i) =>
    tone === "primary" || tone === "neutral" ? inks[tone] : (lights[i % 3] as string),
  );
  return pickColors(colors, own);
}
