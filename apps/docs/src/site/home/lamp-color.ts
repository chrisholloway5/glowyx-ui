/** What the lamp's slider means: a brand colour at each hue, and a name for it. */
import { fitToSrgb, hexToOklch, oklchToRgb, rgbToHex } from "../../theme/color";

/** Where the lamp starts: the hue of our own cobalt. */
export const BASE_HUE = 265;
export const LAST_HUE = 359;

/**
 * The most vivid colour that a screen can show at this hue and that still works as a brand. 265 gives
 * our own #2351de.
 */
export function brandAt(hue: number): string {
  if (hue === BASE_HUE) return "#2351de";
  let most = 0;
  let lightness = 0.5;
  for (let l = 0.42; l <= 0.94; l += 0.02) {
    const [, chroma] = fitToSrgb([l, 0.3, hue]);
    if (chroma > most) {
      most = chroma;
      lightness = l;
    }
  }
  return rgbToHex(oklchToRgb(fitToSrgb([Math.min(0.82, Math.max(0.5, lightness)), 0.22, hue])));
}

/** Where a brand sits on the lamp. A grey has no hue, so it gets the lamp's start. */
export function hueOf(brand: string): number {
  const [, chroma, hue] = hexToOklch(brand);
  return chroma < 0.02 ? BASE_HUE : Math.round(hue) % 360;
}

/** Each up to its hue, and not including it. */
const names: readonly (readonly [end: number, name: string])[] = [
  [12, "rose"],
  [35, "red"],
  [48, "coral"],
  [68, "orange"],
  [88, "amber"],
  [108, "yellow"],
  [128, "lime"],
  [155, "green"],
  [178, "jade"],
  [205, "teal"],
  [228, "cyan"],
  [250, "sky"],
  [272, "cobalt"],
  [290, "indigo"],
  [308, "violet"],
  [328, "purple"],
  [345, "magenta"],
];
export const hueName = (hue: number): string => names.find(([end]) => hue < end)?.[1] ?? "pink";

/** The strip under the header: the brand at every tenth hue. Worked out when the page is built. */
export const stripColors = (): string[] =>
  Array.from({ length: 37 }, (_, at) => brandAt((at * 10) % 360));
