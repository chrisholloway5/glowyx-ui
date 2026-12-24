/**
 * themes/mode-signals.css: status colours that people who mix up red and green can tell apart. Success is
 * blue, danger a burnt orange, warning yellow and information grey.
 *
 * In the usual four, the closest two come as near as 7 in CIEDE2000 when protanopia, deuteranopia or
 * tritanopia is simulated. These stay 13 apart or more in all three, so one class serves everybody.
 */
import { ladder, themed } from "../write-css.ts";
import { ofKind, onElement, rule, sheet, sources } from "./colour-css.ts";
import { LEAST_DANGER } from "./night.ts";

/** Lightness, chroma and hue, by day and by night. */
export const signals: Readonly<Record<string, readonly [light: string, dark: string]>> = {
  success: ["0.52 0.13 245", "0.75 0.137 245"],
  "success-foreground": ["0.99 0.005 245", "0.17 0.03 245"],
  warning: ["0.84 0.15 95", "0.85 0.15 95"],
  "warning-foreground": ["0.26 0.05 83", "0.26 0.05 83"],
  info: ["0.4 0.015 265", "0.88 0.015 265"],
  "info-foreground": ["0.99 0.005 265", "0.17 0.03 265"],
  destructive: ["0.54 0.147 48", "0.688 0.16 48"],
  "destructive-foreground": ["0.99 0.005 48", "0.17 0.03 48"],
  "destructive-hover": ["0.513 0.139 48", "0.713 0.147 48"],
  "destructive-active": ["0.475 0.129 48", "0.754 0.126 48"],
};

/** How much of the danger colour stays in `night-dim`, in percent. */
export const leastDanger = 98;

/** All of them in one mode, by the name of the token. */
export const signalValues = (mode: "light" | "dark"): Record<string, string> =>
  Object.fromEntries(
    Object.entries(signals).map(([token, values]) => [
      token,
      `oklch(${values[mode === "light" ? 0 : 1]})`,
    ]),
  );

const about = `
Clear signals: the class \`signals-clear\` on html, or on any part of a page, makes success blue, danger a
burnt orange, warnings yellow and information grey, by day and by night, over any theme. Their soft, line
and text shades and the colours for up and down in a chart follow. A theme inside gets them too.

Written by \`node scripts/theme/presets/colour-files.ts\` from the table in signals.ts. Don't edit it.
`;

export function signalsCss(): string {
  const [light, dark] = [signalValues("light"), signalValues("dark")];
  const tokens = Object.keys(signals);
  const itself = onElement("signals-clear", ladder.signals);
  return sheet(about, [
    rule(
      // A theme inside brings its own four, so they are said there again.
      [...itself, ...itself.map((selector) => `${selector} :where(${ofKind("theme")})`)],
      [
        ...tokens.flatMap((token) => sources(token, light[token] ?? "", dark[token] ?? "")),
        `${LEAST_DANGER}: ${leastDanger}%;`,
        ...tokens.map((token) => `--${token}: ${themed(token)};`),
      ],
    ),
  ]);
}
