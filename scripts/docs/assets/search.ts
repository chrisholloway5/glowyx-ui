import { existsSync } from "node:fs";
import { join } from "node:path";
import { familyTitle, templateWords } from "../../../apps/docs/src/content/families.ts";
import type { DrawnItem, HookItem, Item, PageItem } from "../../../apps/docs/src/content/item.ts";
import {
  categories,
  hasPage,
  isDrawn,
  itemHref,
  kinds,
  themeSort,
} from "../../../apps/docs/src/content/kinds.ts";
import { isNew } from "../../../apps/docs/src/content/on-npm.ts";
import { otherNames } from "../../../apps/docs/src/content/other-names.ts";
import { allPages, type SitePage } from "../../../apps/docs/src/content/pages.ts";
import { plays } from "../../../apps/docs/src/content/plays.ts";
import { sectionsOf } from "../../../apps/docs/src/content/sections.ts";
import { iconGroups } from "../../../apps/docs/src/lists/groups.ts";
import type { NameRow } from "../../../apps/docs/src/site/find-pieces.ts";
import { iconRow } from "../../../apps/docs/src/site/icons/rows.ts";
import type { PartsRow } from "../../../apps/docs/src/site/search/rows.ts";
import { drawingIds, readDrawing } from "../../icons/drawing.ts";
import { art } from "../../icons/styles.ts";
import { repo } from "../../items/load.ts";
import { iconFacts } from "../icons.ts";
import type { AssetWriter } from "../pages/types.ts";

/** The folders of /docs/ whose pages are pieces. Each has a list of names, and so do the drawings and the other pages. */
const folders = ["components", "hooks", "blocks", "themes", "fonts"] as const;

const sorts = { theme: "Theme", preset: "Preset", mode: "Mode", style: "Style" };
const fontClasses = {
  sans: "Sans",
  serif: "Serif",
  slab: "Slab",
  mono: "Mono",
  display: "Display",
  handwriting: "Handwriting",
};

/** What people type for a class. "Serif" doesn't mean the sans-serif ones, so they have no words. */
const fontWords = {
  sans: [],
  serif: ["serif"],
  slab: ["slab serif"],
  mono: ["monospace"],
  display: ["display"],
  handwriting: ["handwriting", "handwritten"],
};

/** What stands beside a piece's name. It says more than the group it is listed in. */
function tagOf(item: PageItem): string {
  if (item.kind === "hook") return "Hook";
  if (item.kind === "theme") return sorts[themeSort(item.id)];
  if (item.kind === "font") return item.about ? fontClasses[item.about.class] : "Pairing";
  if (item.kind === "block" && item.family) return familyTitle(item.family);
  return categories[item.category];
}

const sheet = (value: unknown) => JSON.stringify(value);

const listed = (id: string, names: readonly string[]) =>
  [...new Set([...names, ...(otherNames[id] ?? [])])].join(", ");

/** What else people call it. */
function wordsOf(item: PageItem): string {
  if (item.kind === "block") return listed(item.id, templateWords(item));
  const sort = item.kind === "font" && item.about ? fontWords[item.about.class] : [];
  return listed(item.id, [...item.keywords, ...sort]);
}

function rowOf(item: PageItem, pictures: string): NameRow {
  const shot = item.kind === "block" ? `${item.id}-1280-light.webp` : `${item.id}-light.webp`;
  const fresh = (isDrawn(item) || item.kind === "hook") && isNew(item.id);
  const flags = `${existsSync(join(pictures, shot)) ? "p" : ""}${fresh ? "n" : ""}${plays(item) ? "m" : ""}`;
  return [item.id, item.title, wordsOf(item), tagOf(item), flags];
}

/**
 * search/drawings/<category>.json: the outline of every drawing in one category, as its lines and its
 * filled parts, by id. Search asks for the categories of the drawings it shows, two or three kilobytes
 * each.
 */
