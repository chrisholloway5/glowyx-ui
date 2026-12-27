/** The lists of the npm package: its barrel, its paths and the files that a server renders. */
import { existsSync } from "node:fs";
import { join, posix } from "node:path";
import { drawingIds } from "../icons/drawing.ts";
import { iconPaths } from "../icons/files.ts";
import { byPath, type Library, moduleOf, publicNames, SOURCES } from "../items/library.ts";
import type { Exports } from "../package/entry-points.ts";
import { startsWithUseClient } from "../registry/lib.ts";
import { sheets as readyStyles } from "../theme/effects/sheets.ts";

/** Each file that gives the barrel something, or with `withApart` has a path alone, with its names. */
function publicFiles(library: Library, withApart = false) {
  const files = new Map<string, { name: string; type: boolean }[]>();
  for (const { path, name, type, apart } of publicNames(library)) {
    if (apart && !withApart) continue;
    files.set(path, [...(files.get(path) ?? []), { name, type }]);
  }
  return files;
}

/** packages/ui/src/index.ts: it names every export, so one that comes or goes shows in its diff. */
export const barrel = (library: Library): string => exportLines(publicFiles(library));

/**
 * The same lines for the pieces that aren't in it, because they stand on packages of their own. No
 * file has them: they are for the scripts that ask where a public name comes from.
 */
export function apartExports(library: Library): string {
  const inBarrel = publicFiles(library);
  const all = publicFiles(library, true);
  return exportLines(new Map([...all].filter(([path]) => !inBarrel.has(path))));
}

function exportLines(files: ReturnType<typeof publicFiles>): string {
  return Array.from(files, ([path, names]) => {
    const from = `from "./${moduleOf(path)}.js";`;
    if (names.every(({ type }) => type)) {
      return `export type { ${names.map(({ name }) => name).join(", ")} } ${from}`;
    }
    return `export { ${names.map(({ name, type }) => (type ? `type ${name}` : name)).join(", ")} } ${from}`;
  }).join("\n");
}

const styles = (name: string) => ({ types: `./dist/${name}.d.ts`, default: `./dist/${name}` });

/**
 * The key "exports" of packages/ui/package.json. Every module that gives the barrel a value has a path
 * named like its file. One that gives types only has none: types add nothing to a page.
 */
export function packageExports(library: Library): Exports {
  const modules = Array.from(publicFiles(library, true), ([path, names]) =>
    names.some(({ type }) => !type) ? moduleOf(path) : [],
  )
    .flat()
    .map((module) => ({ module, name: posix.basename(module) }))
    .sort((a, b) => byPath(a.name, b.name));
  const named = (folder: string, name: string) =>
    library
      .files(folder)
      .filter((path) => path.endsWith(".css"))
      .map((path) => `${name}/${posix.basename(path)}`);
  const scales = named(`${SOURCES}/styles/colors`, "colors");
  // Hand-written sheets that an app imports beside theme.css or styles.css.
  const extras = library
    .files(`${SOURCES}/styles`)
    .map((path) => posix.basename(path))
    .filter((name) => ["language-styles.css", "system-fonts.css", "type-scale.css"].includes(name));
  const sheets = [
    ...extras,
    // Ready styles have a second file, for an app without Tailwind.
    ...named(`${SOURCES}/themes`, "themes").flatMap((name) => {
      const file = posix.basename(name);
      return posix.basename(file, ".css") in readyStyles ? [name, `themes/plain/${file}`] : name;
    }),
    ...(scales.length > 0 ? ["colors.css"] : []),
    ...scales,
  ];
  // Thousands of names: they have an index of their own, and the barrel has none of them.
  const icons = join(library.root, "packages/ui/icons");
  return {
    ".": { types: "./dist/index.d.ts", default: "./dist/index.js" },
    "./styles.css": styles("styles.css"),
    "./theme.css": styles("theme.css"),
    "./theme-only.css": styles("theme-only.css"),
    ...Object.fromEntries(
      modules.map(({ module, name }) => [
        `./${name}`,
        { types: `./dist/${module}.d.ts`, default: `./dist/${module}.js` },
      ]),
    ),
    ...(existsSync(icons) && {
      "./icons": { types: "./dist/icons/index.d.ts", default: "./dist/icons/index.js" },
      ...iconPaths(drawingIds(icons)),
    }),
    ...Object.fromEntries(sheets.map((name) => [`./${name}`, styles(name)])),
    "./tokens.json": "./dist/tokens.json",
    "./tokens.resolver.json": "./dist/tokens.resolver.json",
    "./package.json": "./package.json",
  };
}

/** scripts/package/server-safe-list.ts: the components and hooks without "use client". */
export function serverSafeList(library: Library): string {
  const safe = library.sources
    .filter((path) => !path.startsWith(`${SOURCES}/lib/`))
    .filter((path) => !startsWithUseClient(library.read(path)))
    .map((path) => `dist/${moduleOf(path)}.js`);
  return `/**
 * The components and hooks with no state, no effects and no handlers: they have no "use client", so
 * a server component renders them and the page ships no code of theirs, only that of the components
 * they draw.
 */
export const serverSafe: readonly string[] = ${JSON.stringify(safe)};`;
}
