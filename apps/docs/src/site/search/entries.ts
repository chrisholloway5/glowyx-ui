import { doors, examples } from "../../generated/search";
import type { HitGroup } from "./rank";
import type { Folder } from "./rows";
import type { Door } from "./search-dialog";
import { countOf, headingOf } from "./words";

/** How many of one kind stand in the list. The gallery has the others. */
const IN_A_GROUP = 5;

/** One row of the search dialog. `label` is what it says, `id` tells it from the others. */
export type Entry = { id: string; label: string } & (
  | { kind: "door"; href: string; door: Door }
  | { kind: "try" }
  | { kind: "hit"; href: string; hit: HitGroup["hits"][number] }
  | { kind: "all"; href: string; folder: Folder }
);

export interface EntryGroup {
  label: string;
  items: readonly Entry[];
}

export const BROWSE = "Browse";
export const TRY = "Try";

/** What stands there before anything is typed. */
export const start: readonly EntryGroup[] = [
  {
    label: BROWSE,
    items: doors.map((door) => ({
      kind: "door",
      id: `door ${door.title}`,
      label: door.title,
      href: door.href,
      door,
    })),
  },
  {
    label: TRY,
    items: examples.map((words) => ({ kind: "try", id: `try ${words}`, label: words })),
  },
];

/** The best of each kind, and the way to the rest. */
export const entriesOf = (groups: readonly HitGroup[]): readonly EntryGroup[] =>
  groups.map(({ folder, hits, all }) => {
    const items: Entry[] = hits.slice(0, IN_A_GROUP).map((hit) => ({
      kind: "hit",
      id: hit.href,
      label: hit.row[1],
      href: hit.href,
      hit,
    }));
    if (folder !== "pages" && all.count > items.length) {
      items.push({
        kind: "all",
        id: `all ${folder}`,
        label: `All ${countOf(folder, all.count)} for “${all.query}”`,
        href: `/docs/${folder}/?q=${encodeURIComponent(all.query)}`,
        folder,
      });
    }
    return { label: headingOf(folder), items };
  });

/** "5 of 34 templates", or "12 of 80 results" when they are of several kinds. */
export function sayCount(groups: readonly HitGroup[]): string {
  let shown = 0;
  let found = 0;
  for (const { hits, all } of groups) {
    shown += Math.min(hits.length, IN_A_GROUP);
    found += Math.max(hits.length, all.count);
  }
  const [only, ...others] = groups;
  if (!only) return "No results";
  const what =
    others.length === 0
      ? countOf(only.folder, found)
      : `${found.toLocaleString("en-US")} ${found === 1 ? "result" : "results"}`;
  return shown < found ? `${shown} of ${what}` : what;
}
