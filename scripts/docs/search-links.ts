/**
 * Holds the files of the search against the finished pages: a result that leads to a section or a
 * heading must find it there. scripts/docs/build.ts asks it.
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { type SectionLetter, sections } from "../../apps/docs/src/content/sections.ts";
import type { NameRow } from "../../apps/docs/src/site/find-pieces.ts";
import { folders, hrefOf, type Parts } from "../../apps/docs/src/site/search/rows.ts";

/** Gives the text of a file of the site by its path, and rejects when there is none. */
type Read = (path: string) => Promise<string>;

const ID = /\sid="([^"]+)"/g;

/** One line for each result that would lead nowhere. */
export async function searchProblems(
  out: string,
  read: Read = (path) => readFile(join(out, path), "utf8"),
): Promise<string[]> {
  const file = async (name: string) => JSON.parse(await read(`search/${name}.json`)) as unknown;
  const parts = (await file("parts")) as Parts;
  const problems: string[] = [];
  for (const folder of folders) {
    // All drawings are on one page.
    if (folder === "icons") continue;
    for (const [id, title] of (await file(folder)) as readonly NameRow[]) {
      // A file of helper functions is a place on their page.
      const [address = "", place] = hrefOf(folder, id).split("#");
      let page: string;
      try {
        page = await read(`${address.slice(1)}index.html`);
      } catch {
        problems.push(`search: "${title}" leads to ${address}, which isn't there`);
        continue;
      }
      if (place && !page.includes(` id="${place}"`))
        problems.push(`search: ${address} has no #${place}`);
      const inside = folder === "components" || folder === "hooks" ? parts[id] : undefined;
      if (!inside) continue;
      const [letters, , , headings] = inside;
      const there = new Set([...page.matchAll(ID)].map(([, found]) => found));
      const wanted = [
        ...[...letters].map((letter) => sections[letter as SectionLetter].id),
        ...headings.map(([heading]) => heading),
      ];
      for (const place of wanted) {
        if (!there.has(place)) problems.push(`search: ${address} has no #${place}`);
      }
    }
  }
  return problems;
}
