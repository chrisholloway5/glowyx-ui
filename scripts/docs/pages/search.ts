import { templateWords } from "../../../apps/docs/src/content/families.ts";
import type { Item } from "../../../apps/docs/src/content/item.ts";
import { allPages } from "../../../apps/docs/src/content/pages.ts";
import { counts } from "../../../apps/docs/src/lists/counts.ts";
import { readDrawing } from "../../icons/drawing.ts";
import { art } from "../../icons/styles.ts";
import { HEAD } from "./route.ts";
import type { PageWriter } from "./types.ts";

interface Door {
  title: string;
  /** The first of these pages that is there. */
  to: readonly [path: string, ...others: string[]];
  /** What is behind it, in a few words. */
  what: string;
  count: number;
  /** One of our own drawings. */
  icon: string;
}

/** The ways into the site that search offers before anything is typed. */
const doors = (guides: number): readonly Door[] => [
  {
    title: "Components",
    to: ["/docs/components/"],
    what: "Buttons, forms, tables, dialogs",
    count: counts.components,
    icon: "component",
  },
  {
    title: "Charts",
    to: ["/docs/categories/charts/", "/docs/components/#charts"],
    what: "Lines, bars, areas, rings",
    count: counts.categories.charts,
    icon: "chart-columns",
  },
  {
    title: "Effects",
    to: ["/docs/components/?kind=effect"],
    what: "Moving text, light, backgrounds",
    count: counts.kinds.effect,
    icon: "sparkles",
  },
  {
    title: "Templates",
    to: ["/docs/templates/"],
    what: "Whole sites to begin with",
    count: counts.kinds.template,
    icon: "window",
  },
  {
    title: "Sections",
    to: ["/docs/blocks/"],
    what: "Parts of pages, and whole pages",
    count: counts.kinds.block,
    icon: "layout-list",
  },
  {
    title: "Icons",
    to: ["/docs/icons/"],
    what: "Each in five styles",
    count: counts.drawings,
    icon: "shapes",
  },
  {
    title: "Themes",
    to: ["/docs/themes/"],
    what: "Colours for light and dark",
    count: counts.themes.theme,
    icon: "palette",
  },
  {
    title: "Fonts",
    to: ["/docs/fonts/"],
    what: "Open typefaces and pairings",
    count: counts.kinds.font - counts.pairings,
    icon: "type",
  },
  {
    title: "Variables",
    to: ["/docs/variables/"],
    what: "All that CSS can change",
    count: counts.variables,
    icon: "sliders",
  },
  {
    title: "Hooks",
    to: ["/docs/hooks/"],
    what: "Behaviour without a look",
    count: counts.kinds.hook,
    icon: "plug",
  },
  {
    title: "Guides",
    to: ["/docs/getting-started/"],
    what: "Set-up, theming, accessibility",
    count: guides,
    icon: "book-open",
  },
];

/** What to try, each with what has to be there for it to find something. The first four are shown. */
const examples: readonly (readonly [
  words: string,
  finds: (pieces: readonly Item[], isThere: (address: string) => boolean) => boolean,
])[] = [
  ["modal", (pieces) => pieces.some(({ id }) => id === "dialog")],
  [
    "pricing page",
    (pieces) =>
      pieces.some((item) => item.kind === "block" && /pricing/i.test(templateWords(item).join())),
  ],
  ["calendar icon", (_, isThere) => isThere("/docs/icons/")],
  ["dark mode", (pieces) => pieces.some(({ id }) => id === "theme-icon")],
  ["slider max", (pieces) => pieces.some(({ id }) => id === "slider")],
];

/** generated/search.ts: what the search dialog shows before anything is typed, without waiting for a file. */
export const searchStart: PageWriter = (all) => {
  const pages = allPages(all).filter(({ soon }) => !soon);
  const there = new Set<string>(pages.map(({ path }) => path));
  const isThere = (address: string) => there.has(address.replace(/[?#].*/, ""));
  const guides = pages.filter(({ group }) => group === "guides").length;
  const rows = doors(guides).flatMap(({ title, to, what, count, icon }) => {
    const href = to.find(isThere);
    if (!href || count === 0) return [];
    const drawing = readDrawing(icon);
    if (drawing.problems.length > 0) throw new Error(`Search's icons: ${drawing.problems[0]}`);
    const { stroke, fill } = art(drawing, "outline");
    return [{ title, href, what, count, icon: [stroke?.d ?? "", fill ?? ""] }];
  });
  const typed = examples
    .filter(([, finds]) => finds(all, isThere))
    .slice(0, 4)
    .map(([words]) => words);
  return new Map([
    [
      "generated/search.ts",
      `${HEAD}import type { Door } from "../site/search/search-dialog";

export const doors: readonly Door[] = ${JSON.stringify(rows, null, 2)};

export const examples: readonly string[] = ${JSON.stringify(typed)};
`,
    ],
  ]);
};
