import { expect, it } from "vitest";
import { filesOf } from "./files.ts";
import { blockFiles, loadLibrary, neededFiles, publicNames } from "./library.ts";
import { entry, folderOf } from "./made-up.ts";

const src = "packages/ui/src";
const library = await loadLibrary(
  folderOf({
    ...entry("component", "menu"),
    ...entry("component", "bar", { needs: ["menu"] }),
    ...entry("lib", "looks", { exports: ["looks", "Look"] }),
    ...entry("lib", "round"),
    ...entry("hook", "use-open"),
    ...entry("block", "page"),
    ...entry("theme", "ocean"),
    [`${src}/components/ui/menu.tsx`]: `import { looks } from "../../lib/looks.js";
import { useOpen } from "../../hooks/use-open.js";
export { looks };
export type MenuProps = object;
export const Menu = looks;`,
    [`${src}/components/ui/menu.test.tsx`]: 'import "../../lib/test-only.js";',
    [`${src}/components/ui/bar.tsx`]: "export const Bar = 1;",
    [`${src}/lib/looks.ts`]: `import { round } from "./round.js";
export type Look = string;
export const looks = 1;
export const inner = round;`,
    [`${src}/lib/round.ts`]: "export const round = 1;",
    [`${src}/hooks/use-open.ts`]: "export function useOpen() {}",
    "apps/docs/src/blocks/page/page.tsx":
      'import { Bar } from "glowyx-ui";\nimport { rows } from "./a-data";\nexport const Page = Bar;',
    "apps/docs/src/blocks/page/a-data.ts":
      'import type { Look } from "glowyx-ui";\nexport const rows = [];',
    "apps/docs/src/blocks/page/page.test.tsx": 'import { Menu } from "glowyx-ui";',
  }),
);

it("knows what is public, and which file gives it", () => {
  expect(publicNames(library).map(({ name, path }) => `${name} ${path.slice(src.length)}`)).toEqual(
    [
      "Bar /components/ui/bar.tsx",
      "MenuProps /components/ui/menu.tsx",
      "Menu /components/ui/menu.tsx",
      "useOpen /hooks/use-open.ts",
      "Look /lib/looks.ts",
      "looks /lib/looks.ts",
    ],
  );
});

it("puts a block's component before its other files, and leaves its tests out", () => {
  expect(blockFiles(library, "page").map((path) => path.split("/").at(-1))).toEqual([
    "page.tsx",
    "a-data.ts",
  ]);
});

it("names every file a piece needs, itself first", () => {
  const needed = neededFiles(library);
  expect(needed("menu")).toEqual([
    "components/ui/menu",
    "hooks/use-open",
    "lib/looks",
    "lib/round",
  ]);
  expect(needed("round")).toEqual(["lib/round"]);
  // By its entry's `needs`.
  expect(needed("bar")).toEqual([
    "components/ui/bar",
    "components/ui/menu",
    "hooks/use-open",
    "lib/looks",
    "lib/round",
  ]);
  // By what its files take from glowyx-ui, types too.
  expect(needed("page")).toEqual([...needed("bar")].sort());
  expect(needed("ocean")).toEqual([]);
  expect(() => needed("gone")).toThrow('no piece is called "gone"');
});

it("reads the real library", () => {
  expect(filesOf("button")).toEqual([
    "components/ui/button",
    "lib/button-variants",
    "lib/merge-class-name",
    "lib/script-address",
    "lib/unwrap-element",
  ]);
});
