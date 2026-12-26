import { files } from "../lists/files.ts";
import type { Item, PageItem } from "./item.ts";
import { isDrawn } from "./kinds.ts";

/** The picture that a link in a chat or a feed shows, in pixels. */
export const shareSize = { width: 1200, height: 630 } as const;

/** Where the pieces' own share images lie, from apps/docs/public. */
export const SHARES = "share";
/** The one that every other page shows, by its address on the site. */
export const SITE_SHARE = "/glowyx-ui.jpg";

/** How many drawn pieces get a share image of their own. Each costs the site about 50 kB. */
const DRAWN = 200;

/** How many other pieces are built with each. */
function uses(items: readonly Item[]): ReadonlyMap<string, number> {
  const count = new Map<string, number>();
  for (const { id } of items) {
    // The list names files from packages/ui/src, the piece's own first.
    for (const file of files[id] ?? []) {
      const used = file.slice(file.lastIndexOf("/") + 1);
      if (used !== id) count.set(used, (count.get(used) ?? 0) + 1);
    }
  }
  return count;
}

/** What people show each other for its looks. */
const SHOWN: ReadonlySet<string> = new Set(["chart", "effect"]);

/** The pieces with a share image of their own: every template and section, all charts and effects, and then the drawn pieces that most others use. */
export function sharedPieces(items: readonly Item[]): PageItem[] {
  const count = uses(items);
  const used = (item: Item) => count.get(item.id) ?? 0;
  const drawn = items
    .filter(isDrawn)
    .sort((a, b) => Number(SHOWN.has(b.kind)) - Number(SHOWN.has(a.kind)) || used(b) - used(a))
    .slice(0, DRAWN);
  return [...drawn, ...items.filter((item) => item.kind === "block" || item.kind === "template")];
}
