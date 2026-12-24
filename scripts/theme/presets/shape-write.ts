/** Writes packages/ui/src/themes/preset-<name>.css of the settings of shape and feel. */
import { formatted, writeFiles } from "../../sync/files.ts";
import { density } from "./shape-density.ts";
import { field } from "./shape-field.ts";
import { focus } from "./shape-focus.ts";
import { motion } from "./shape-motion.ts";
import { radius } from "./shape-radius.ts";
import { shadow } from "./shape-shadow.ts";
import { cssOf, type ShapeSheet } from "./shape-sheet.ts";
import { text } from "./shape-text.ts";

export const shapeSheets: readonly ShapeSheet[] = [
  density,
  radius,
  field,
  focus,
  text,
  motion,
  shadow,
];

/** Each file as it has to be, by its path from the root of the repository. */
export const shapeFiles = (): [string, string][] =>
  formatted(shapeSheets.map((sheet) => [`packages/ui/src/themes/${sheet.id}.css`, cssOf(sheet)]));

if (import.meta.main) {
  const files = shapeFiles();
  writeFiles(files);
  for (const [path, text] of files) console.log(`${path}: ${(text.length / 1024).toFixed(1)} KB`);
}
