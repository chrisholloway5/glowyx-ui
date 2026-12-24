import { fitToSrgb, oklchToRgb, rgbToHex } from "./color.ts";
import { defaultSettings } from "./settings.ts";

/**
 * Colours to start from. Light mode's button takes five of them exactly as they are. Orange and Lemon
 * can't be one, and show what happens then.
 */
export const starters: readonly { name: string; hex: string }[] = [
  { name: "Cobalt", hex: defaultSettings.brand },
  { name: "Violet", hex: "#6d28d9" },
  { name: "Rose", hex: "#be185d" },
  { name: "Orange", hex: "#f97316" },
  { name: "Lemon", hex: "#e6ff00" },
  { name: "Fern", hex: "#166534" },
  { name: "Ink", hex: "#111111" },
];

/** A brand colour for whoever has none yet: any hue, neither pale nor nearly black, and as strong as a brand's is. */
export function anyColour(random: () => number = Math.random): string {
  const between = (low: number, high: number) => low + random() * (high - low);
  return rgbToHex(
    oklchToRgb(fitToSrgb([between(0.42, 0.78), between(0.13, 0.26), between(0, 360)])),
  );
}
