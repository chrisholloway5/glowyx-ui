import { parseSync } from "vite";
import { describe, expect, it } from "vitest";
import { type Library, loadLibrary, resolveImport, sourcesOf, stemOf } from "../items/library.ts";

/** What a source file asks for as it is read: neither types, nor what an `import()` brings later. */
function askedAtOnce(path: string, source: string): string[] {
  const { module } = parseSync(path, source);
  return [
    ...module.staticImports
      // Without an entry it is `import "./file.js"`, for its effect.
      .filter(({ entries }) => entries.length === 0 || entries.some(({ isType }) => !isType))
      .map(({ moduleRequest }) => moduleRequest.value),
    ...module.staticExports.flatMap(({ entries }) =>
      entries.flatMap(({ isType, moduleRequest }) => (isType ? [] : (moduleRequest?.value ?? []))),
    ),
  ];
}

/** The ids of all that a page loads with a piece, in one go. */
function broughtBy(library: Library, id: string): Set<string> {
  const files = new Set<string>();
  const add = (path: string | undefined) => {
    if (!path || files.has(path)) return;
    files.add(path);
    for (const from of askedAtOnce(path, library.read(path))) {
      if (from.startsWith(".")) add(resolveImport(library, from, path));
    }
  };
  sourcesOf(library, id).forEach(add);
  return new Set([...files].map(stemOf));
}

const library = await loadLibrary();

it("tells what is asked for at once from types and from what comes later", () => {
  const source = `
    import "./effect.js";
    import type { A } from "./type.js";
    import { type B } from "./types.js";
    import { type C, d } from "./both.js";
    export { e } from "./passed-on.js";
    export type { F } from "./type-passed-on.js";
    const later: typeof import("./late.js") = await import("./late.js");
  `;
  expect(askedAtOnce("a.ts", source)).toEqual(["./effect.js", "./both.js", "./passed-on.js"]);
});

// Each of these was in the script of every page that had the piece, and few pages, or none, used it.
describe("the weight a piece brings", () => {
  it.each([
    ["shortcut-keys", "dialog", "it draws keys, and only the list of all of them opens"],
    ["shortcut-keys", "search-field", "that belongs to the list, too"],
    ["data-table-filters", "drawer", "only a narrow window opens it"],
    ["mobile-nav", "drawer", "only a press on its button opens it"],
    ["money", "region-data", "an amount needs its digits, and not each country's calling code"],
  ])("%s brings no %s: %s", (id, other) => {
    const brought = broughtBy(library, id);
    expect(brought).toContain(id);
    expect(sourcesOf(library, other)).toHaveLength(1);
    expect([...brought]).not.toContain(other);
  });
});
