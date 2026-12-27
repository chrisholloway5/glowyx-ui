import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "theme-derive",
  title: "Theme Derive",
  description: "Makes a whole checked theme from three colours, a corner and a temperament.",
  exports: ["DerivedTheme", "ThemeMoves", "ThemeSeed", "ThemeValues", "deriveTheme"],
  size: {
    limit: 6_200,
    why: "It holds the colours of the default theme, the arithmetic of OKLCH and every rule that a colour has to pass, so a theme can be made on a server or on each change without another package.",
  },
} as const satisfies Item;
