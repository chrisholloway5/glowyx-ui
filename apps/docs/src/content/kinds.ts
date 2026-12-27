import type { DrawnItem, Item, Kind, PageItem } from "./item.ts";

export interface KindFacts {
  /** What several are called. */
  title: string;
  /** The folder of its file in packages/ui/src, and the file's ending. */
  source?: { folder: string; extension: ".tsx" | ".ts" | ".css" };
  /** The part of its address after /docs/. */
  page?: string;
}

/** What holds for every piece of a kind. Shared code may stand in any folder, so it names none. */
export const kinds: Readonly<Record<Kind, KindFacts>> = {
  component: {
    title: "Components",
    source: { folder: "components/ui", extension: ".tsx" },
    page: "components",
  },
  chart: {
    title: "Charts",
    source: { folder: "components/charts", extension: ".tsx" },
    page: "components",
  },
  effect: {
    title: "Effects",
    source: { folder: "components/effects", extension: ".tsx" },
    page: "components",
  },
  icon: {
    title: "Animated icons",
    source: { folder: "components/icons", extension: ".tsx" },
    page: "components",
  },
  hook: { title: "Hooks", source: { folder: "hooks", extension: ".ts" }, page: "hooks" },
  block: { title: "Sections", page: "blocks" },
  template: { title: "Templates", page: "templates" },
  theme: { title: "Themes", source: { folder: "themes", extension: ".css" }, page: "themes" },
  font: { title: "Fonts", page: "fonts" },
  lib: { title: "Shared code" },
};

/** Whether it draws something from props: a component, a chart, an effect or an icon. */
export const isDrawn = (item: Item): item is DrawnItem => "variants" in item;

export const hasPage = (item: Item): item is PageItem => item.kind !== "lib";

export type ItemCategory = PageItem["category"];

/** Every category with its heading, in the order of every list. */
export const categories = {
  forms: "Forms and inputs",
  dates: "Dates and times",
  "data-display": "Data display",
  media: "Media",
  navigation: "Navigation",
  layout: "Layout",
  overlays: "Overlays",
  feedback: "Feedback",
  charts: "Charts",
  "text-effects": "Text effects",
  "background-effects": "Background effects",
  "interactive-effects": "Interactive effects",
  icons: "Animated icons",
  ai: "Chat and AI",
  commerce: "Commerce",
  templates: "Templates",
  "website-templates": "Website sections",
  "app-templates": "App sections",
  "shop-templates": "Shop sections",
  themes: "Themes",
  typography: "Typography",
  hooks: "Hooks",
} as const satisfies Readonly<Record<ItemCategory, string>>;

const order = Object.keys(categories);

/** Sorts pieces as every list does: by category, then by title. Shared code comes last. */
export function inOrder(a: Item, b: Item): number {
  const place = (item: Item) => (item.kind === "lib" ? order.length : order.indexOf(item.category));
  return place(a) - place(b) || a.title.localeCompare(b.title, "en") || (a.id < b.id ? -1 : 1);
}

/** The address of a piece's page on the site. */
export function itemHref({ kind, id }: Pick<PageItem, "kind" | "id">): string {
  return `/docs/${kinds[kind].page}/${id}/`;
}

/** The sorts of a theme's page: colours for everything, one trait, a class for a whole page, and classes for single things. */
export type ThemeSort = "theme" | "preset" | "mode" | "style";

/** Which sort a theme is, from the first word of its id: theme-volcano, preset-density, mode-print, effect-shadows. */
export function themeSort(id: string): ThemeSort {
  const [first = ""] = id.split("-");
  return first === "theme" || first === "preset" || first === "mode" ? first : "style";
}
