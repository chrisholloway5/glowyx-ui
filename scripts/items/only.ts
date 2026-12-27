/**
 * The pieces that a run of the tests is about: `ONLY_PIECES="button dialog"` checks these two, "none" no
 * piece, and "all" or nothing at all every one. ci.yml sets it to what a pull request touches
 * (scripts/repo/touched.ts), and it works at home too:
 *   ONLY_PIECES="button dialog" npx playwright test --project=pieces
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ENTRIES, repo } from "./load.ts";

const E2E = "packages/ui/e2e";

const hasEntry = (id: string) => existsSync(join(repo, ENTRIES, `${id}.ts`));

/** The ids, or `undefined` for every piece. Throws for a name that no piece has: a typo would check nothing. */
export function onlyPieces(asked = process.env.ONLY_PIECES): ReadonlySet<string> | undefined {
  const ids = (asked ?? "").split(/\s+/).filter(Boolean);
  const [first] = ids;
  if (first === undefined || (ids.length === 1 && first === "all")) return undefined;
  if (ids.length === 1 && first === "none") return new Set();
  const unknown = ids.filter((id) => !hasEntry(id));
  if (unknown.length > 0) throw new Error(`ONLY_PIECES: no piece is called ${unknown.join(", ")}`);
  return new Set(ids);
}

/**
 * The browser tests of these pieces, from e2e/items, or of these whole templates, from e2e/templates, and
 * those of none, which hold what all of them share.
 */
export const specsOf = (
  ids: ReadonlySet<string>,
  folder: "items" | "templates" = "items",
): string[] =>
  readdirSync(join(repo, E2E, folder))
    .filter((name) => name.endsWith(".spec.ts"))
    .filter((name) => {
      const id = name.slice(0, -".spec.ts".length);
      return ids.has(id) || !hasEntry(id);
    });

/** Reads a folder of the library, or takes all of it from the barrel. */
const LOOKS_AT_ALL = /\breaddirSync\(|from "(?:\.\.?\/)+index\.js"/;

/**
 * The unit tests of these pieces, from packages/ui, and those that look at the whole library: they
 * belong to no piece, or read more than their own piece.
 */
export function unitTestsOf(ids: ReadonlySet<string>): string[] {
  const root = join(repo, "packages", "ui");
  return ["src", "test"]
    .flatMap((folder) =>
      readdirSync(join(root, folder), { recursive: true, encoding: "utf8" }).map(
        (path) => `${folder}/${path.replaceAll("\\", "/")}`,
      ),
    )
    .filter((path) => /\.test\.tsx?$/.test(path))
    .filter((path) => {
      const id = path.replace(/^.*\//, "").replace(/\.test\.tsx?$/, "");
      return (
        ids.has(id) || !hasEntry(id) || LOOKS_AT_ALL.test(readFileSync(join(root, path), "utf8"))
      );
    });
}
