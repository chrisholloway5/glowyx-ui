import { readFileSync } from "node:fs";
import { join } from "node:path";
import { readThemeCss } from "../content/theme-css.ts";

export interface ThemeTokens {
  /** Each variable with its value in light mode, in the file's order. */
  light: Readonly<Record<string, string>>;
  /** Those that dark mode changes. */
  dark: Readonly<Record<string, string>>;
}

/** The variables of a theme's file, whichever form it has. */
export function tokensOf(css: string): ThemeTokens {
  const { light, dark } = readThemeCss(css, "the theme");
  const named = (values: Readonly<Record<string, string>>) =>
    Object.fromEntries(Object.entries(values).map(([name, value]) => [`--${name}`, value]));
  return { light: named(light), dark: named(dark) };
}

/** A theme's file, as it is. The default theme is what the package starts from. */
export function readTheme(id: string): string {
  const file = id === "theme" ? "styles/tokens.css" : `themes/${id}.css`;
  return readFileSync(join(process.cwd(), "..", "..", "packages", "ui", "src", file), "utf8");
}
