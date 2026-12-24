/** Writes the colour presets and modes in packages/ui/src/themes from the tables beside this file. */
import { formatted, writeFiles } from "../../sync/files.ts";
import { brandCss } from "./brand.ts";
import { contrastCss } from "./contrast.ts";
import { grayCss } from "./grays.ts";
import { nightCss } from "./night.ts";
import { signalsCss } from "./signals.ts";

const sheets: Readonly<Record<string, () => string>> = {
  "preset-brand": brandCss,
  "preset-gray": grayCss,
  "preset-night": nightCss,
  "mode-contrast": contrastCss,
  "mode-signals": signalsCss,
};

/** Each file as it has to be, by its path from the root of the repository. */
export const colourFiles = (): [string, string][] =>
  formatted(
    Object.entries(sheets).map(([id, make]) => [`packages/ui/src/themes/${id}.css`, make()]),
  );

if (import.meta.main) {
  const files = colourFiles();
  writeFiles(files);
  for (const [path, text] of files) console.log(`${path}: ${(text.length / 1024).toFixed(1)} KB`);
}
