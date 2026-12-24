import { counts } from "../../lists/counts.ts";
import { items } from "../../lists/items.ts";
import { PageHeader } from "../prose";
import { readTheme } from "../theme-tokens";
import { ThemeGallery } from "../themes/gallery";
import { themeCards } from "../themes/theme-list.ts";

const { theme: themes } = counts.themes;

/** The gallery of themes, presets, modes and styles. */
export function ThemesPage() {
  return (
    <div data-full-width="" className="flex flex-col gap-5">
      <PageHeader title="Themes">
        {themes > 1
          ? `${themes} sets of colours, corners and shadows, for light and dark. Put one on, and this whole site wears it.`
          : "Our theme, for light and for dark mode, presets that change one trait of it, and ready styles. Each is CSS in the package: import it, or copy it."}
      </PageHeader>
      <ThemeGallery {...themeCards(items, readTheme)} />
    </div>
  );
}
