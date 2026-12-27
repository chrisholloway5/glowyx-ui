/**
 * Every page of the site: its address, its names and what a search engine shows of it. For server
 * files and scripts alone. A client file may import the types here, never a value: with it would come
 * the names of all pieces.
 */
import { iconGroups, variableGroups } from "../lists/groups.ts";
import { categoryHeading, categoryWords, hasWords } from "./category-words.ts";
import { CHANGELOG, inWords, releases } from "./changelog.ts";
import { type GuideData, guideHref, guideList } from "./guides.ts";
import { isHelper } from "./helpers.ts";
import { iconsTitle, iconWord } from "./icon-word.ts";
import type { DrawnItem, FontItem, Item, PageItem } from "./item.ts";
import {
  categories,
  hasPage,
  type ItemCategory,
  isDrawn,
  itemHref,
  kinds,
  themeSort,
} from "./kinds.ts";

export interface SitePage {
  path: `/${string}/` | "/";
  /** The heading, the sidebar's link and the search result. */
  title: string;
  /** The page's title in a search engine, before " | Glowyx UI". */
  searchTitle: string;
  /** 70 to 155 characters. */
  description: string;
  /** What people type for it. */
  names: readonly string[];
  group: "guides" | "browse" | "tools" | "changelog" | ItemCategory | null;
  /** No real page yet: links, search, sitemap and llms.txt leave it out. */
  soon?: true;
}

const guides = guideList.map(
  ({ slug, title, searchTitle, description, keywords, soon }: GuideData & { slug: string }) => ({
    path: guideHref(slug as (typeof guideList)[number]["slug"]),
    title,
    searchTitle,
    description,
    names: keywords,
    group: "guides" as const,
    ...(soon && { soon }),
  }),
);

/** The pages that aren't made from a piece or a list: the front page, the guides, the galleries, the tools. */
export const ownPages: readonly SitePage[] = [
  {
    path: "/",
    title: "Glowyx UI",
    searchTitle: "Glowyx UI: free React component library",
    description:
      "Free, accessible React components, charts and effects, with or without Tailwind CSS. Install the npm package or copy the source with the shadcn CLI.",
    names: ["home", "start"],
    group: null,
  },
  ...guides,
  {
    path: "/docs/components/",
    title: "All components",
    searchTitle: "React components, charts and effects",
    description:
      "Every component, chart, effect and animated icon, each with a live preview, its code, its props and accessibility notes.",
    names: ["components", "overview", "list of components", "ui elements"],
    group: "browse",
  },
  {
    path: "/docs/templates/",
    title: "Templates",
    searchTitle: "Free Next.js templates made of React components",
    description:
      "Whole websites and apps to begin with, each a Next.js project of its own, made of the sections and components here.",
    names: ["templates", "starter", "nextjs template", "website template", "whole site", "theme"],
    group: "browse",
  },
  {
    path: "/docs/blocks/",
    title: "Sections",
    searchTitle: "React sections and whole pages to copy",
    description:
      "Sections and whole pages made of the components, for websites, apps and shops, to copy and make your own.",
    names: ["sections", "blocks", "examples of pages", "landing page", "page sections"],
    group: "browse",
  },
  {
    path: "/docs/icons/",
    title: "Icons",
    searchTitle: "Free SVG icons for React in five styles",
    description:
      "Icons drawn on one grid, each in five styles. Find one by its name or its use, and copy it as a component, JSX or SVG.",
    names: ["icons", "svg", "icon set", "symbols", "glyphs"],
    group: "browse",
  },
  {
    path: "/docs/themes/",
    title: "Themes",
    searchTitle: "Themes for shadcn/ui and Tailwind CSS",
    description:
      "Colours, corners and shadows for light and dark mode, to import with one line of CSS or to copy into your app.",
    names: ["themes", "colors", "palettes", "skins", "presets"],
    group: "browse",
  },
  {
    path: "/docs/fonts/",
    title: "Fonts",
    searchTitle: "Open fonts and pairings for React apps",
    description:
      "Openly licensed typefaces that go with the components, alone and in pairings, each with the lines that load it.",
    names: ["fonts", "typefaces", "font pairings", "typography"],
    group: "browse",
  },
  {
    path: "/docs/variables/",
    title: "Variables",
    searchTitle: "Every CSS variable of the theme",
    description:
      "Every CSS variable that an app may set, with its value in light, dark and wireframe mode and what it changes.",
    names: ["variables", "css variables", "tokens", "design tokens"],
    group: "browse",
  },
  {
    path: "/docs/variables/components/",
    title: "Variables: components",
    searchTitle: "CSS variables of single components",
    description:
      "Every component that has CSS variables of its own, by category, with the way to each of them.",
    names: ["components variables", "component variables"],
    group: null,
  },
  {
    path: "/docs/hooks/",
    title: "Hooks",
    searchTitle: "React hooks with types and examples",
    description:
      "The hooks that the components use themselves, for components of your own, each with an example and its types.",
    names: ["hooks", "react hooks", "utilities"],
    group: "browse",
  },
  {
    path: "/docs/helpers/",
    title: "Helper functions",
    searchTitle: "Helper functions for dates, numbers, files and more",
    description:
      "The functions that the components work with, for code of your own: dates, numbers, files, colours, barcodes and more.",
    names: ["helpers", "helper functions", "utilities", "utils", "lib"],
    group: "browse",
  },
  {
    path: "/theme/",
    title: "Theme maker",
    searchTitle: "Theme maker for shadcn/ui and Tailwind CSS",
    description:
      "Choose a colour, corners and fonts, see them on real components, and copy the CSS for light and dark mode.",
    names: ["theme generator", "theme editor", "customize", "color picker", "make a theme"],
    group: "tools",
  },
  {
    path: CHANGELOG,
    title: "Changelog",
    searchTitle: "Changelog: what each version brought",
    description:
      "Every version of Glowyx UI with its day, what is new in it, what it mended, and what to know before you update. With a feed.",
    names: ["changelog", "releases", "release notes", "what's new", "versions", "updates", "feed"],
    group: "changelog",
  },
];

