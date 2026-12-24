import type { CSSProperties } from "react";

/**
 * Colours for highlighted code, built from the theme tokens so they follow light and dark mode.
 * Keywords take the primary colour, values take a coral deepened toward the text colour, and
 * comments and punctuation recede. Each keeps 4.5:1 on the code block's own background, the
 * `background` entry here (code-colors.test.ts).
 */
export const codeColors = {
  background: "var(--muted)",
  foreground: "var(--foreground)",
  keyword: "var(--primary)",
  value: "color-mix(in oklab, var(--glow-2) 60%, var(--foreground))",
  quiet: "var(--muted-foreground)",
} as const;

/** The colours as `--code-*` variables, for the whole site: `app/layout.tsx` sets them once. */
export const codeColorVars = Object.fromEntries(
  Object.entries(codeColors).map(([name, value]) => [`--code-${name}`, value]),
) as CSSProperties;

/**
 * The class for each kind of word that shiki tells apart. Those that aren't here have the colour of
 * the text. One letter, and few of them: a page holds its code several times over, once to show it
 * and again in the data of its script.
 */
export const codeClasses: Readonly<Record<string, "k" | "v" | "q">> = {
  "token-keyword": "k",
  "token-link": "k",
  "token-string": "v",
  "token-string-expression": "v",
  "token-constant": "v",
  "token-comment": "q",
  "token-punctuation": "q",
};
