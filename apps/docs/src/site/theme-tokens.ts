import { readFileSync } from "node:fs";
import { join } from "node:path";

export interface ThemeTokens {
  /** Each variable with its value in light mode, in the file's order. */
  light: Readonly<Record<string, string>>;
  /** Those that dark mode changes. */
  dark: Readonly<Record<string, string>>;
}

/** The variables in the first block of `css` whose selector list ends in `selector`. */
function blockOf(css: string, selector: string): Record<string, string> {
  const start = css.search(new RegExp(`(?:^|\\s)${selector.replace(".", "\\.")} \\{`));
  if (start < 0) throw new Error(`The theme has no block for ${selector}`);
  const body = css.slice(css.indexOf("{", start) + 1, css.indexOf("}", start));
  return Object.fromEntries(
    [...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, name = "", value = ""]) => [
      name,
      value.replace(/\s+/g, " ").trim(),
    ]),
  );
}

export function tokensOf(css: string): ThemeTokens {
  const rules = css.replace(/\/\*[\s\S]*?\*\//g, "");
  return { light: blockOf(rules, ":root"), dark: blockOf(rules, ".dark") };
}

/** A theme's file, as it is. The default theme is what the package starts from. */
export function readTheme(id: string): string {
  const file = id === "theme" ? "styles/tokens.css" : `themes/${id}.css`;
  return readFileSync(join(process.cwd(), "..", "..", "packages", "ui", "src", file), "utf8");
}