/** With " | Glowyx UI" behind it, a title of this length still fits in a search result. */
const TITLE = 48;
const LONGEST = 155;

/** The first of these that fits, or the last. */
const fitting = (texts: readonly [string, ...string[]]) =>
  texts.find((text) => text.length <= TITLE) ?? (texts.at(-1) as string);

/** A piece's sentence, with as much behind it as a search result shows. */
function described(sentence: string, more: readonly string[]): string {
  if (sentence.length > LONGEST) return `${sentence.slice(0, LONGEST - 1).replace(/\s+\S*$/, "")}…`;
  const longer = more.map((text) => `${sentence} ${text}`).find((text) => text.length <= LONGEST);
  return longer ?? sentence;
}

/** "React Button component", "React Aurora effect", "Theme Icon: animated React icon". */
function drawnTitle({ kind, title }: DrawnItem): string {
  if (kind === "icon") {
    // Such a title says "icon" already.
    const several = title.toLowerCase().endsWith("icons");
    return fitting([
      `${title}: animated React ${several ? "icons" : "icon"}`,
      `${title} for React`,
    ]);
  }
  const noun = kind === "effect" ? "effect" : "component";
  return fitting([`React ${title} ${noun}`, `${title} for React`, title]);
}

const rules = {
  drawn: (item: DrawnItem) => ({
    searchTitle: drawnTitle(item),
    description: described(item.description, [
      "Try it live, then install it from npm or copy its source.",
      "Accessible, typed and free to copy.",
      "For React and Tailwind.",
    ]),
  }),
  hook: ({ title, description }: PageItem) => ({
    searchTitle: fitting([`${title}: React hook`, title]),
    description: described(description, [
      "A React hook with types, to install from npm or to copy, with a live example.",
      "A React hook with types and a live example.",
      "A typed React hook.",
    ]),
  }),
  block: ({ title, description }: PageItem) => ({
    searchTitle: fitting([`${title}: React section`, title]),
    description: described(description, [
      "A React section to copy, change and keep, for phone, tablet and desktop.",
      "A React section to copy and change.",
      "To copy and change.",
    ]),
  }),
  template: ({ title, description }: PageItem) => ({
    searchTitle: fitting([`${title}: free Next.js template`, `${title}: Next.js template`, title]),
    description: described(description, [
      "A whole Next.js app to start with one command or to download, free and yours to change.",
      "A Next.js app to start with one command.",
      "A free Next.js template.",
    ]),
  }),
  theme: ({ id, title, description }: PageItem) => {
    const sort = themeSort(id);
    // A theme's title may end in the word already: "Default theme".
    const name = title.toLowerCase().endsWith(sort) ? title : `${title} ${sort}`;
    return {
      searchTitle: fitting([`${name} for Tailwind CSS`, name, title]),
      description: described(description, [
        "One CSS file for light and dark mode, to import or to copy.",
        "For light and dark mode.",
      ]),
    };
  },
  font: ({ title, description, pairing }: FontItem) => ({
    searchTitle: pairing
      ? fitting([`${title}: open fonts for React`, title])
      : fitting([`${title} font for React`, `${title} font`]),
    description: described(description, [
      "Openly licensed, with the lines that load it in Next.js, Vite or by the shadcn CLI.",
      "Openly licensed, with the lines that load it.",
      "Openly licensed.",
    ]),
  }),
};

