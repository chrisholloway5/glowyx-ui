import type { Item, PageItem } from "../content/item.ts";
import { hasPage, type ItemCategory, isDrawn, kinds } from "../content/kinds.ts";
import { allPages } from "../content/pages.ts";
import { files } from "../lists/files.ts";
import { items } from "../lists/items.ts";

/** How the pieces hang together. For server files: it knows all of them. */

const byId = new Map<string, Item>(items.map((item) => [item.id, item]));
const stemOf = (path: string) => path.slice(path.lastIndexOf("/") + 1);

let live: ReadonlySet<string> | undefined;

/** Whether a page of the site has its words. The site's parts are written one after another. */
export function isLive(path: string): boolean {
  live ??= new Set(allPages(items).flatMap((page) => (page.soon ? [] : [page.path])));
  return live.has(path);
}

/** The page of a category, or its place in the list of all components while it has none. */
export function categoryHref(category: ItemCategory): string {
  if (category === "hooks") return "/docs/hooks/";
  const own = `/docs/categories/${category}/`;
  return isLive(own) ? own : `/docs/components/#${category}`;
}

/** Shared code has no page, and a piece is no part of itself. */
const partsOf = (id: string): PageItem[] =>
  (files[id] ?? []).flatMap((path) => {
    const part = byId.get(stemOf(path));
    return part && part.id !== id && hasPage(part) ? [part] : [];
  });

/** The pieces that come with one: what its files import, and what those do. Components first. */
export function builtWith(id: string): PageItem[] {
  const parts = partsOf(id);
  return [...parts.filter(isDrawn), ...parts.filter((part) => !isDrawn(part))];
}

let users: Map<string, PageItem[]> | undefined;

/** The pieces that a piece is part of, in the order of the lists: components and hooks, then templates. */
export function usedIn(id: string): PageItem[] {
  if (!users) {
    users = new Map();
    for (const item of items.filter(hasPage)) {
      for (const part of partsOf(item.id))
        users.set(part.id, [...(users.get(part.id) ?? []), item]);
    }
  }
  return users.get(id) ?? [];
}

/** The pieces that come after one in its category, going round at its end. */
export function moreLike({ id, kind, category }: PageItem, count: number): PageItem[] {
  // Fonts share a category with the components that set text.
  const like = items
    .filter(hasPage)
    .filter((item) => item.category === category && kinds[item.kind].page === kinds[kind].page);
  const at = like.findIndex((item) => item.id === id);
  return [...like.slice(at + 1), ...like.slice(0, at)].slice(0, count);
}
