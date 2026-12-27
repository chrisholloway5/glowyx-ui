import { readFileSync } from "node:fs";
import { join } from "node:path";
import { releases } from "../../../apps/docs/src/content/changelog.ts";
import { changelogMarkdown } from "../../../apps/docs/src/content/changelog-text.ts";
import { functionsOf, isHelper } from "../../../apps/docs/src/content/helpers.ts";
import type { Item, PageItem } from "../../../apps/docs/src/content/item.ts";
import { hasPage, isDrawn, itemHref, kinds } from "../../../apps/docs/src/content/kinds.ts";
import {
  helpersMarkdown,
  iconCategoryMarkdown,
  iconsMarkdown,
  listMarkdown,
  llmsText,
  pieceMarkdown,
  variablesMarkdown,
} from "../../../apps/docs/src/content/markdown.ts";
import { allPages, type SitePage } from "../../../apps/docs/src/content/pages.ts";
import { SITE_SHARE } from "../../../apps/docs/src/content/share.ts";
import { INDEX_NOW_KEY, SITE_URL } from "../../../apps/docs/src/content/site.ts";
import { sourceOf } from "../../../apps/docs/src/content/source-file.ts";
import { hasTwin } from "../../../apps/docs/src/content/twins.ts";
import { counts } from "../../../apps/docs/src/lists/counts.ts";
import { ENTRIES, repo } from "../../items/load.ts";
import { variableGroups, variableRows } from "../../items/variables.ts";
import { iconFacts } from "../icons.ts";
import { lastChanges } from "../last-changes.ts";
import { helperRows } from "../pages/helpers.ts";
import type { AssetWriter } from "../pages/types.ts";

/** The image of a link to any page without one of its own. `node scripts/docs/share.ts --site` draws it. */
export const SITE_SHARE_FILE = "scripts/docs/share/site.jpg";

/** The pieces that a page lists: those of its folder, or what is drawn of its category. */
function listedOn({ path }: Pick<SitePage, "path">, pieces: readonly PageItem[]): PageItem[] {
  const [, folder, category] = /^\/docs\/([\w-]+)\/(?:([\w-]+)\/)?$/.exec(path) ?? [];
  if (folder === "categories")
    return pieces.filter((item) => item.category === category && isDrawn(item));
  return category ? [] : pieces.filter(({ kind }) => kinds[kind].page === folder);
}

/** The newest of some days. They sort as texts do. */
const newest = (days: readonly (string | undefined)[]) =>
  days
    .filter((day) => day !== undefined)
    .sort()
    .at(-1);

/** The files a piece's page is made of. A folder stands for all that is in it. */
function filesOf(item: PageItem): string[] {
  const source = sourceOf(item);
  return [
    `${ENTRIES}/${item.id}.ts`,
    ...(source ? [source] : []),
    ...("examples" in item ? item.examples : []).map((key) => `apps/docs/src/examples/${key}.tsx`),
    ...(item.kind === "block" ? [`apps/docs/src/blocks/${item.id}/`] : []),
  ];
}

/** When each page last changed, as far as that can be told. */
function pageDays(pages: readonly SitePage[], pieces: readonly PageItem[]) {
  const days = lastChanges(["apps/docs/src", "packages/ui/src"]);
  const folders = new Map<string, string>();
  for (const [path, day] of days) {
    const folder = /^apps\/docs\/src\/blocks\/[^/]+\//.exec(path)?.[0];
    if (folder) folders.set(folder, newest([day, folders.get(folder)]) ?? day);
  }
  const dayOf = (path: string) => days.get(path) ?? folders.get(path);
  const ofPiece = new Map(
    pieces.map((item) => [itemHref(item), newest(filesOf(item).map(dayOf))] as const),
  );
  const versions = releases();
  const ofVersion = new Map<string, string>(versions.map(({ path, day }) => [path, day]));
  return new Map(
    pages.map((page) => {
      if (page.group === "changelog")
        return [page.path, ofVersion.get(page.path) ?? versions[0]?.day] as const;
      const listed = listedOn(page, pieces).map((item) => ofPiece.get(itemHref(item)));
      const slug = page.group === "guides" ? page.path.split("/")[2] : undefined;
      const guide = slug && dayOf(`apps/docs/src/guides/${slug}.tsx`);
      return [page.path, ofPiece.get(page.path) ?? (guide || newest(listed))] as const;
    }),
  );
}

