import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "theme",
  title: "Glowyx theme",
  description:
    "The default Glowyx UI colours and radius for light and dark mode, including the success, warning, info, glow and chart tokens.",
  category: "themes",
  keywords: ["default theme", "colours", "css variables", "tokens", "dark mode"],
} as const satisfies Item;
