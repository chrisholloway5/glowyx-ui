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
          : "One theme comes with the package, for light and for dark mode, and every colour in it is a variable that you can set. Presets, modes and styles go over it, each as a class."}
      </PageHeader>
      <ThemeGallery {...themeCards(items, readTheme)} />
    </div>
  );
}
