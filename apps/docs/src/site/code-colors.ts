import type { CSSProperties } from "react";

const coral = "color-mix(in oklab, var(--glow-2) 60%, var(--foreground))";

/**
 * Colours for highlighted code, built from the theme tokens so they follow light and dark mode.
 * Keywords take the primary colour, values take a coral deepened toward the text colour, and
 * comments and punctuation recede. Each keeps 4.5:1 on the code block's own background, the
 * `background` entry here (code-colors.test.ts).
 */
export const codeColors = {
  background: "var(--muted)",
  foreground: "var(--foreground)",
  "token-keyword": "var(--primary)",
  "token-link": "var(--primary)",
  "token-function": "var(--foreground)",
  "token-parameter": "var(--foreground)",
  "token-string": coral,
  "token-string-expression": coral,
  "token-constant": coral,
  "token-comment": "var(--muted-foreground)",
  "token-punctuation": "var(--muted-foreground)",
} as const;

/** The colours as the `--shiki-*` custom properties shiki's css-variables theme reads. */
export const codeColorVars = Object.fromEntries(
  Object.entries(codeColors).map(([name, value]) => [`--shiki-${name}`, value]),
) as CSSProperties;