function sitemap(pages: readonly SitePage[], pieces: readonly PageItem[]): string {
  const days = pageDays(pages, pieces);
  const urls = pages.map(({ path }) => {
    const day = days.get(path);
    return `<url><loc>${SITE_URL}${path}</loc>${day ? `<lastmod>${day}</lastmod>` : ""}</url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>
`;
}

/** Only for a site at the root of its host: nobody reads this file under a path. */
export function robotsTxt(site: string): string | undefined {
  if (new URL(site).pathname !== "/") return undefined;
  return `User-agent: *\nAllow: /\n\nSitemap: ${site.replace(/\/$/, "")}/sitemap.xml\n`;
}

/** The drawn icons of the category that an address ends with, by id. */
const drawingsAt = (path: string) =>
  iconFacts()
    .filter(({ category }) => path.endsWith(`/${category}/`))
    .sort((a, b) => (a.id < b.id ? -1 : 1));

/** The Markdown of a page that isn't a piece's. A guide's is made from its finished page (guide-twins.ts). */
function ownMarkdown(page: SitePage, items: readonly Item[]): string | undefined {
  if (page.group === "guides") return undefined;
  if (page.group === "changelog") return changelogMarkdown(page);
  if (page.path === "/docs/icons/") return iconsMarkdown(page);
  if (page.path.startsWith("/docs/icons/"))
    return iconCategoryMarkdown(page, drawingsAt(page.path));
  if (page.path === "/docs/helpers/") return helpersMarkdown(page, helperRows(items));
  if (page.path === "/docs/variables/")
    return variablesMarkdown(page, variableRows(items), variableGroups);
  return listMarkdown(page, listedOn(page, items.filter(hasPage)));
}

/** sitemap.xml, llms.txt, the Markdown twin of each page, and the image that most links to the site show. */
export const textFiles: AssetWriter = async (all, only) => {
  const pieces = all.filter(hasPage);
  const files = new Map<string, string | Uint8Array>();
  const twin = (path: string, text: string) => files.set(`${path.slice(1)}index.md`, text);
  for (const item of pieces)
    if (!only || only.has(item.id)) twin(itemHref(item), pieceMarkdown(item));
  files.set(SITE_SHARE.slice(1), readFileSync(join(repo, SITE_SHARE_FILE)));
  if (only) return files;

  const pages = allPages(all).filter(({ soon }) => !soon);
  const ofPieces = new Set<string>(pieces.map(itemHref));
  for (const page of pages) {
    if (ofPieces.has(page.path) || !hasTwin(page)) continue;
    const text = ownMarkdown(page, all);
    if (text) twin(page.path, text);
  }
  const counted: Readonly<Record<string, number>> = {
    "/docs/icons/": counts.drawings,
    "/docs/variables/": counts.variables,
    "/docs/helpers/": all.filter(isHelper).flatMap(functionsOf).length,
  };
  const count = (path: string) =>
    counted[path] ?? (listedOn({ path: path as `/${string}/` }, pieces).length || undefined);
  // The categories of icons are listed in the twin of all icons, and the versions in the changelog's.
  const listed = pages.filter(
    (page) =>
      hasTwin(page) &&
      !ofPieces.has(page.path) &&
      !/^\/(?:docs\/icons|changelog)\/./.test(page.path),
  );
  files.set("llms.txt", llmsText(listed, count));
  files.set("sitemap.xml", sitemap(pages, pieces));
  const robots = robotsTxt(SITE_URL);
  if (robots) files.set("robots.txt", robots);
  files.set(`${INDEX_NOW_KEY}.txt`, INDEX_NOW_KEY);
  return files;
};
