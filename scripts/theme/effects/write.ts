/** Writes packages/ui/src/themes/effect-<name>.css from the lists beside this file. */
import { formatted, writeFiles } from "../../sync/files.ts";
import { tailwindCss } from "./sheet.ts";
import { sheets } from "./sheets.ts";

/** Each file as it has to be, by its path from the root of the repository. */
export const effectFiles = (): [string, string][] =>
  formatted(
    Object.entries(sheets).map(([id, make]) => [
      `packages/ui/src/themes/${id}.css`,
      tailwindCss(make()),
    ]),
  );

if (import.meta.main) {
  const files = effectFiles();
  writeFiles(files);
  for (const [path, text] of files) console.log(`${path}: ${(text.length / 1024).toFixed(1)} KB`);
}
