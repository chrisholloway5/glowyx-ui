import type { ThemeSettings } from "glowyx-ui";

/**
 * How it looks: try another value here. Each of these settings has its file in app/look.css, and one more
 * needs its own there. All of them: https://glowyx-ui.com/docs/themes/#presets
 *
 * The main colour, `brand`, stands in two more places, which don't follow it: `colour` in content/, beside
 * your name, for the pictures of shared links and the bar around the page on a phone, and the tab's icon, app/icon.svg.
 */
export const look = {
  brand: "emerald",
  gray: "sage",
  corners: "square",
  depth: "line",
  density: "compact",
  motion: "quick",
} satisfies ThemeSettings;
