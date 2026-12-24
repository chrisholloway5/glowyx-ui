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
