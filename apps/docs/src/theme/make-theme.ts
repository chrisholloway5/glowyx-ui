import type { VisitTheme } from "../site/theme/apply";
import type { ThemeSettings } from "./settings";

/** The theme that these settings make, to put on a page or to copy. */
export function themeOf(_settings: ThemeSettings): VisitTheme {
  return { id: "theme", title: "Glowyx UI", css: "" };
}
