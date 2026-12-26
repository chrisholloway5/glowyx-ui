import { ThemeMenu, ThemeToggle } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type themeToggle from "../content/items/theme-toggle.ts";

export default function ThemeToggleVariant({
  button,
  theme,
  content,
  ...look
}: CombinationOf<typeof themeToggle>) {
  const props = { ...look, showLabel: content === "word" };
  if (button === "menu") return <ThemeMenu {...props} value={theme} />;
  return <ThemeToggle {...props} value={theme === "dark" ? "dark" : "light"} />;
}