export function drawingFiles(): Map<string, string> {
  const files = new Map<string, Record<string, readonly [lines: string, filled: string]>>();
  for (const id of drawingIds()) {
    const drawing = readDrawing(id);
    const { stroke, fill } = art(drawing, "outline");
    const file = files.get(drawing.category) ?? {};
    file[id] = [stroke?.d ?? "", fill ?? ""];
    files.set(drawing.category, file);
  }
  return new Map([...files].map(([name, file]) => [`search/drawings/${name}.json`, sheet(file)]));
}

/** Every drawn icon in the order of its gallery, which finds the same ones. */
export const drawingRows = (): NameRow[] =>
  iconFacts().map(({ id, title, tags, category }) =>
    iconRow([id, title], iconGroups[category]?.title ?? "", tags),
  );

function pageTag({ path, group }: SitePage): string {
  if (group === "guides") return "Guide";
  if (group === "tools") return "Tool";
  if (path.startsWith("/docs/icons/") && path !== "/docs/icons/") return "Icons";
  if (path.startsWith("/docs/variables/") && path !== "/docs/variables/") return "Variables";
  return group === "browse" ? "Gallery" : "Category";
}

const pageRow = (page: SitePage): NameRow => [
  page.path,
  page.title,
  listed(page.path, page.names),
  pageTag(page),
  "",
];

/** What a page has besides its names: its sections, its props by the part they belong to, its other parts, its headings. */
function partsOf(item: DrawnItem | HookItem): PartsRow {
  const tables = isDrawn(item)
    ? item.props.map(({ component, rows }) => [component, Object.keys(rows)] as const)
    : [
        [
          item.title,
          [...Object.keys(item.parameters), ...Object.keys(item.returns.rows ?? {})],
        ] as const,
      ];
  const described = new Set<string>(tables.map(([component]) => component));
  const own = item.title.replaceAll(" ", "");
  const parts = item.imports.filter(
    (name) => name !== own && name.startsWith(own) && !described.has(name),
  );
  return [
    sectionsOf(item),
    tables.map(([component, props]) => `${component}:${props.join(" ")}`).join(";"),
    parts.join(" "),
    (item.notes ?? []).map(({ id, title }) => [id, title] as const),
  ];
}

/**
 * search/<folder>.json, one list of names for each folder, which its gallery filters with too;
 * search/icons.json and search/pages.json for the drawings and all other pages; then what search asks
 * for once it is open: search/texts.json, a sentence for each page, and search/parts.json, its props,
 * parts and headings. All small: what a piece adds to them comes from its entry alone.
 */
export const searchFiles: AssetWriter = async (all: readonly Item[]) => {
  const pictures = join(repo, "apps", "docs", "public", "pictures");
  const pieces = all.filter(hasPage);
  const pages = allPages(all);
  const addresses = new Set<string>(pieces.map(itemHref));
  const own = pages.filter(({ path, soon }) => !soon && path !== "/" && !addresses.has(path));
  const files = new Map<string, string>();
  for (const folder of folders) {
    const rows = pieces
      .filter(({ kind }) => kinds[kind].page === folder)
      .map((item) => rowOf(item, pictures));
    files.set(`search/${folder}.json`, sheet(rows));
  }
  // No drawing without a page to lead to.
  const hasIcons = own.some(({ path }) => path === "/docs/icons/");
  files.set("search/icons.json", sheet(hasIcons ? drawingRows() : []));
  if (hasIcons) for (const [path, content] of drawingFiles()) files.set(path, content);
  files.set("search/pages.json", sheet(own.map(pageRow)));
  const texts = [
    ...pieces.map(({ id, description }) => [id, description]),
    ...own.map(({ path, description }) => [path, description]),
  ];
  files.set("search/texts.json", sheet(Object.fromEntries(texts)));
  const parts = pieces.flatMap((item) =>
    isDrawn(item) || item.kind === "hook" ? [[item.id, partsOf(item)]] : [],
  );
  files.set("search/parts.json", sheet(Object.fromEntries(parts)));
  return files;
};