function ruleOf(item: PageItem) {
  if (isDrawn(item)) return rules.drawn(item);
  if (item.kind === "font") return rules.font(item);
  return rules[item.kind](item);
}

/** The page of a piece, by the rule of its kind. */
export function pageOf(item: PageItem): SitePage {
  return {
    path: itemHref(item) as `/${string}/`,
    title: item.title,
    ...ruleOf(item),
    names: item.keywords,
    group: item.category,
  };
}

/** "Alert, Badge, Card and 12 more", or all of them when there are no more than three. */
function someOf(titles: readonly string[]): string {
  const more = titles.length - 3;
  if (more > 0) return `${titles.slice(0, 3).join(", ")} and ${more} more`;
  return titles.join(", ").replace(/, ([^,]*)$/, " and $1");
}

/** The categories with drawn pieces, each with a page of its own. */
function categoryPages(items: readonly PageItem[]): SitePage[] {
  return Object.entries(categories).flatMap(([id, title]) => {
    const pieces = items.filter((item) => item.category === id && isDrawn(item));
    if (pieces.length === 0 || !hasWords(id)) return [];
    return [
      {
        path: `/docs/categories/${id}/` as const,
        title,
        searchTitle: fitting([categoryHeading(id, pieces.length), title]),
        description: described(`${title} for React: ${someOf(pieces.map((item) => item.title))}.`, [
          "Each with a live preview, its code and its props.",
          "Each with a live preview.",
        ]),
        names: [title.toLowerCase(), categoryWords[id].several],
        group: id as ItemCategory,
      },
    ];
  });
}

const iconPages = (): SitePage[] =>
  Object.entries(iconGroups).map(([id, { title, count }]) => {
    const name = iconWord(title);
    return {
      path: `/docs/icons/${id}/`,
      title: iconsTitle(title),
      searchTitle: `Free ${name} SVG icons for React`,
      description: `${count} ${name} icons, each in outline, thin, bold, solid and duotone, to copy as a React component, as JSX or as SVG.`,
      names: [`${name} icons`],
      group: null,
    };
  });

const variablePages = (): SitePage[] =>
  Object.entries(variableGroups).map(([id, { title }]) => ({
    path: `/docs/variables/${id}/`,
    title: `Variables: ${title.toLowerCase()}`,
    searchTitle: `CSS variables: ${title.toLowerCase()}`,
    description: `The CSS variables of the group “${title}”, with their values in light, dark and wireframe mode and what each one changes.`,
    names: [`${title.toLowerCase()} variables`],
    group: null,
  }));

/** A page for each version that npm has, the newest first. */
const versionPages = (): SitePage[] =>
  releases().map(({ version, day, path, parts }) => ({
    path,
    title: `Version ${version}`,
    searchTitle: `Version ${version}: what changed`,
    description: described(
      `What changed in Glowyx UI ${version}, which came out on ${inWords(day)}.`,
      parts.length > 0
        ? [`${someOf(parts.map(({ title }) => title))}.`, "What is new, and what it mended."]
        : ["What is new, and what it mended."],
    ),
    names: [version, `glowyx-ui ${version}`, `changes in ${version}`],
    group: "changelog",
  }));

/** Every page: the site's own, one for each category, icon category, group of variables and version, and one for each piece. */
export function allPages(items: readonly Item[]): readonly SitePage[] {
  const pieces = items.filter(hasPage);
  const folders = new Set(pieces.map(({ kind }) => `/docs/${kinds[kind].page}/`));
  const galleries = new Set(Object.values(kinds).map(({ page }) => `/docs/${page}/`));
  return [
    // A gallery without a piece has no route, nor has the page of helper functions without one.
    ...ownPages.filter(({ path }) =>
      path === "/docs/helpers/" ? items.some(isHelper) : !galleries.has(path) || folders.has(path),
    ),
    ...categoryPages(pieces),
    ...iconPages(),
    ...variablePages(),
    ...versionPages(),
    ...pieces.map(pageOf),
  ];
}
