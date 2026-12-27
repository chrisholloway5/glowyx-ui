/**
 * Which file of the package an icon is in. A file for each drawing would be 20,000 files at 10,000
 * drawings, and to install them would take a minute and a half on Windows. So icons whose ids begin
 * alike share a file, and patterns in package.json lead from `glowyx-ui/icons/calendar` to it: Node.js,
 * TypeScript and bundlers take the longest one that fits. A build still keeps only the icons it uses.
 *
 * files.json has the beginnings. Each letter is one of them, so every id has a file. They were cut from
 * the plan of 10,000 drawings, for 120 at most in a file. When a test says that a file has become too
 * large, add a longer beginning: every import goes on working, because its path stays the same.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Exports } from "../package/entry-points.ts";

/** What ids begin with, the longest first, which is the order to look in. */
export const beginnings: readonly string[] = (
  JSON.parse(readFileSync(join(import.meta.dirname, "files.json"), "utf8")) as string[]
).sort((a, b) => b.length - a.length || (a < b ? -1 : 1));

/** How ids in the same file as this one begin. */
export function beginningOf(id: string): string {
  const found = beginnings.find((beginning) => id.startsWith(beginning));
  if (found === undefined) throw new Error(`${id}: an id starts with a small letter`);
  return found;
}

/** A file's name without its ending. Windows has no file called "con", with whatever ending. */
export const fileName = (beginning: string) => `icons-${beginning}`;

/**
 * The paths of single icons in package.json. An id that is a beginning itself, such as `bag`, has a path
 * of its own beside `bag*`: to Node.js a star stands for one letter or more, to TypeScript also for none.
 */
export function iconPaths(ids: readonly string[]): Exports {
  const entry = (beginning: string) => {
    const file = `./dist/icons/${fileName(beginning)}`;
    return { types: `${file}.d.ts`, default: `${file}.js` };
  };
  const whole = new Set(ids);
  return Object.fromEntries(
    [...beginnings]
      .sort()
      .flatMap((beginning) => [
        ...(whole.has(beginning) ? [[`./icons/${beginning}`, entry(beginning)]] : []),
        [`./icons/${beginning}*`, entry(beginning)],
      ]),
  );
}
