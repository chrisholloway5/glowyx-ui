import { counts } from "../../lists/counts.ts";
import { items } from "../../lists/items.ts";
import { PageHeader } from "../prose";
import { readTheme } from "../theme-tokens";
import { ThemeGallery } from "../themes/gallery";
import { themeCards } from "../themes/theme-list.ts";

const { theme: themes, preset: presets } = counts.themes;

/** The gallery of themes, presets, modes and styles. */
export function ThemesPage() {
  return (
    <div data-full-width="" className="flex flex-col gap-10">
      <PageHeader title="Themes">
        {themes > 1
          ? `${themes} sets of colours, corners and shadows, each made for light and for dark mode.`
          : "Colours, corners and shadows, for light and for dark mode."}{" "}
        {presets > 0
          ? "Import one with a line of CSS, or change a single trait with a preset."
          : "It comes with the package, and every colour in it is a variable that you can set."}
      </PageHeader>
      <ThemeGallery {...themeCards(items, readTheme)} />
    </div>
  );
}
