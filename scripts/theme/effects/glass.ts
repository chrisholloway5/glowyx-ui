/** effect-glass.css: twelve frosted surfaces, dense enough that words stay readable over anything. */
import { boxShadow, FORCED, type Sheet, type Styles } from "./sheet.ts";

/**
 * How dense each is, and how much it blurs. Even the thinnest leaves 4.5:1 to the text over pure black and
 * pure white, and so over every picture: a colour behind it lies between the two in each of its channels.
 */
const strengths = {
  thin: { alpha: 72, blur: "var(--glowyx-blur-md, 8px)" },
  medium: { alpha: 82, blur: "var(--glowyx-blur-lg, 16px)" },
  thick: { alpha: 90, blur: "calc(var(--glowyx-blur-lg, 16px) * 1.5)" },
} as const;

/** The panes that keep their look in either mode have a text colour of their own. */
const INK = "oklch(0.18 0.01 265)";
const PAPER = "oklch(0.98 0.003 265)";

const tints = {
  card: { fill: "var(--glowyx-glass-tint, var(--card))", fixed: false, light: "38%", shade: "8%" },
  primary: {
    fill: "color-mix(in oklab, var(--glowyx-glass-tint, var(--card)), var(--primary) 14%)",
    fixed: false,
    light: "38%",
    shade: "8%",
  },
  dark: { fill: INK, fixed: true, light: "16%", shade: "40%" },
  light: { fill: "oklch(0.99 0.003 265)", fixed: true, light: "80%", shade: "10%" },
} as const;

type Strength = keyof typeof strengths;
type Tint = keyof typeof tints;

/** The share of the fill, moved by as much as an app moves --glowyx-glass-alpha. */
const dense = (alpha: number) => `calc(${alpha}% + var(--glowyx-glass-alpha, 80%) - 80%)`;

const film = (colour: string, share: string) =>
  `color-mix(in oklab, ${colour} ${share}, transparent)`;

/** By night a white line above would look like plastic, so there it is a third as strong. */
const above = (share: string, fixed: boolean) =>
  fixed ? share : `calc(${share} * (1 - 0.68 * var(--glow-dark, 0)))`;

/** Inside a pane of one of these tints. */
const inside = (names: readonly Tint[]) =>
  `:where(${names
    .flatMap((tint) => Object.keys(strengths).map((strength) => `.glass-${strength}-${tint}`))
    .join(", ")}) &`;

/** Safari before 18 knows it by its old name only, and Tailwind adds that when it builds, not while one works. */
const behind = (filter: string): Styles => ({
  "-webkit-backdrop-filter": filter,
  "backdrop-filter": filter,
});

function pane(strength: Strength, tint: Tint): Styles {
  const { alpha, blur } = strengths[strength];
  const { fill, fixed, light, shade } = tints[tint];
  const filter = `blur(${blur}) saturate(var(--glowyx-glass-saturation, 1.4))`;
  const solid: Styles = {
    "background-color": fill,
    ...behind("none"),
    "--tw-inset-shadow": `inset 0 0 0 1px ${fixed ? film("currentcolor", "55%") : "var(--input)"}`,
  };
  return {
    "background-color": film(fill, dense(alpha)),
    // On paper a browser leaves fills out, and white words would be gone.
    ...(tint === "dark" && { color: PAPER, "print-color-adjust": "exact" }),
    ...(tint === "light" && { color: INK }),
    // The text of a card, as long as nothing on the pane says another: this has no specificity.
    ...(!fixed && { ":where(&)": { color: "var(--card-foreground)" } }),
    ...behind(filter),
    "--tw-inset-shadow": [
      `inset 0 1px 0 ${film("white", above(light, fixed))}`,
      `inset 0 -1px 0 ${film("black", shade)}`,
    ].join(", "),
    "box-shadow": boxShadow,
    // A filter inside a filter doesn't see the page, only costs: the pane inside is a faint tint.
    [inside(["card", "primary", "dark", "light"])]: behind("none"),
    ...(!fixed && {
      // Faint enough for 4.5:1 to stay, also where white shines through the thinnest pane.
      // Not in the two with a look of their own, whose text might be the other way round.
      [inside(["card", "primary"])]: {
        "background-color": film(tint === "primary" ? "var(--primary)" : "var(--foreground)", "6%"),
      },
    }),
    "@media (prefers-reduced-transparency: reduce)": solid,
    "@media (prefers-contrast: more)": solid,
    [FORCED]: {
      "background-color": "Canvas",
      color: "CanvasText",
      ...behind("none"),
      "&:not(:focus-visible)": { outline: "1px solid CanvasText", "outline-offset": "-1px" },
    },
  };
}

export const glass = (): Sheet => ({
  id: "effect-glass",
  about: `Twelve frosted surfaces, \`glass-<thin, medium, thick>-<card, primary, dark, light>\`.

In the package it is glowyx-ui/themes/effect-glass.css, for after theme.css, and without Tailwind
glowyx-ui/themes/plain/effect-glass.css.

card and primary follow the theme; dark and light look the same in both modes and bring their text
colour. --glowyx-glass-alpha, --glowyx-glass-tint, --glowyx-glass-saturation and --glowyx-blur-* move them.
Written by scripts/theme/effects/write.ts from glass.ts. Don't edit it.`,
  classes: Object.fromEntries(
    (Object.keys(strengths) as Strength[]).flatMap((strength) =>
      (Object.keys(tints) as Tint[]).map((tint) => [
        `glass-${strength}-${tint}`,
        pane(strength, tint),
      ]),
    ),
  ),
});
