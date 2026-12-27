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
  // Not `value`, which counts only once React runs in the page: the server's HTML would be the same for each.
  if (button === "menu") return <ThemeMenu {...props} defaultValue={theme} />;
  return <ThemeToggle {...props} defaultValue={theme === "dark" ? "dark" : "light"} />;
}
