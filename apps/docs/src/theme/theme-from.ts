import type { ThemeValues } from "../content/theme-css.ts";
import { fetchText, loadTheme, type VisitTheme } from "../site/theme/apply";
import { type LoadedStart, themeOf } from "./make-theme.ts";
import { defaultSettings, fromQuery } from "./settings.ts";

/** A theme for the maker to start from. Our own is there already: `undefined`. */
export async function loadStart(id: string): Promise<LoadedStart | undefined> {
  if (id === defaultSettings.from) return undefined;
  const [theme, values] = await Promise.all([loadTheme(id), fetchText(`/themes/${id}.json`)]);
  return { theme, values: JSON.parse(values) as ThemeValues };
}

/** A theme that was made here, anew from its link. */
export async function themeFrom(query: string): Promise<VisitTheme> {
  const settings = fromQuery(query);
  return themeOf(settings, await loadStart(settings.from));
}
