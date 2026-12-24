import { readFileSync } from "node:fs";
import { join } from "node:path";

export { inMode, type ThemeTokens, tokensOf } from "../theme/theme-file.ts";

/** A theme's file, as it is. The default theme is what the package starts from. */
export function readTheme(id: string): string {
  const file = id === "theme" ? "styles/tokens.css" : `themes/${id}.css`;
  return readFileSync(join(process.cwd(), "..", "..", "packages", "ui", "src", file), "utf8");
}
