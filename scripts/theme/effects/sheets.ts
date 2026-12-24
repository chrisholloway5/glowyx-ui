/** Every file of ready styles, by its name. */
import { glass } from "./glass.ts";
import { gradientSheet } from "./gradients.ts";
import { lines } from "./lines.ts";
import { shadows } from "./shadows.ts";
import type { Sheet } from "./sheet.ts";

export const sheets: Readonly<Record<string, () => Sheet>> = {
  "effect-glass": glass,
  "effect-gradients": gradientSheet,
  "effect-lines": lines,
  "effect-shadows": shadows,
};

/** The names of the classes that one of these files brings. */
export const classesOf = (id: string): string[] => Object.keys(sheets[id]?.().classes ?? {});
