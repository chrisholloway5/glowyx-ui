import { posix } from "node:path";
import { describe, expect, it } from "vitest";
import { ownerIn } from "../item/pieces.ts";
import { type Library, loadLibrary, neededFiles, SOURCES } from "./library.ts";
import { entry, folderOf } from "./made-up.ts";
import { usersIn } from "./users.ts";

const ui = `${SOURCES}/components/ui`;
const items = "packages/ui/e2e/items";
const docs = "apps/docs/src";

/** The pieces that feel a change to a file, by path. */
function idsIn(library: Library): (...paths: string[]) => string[] {
  const users = usersIn(library);
  const owner = ownerIn(library);
  return (...paths) => [...new Set([...users(paths)].flatMap((path) => owner(path) ?? []))].sort();
}

const made = await loadLibrary(
  folderOf({
    ...entry("lib", "shade", { exports: ["shade"] }),
    [`${SOURCES}/lib/shade.ts`]: "export const shade = 1;",
    ...entry("component", "chip"),
    [`${ui}/chip.tsx`]: 'import { shade } from "../../lib/shade.js";\nexport const Chip = shade;',
    [`${ui}/chip.test.tsx`]: 'import { Chip } from "./chip.js";\nChip;',
    ...entry("component", "chip-list"),
    [`${ui}/chip-list.tsx`]: 'import { Chip } from "./chip.js";\nexport const ChipList = Chip;',
    // It uses the list in an example alone.
    ...entry("component", "card"),
    [`${ui}/card.tsx`]: "export const Card = 1;",
    [`${docs}/examples/card-basic.tsx`]:
      'import { Card, ChipList } from "glowyx-ui";\nexport default [Card, ChipList];',
    // And these in a table of variants, a template, a unit test and a fixture.
    ...entry("component", "drawn"),
    [`${ui}/drawn.tsx`]: "export const Drawn = 1;",
    [`${docs}/variants/drawn.tsx`]: 'import { Card } from "glowyx-ui";\nexport default Card;',
    ...entry("block", "front"),
    [`${docs}/blocks/front/front.tsx`]: 'import { rows } from "./rows";\nexport const Page = rows;',
    [`${docs}/blocks/front/rows.ts`]:
      'import { Card } from "glowyx-ui";\nexport const rows = Card;',
    ...entry("component", "tested"),
    [`${ui}/tested.tsx`]: "export const Tested = 1;",
    [`${ui}/tested.test.tsx`]: 'const { Card } = await import("./card.js");\nCard;',
    ...entry("component", "seen"),
    [`${ui}/seen.tsx`]: "export const Seen = 1;",
    [`${items}/seen.spec.ts`]: 'import { page } from "./page.js";\npage;',
    [`${items}/seen.fixture.tsx`]: 'import { Card } from "glowyx-ui";\nCard;',
    // A browser test that draws the fixture of another, through a helper.
    ...entry("lib", "shape"),
    [`${SOURCES}/lib/shape.ts`]: "export const shape = 1;",
    [`${items}/shape.spec.ts`]: 'import { shapePage } from "./shape-page.js";\nshapePage("a");',
    [`${items}/shape-page.ts`]: 'export const shapePage = () => itemPage("shapes");',
    [`${items}/page.ts`]: "export const page = 1;",
    [`${items}/shapes.fixture.tsx`]: 'import { Drawn } from "glowyx-ui";\nDrawn;',
    // One that bundles a source file by its name.
    ...entry("lib", "bundled"),
    [`${SOURCES}/lib/bundled.ts`]: "export const bundled = 1;",
    [`${items}/bundled.spec.ts`]: 'const entry = join(lib, "shade.ts");',
    [`${items}/chip.probe.ts`]: "export const probe = 1;",
    [`${items}/chip.spec.ts`]: 'const entry = join(import.meta.dirname, "chip.probe.ts");',
    // Its entry says that it needs another, and none of its files does.
    ...entry("component", "beside", { needs: ["tested"] }),
    [`${ui}/beside.tsx`]: "export const Beside = 1;",
    ...entry("component", "lost"),
    [`${ui}/lost.tsx`]: 'import { gone } from "../../lib/gone.js";\nexport const Lost = gone;',
    ...entry("component", "stale"),
    [`${ui}/stale.tsx`]: "export const Stale = 1;",
    [`${docs}/examples/stale-basic.tsx`]: 'import { Gone } from "glowyx-ui";\nexport default Gone;',
    // One that stands on packages of its own, and is taken from its own path.
    ...entry("component", "heavy", { ownPackages: ["heavy-package"] }),
    [`${ui}/heavy.tsx`]: "export const Heavy = 1;",
    ...entry("component", "heavy-bar"),
    [`${ui}/heavy-bar.tsx`]: "export const HeavyBar = 1;",
    [`${docs}/examples/heavy-bar-basic.tsx`]:
      'import { Heavy } from "glowyx-ui/heavy";\nexport default Heavy;',
    ...entry("component", "alone"),
    [`${ui}/alone.tsx`]: "export const Alone = 1;",
  }),
);

describe("what a change to a file can break", () => {
  const ids = idsIn(made);
  // It takes a name that nobody exports, so every change may be the one that took it away.
  const always = ["stale"];

  it("is what uses it, all the way up, in a source file or in anything a piece is checked with", () => {
    expect(ids(`${ui}/alone.tsx`)).toEqual(["alone", ...always]);
    expect(ids(`${ui}/chip-list.tsx`)).toEqual(["card", "chip-list", ...always]);
    expect(ids(`${ui}/chip.tsx`)).toEqual(["card", "chip", "chip-list", ...always]);
    expect(ids(`${ui}/card.tsx`)).toEqual(["card", "drawn", "front", "seen", ...always, "tested"]);
    expect(ids(`${ui}/drawn.tsx`)).toEqual(["drawn", "shape", ...always]);
    expect(ids(`${SOURCES}/lib/shade.ts`)).toEqual([
      ...["bundled", "card", "chip", "chip-list", "shade"],
      ...always,
    ]);
  });

  it("is only the piece itself for a test, an example or a table of variants, which nobody uses", () => {
    expect(ids(`${ui}/chip.test.tsx`)).toEqual(["chip", ...always]);
    expect(ids(`${docs}/examples/card-basic.tsx`)).toEqual(["card", ...always]);
    expect(ids(`${docs}/variants/drawn.tsx`)).toEqual(["drawn", ...always]);
    expect(ids(`${items}/seen.fixture.tsx`)).toEqual(["seen", ...always]);
  });

  it("is what takes a piece from its own path, and nothing else", () => {
    expect(ids(`${ui}/heavy.tsx`)).toEqual(["heavy", "heavy-bar", ...always]);
  });

  it("is a piece that says it needs it", () => {
    expect(ids(`${ui}/tested.tsx`)).toEqual(["beside", ...always, "tested"]);
  });

  it("is what still names a file that is gone", () => {
    expect(ids(`${SOURCES}/lib/gone.ts`)).toEqual(["lost", ...always]);
  });

  it("is nothing when nothing changed", () => {
    expect(ids()).toEqual([]);
  });
});

describe("the library", () => {
  it("has no import and no name that leads nowhere, and nothing that takes all of it", async () => {
    const library = await loadLibrary();
    expect(idsIn(library)("a file that nobody uses")).toEqual([]);
  });

  // A test may read or bundle a file that it doesn't import, and users.ts knows some ways to name one.
  it("has no test that opens a piece's file in a way that nobody noticed", async () => {
    const library = await loadLibrary();
    const users = usersIn(library);
    const folders = [SOURCES, "packages/ui/e2e", "packages/ui/test", `${docs}/blocks`];
    const files = folders.flatMap((folder) => library.files(folder));
    const known = new Set([...files, ...library.files(`${docs}/examples`)]);
    const named = files
      .filter((path) => /\.test\.tsx?$|\/e2e\/.*\.tsx?$/.test(path))
      .flatMap((path) =>
        Array.from(library.read(path).matchAll(/["'`]([\w./-]+)["'`]/g), ([, name = ""]) => [
          posix.join(posix.dirname(path), name),
          posix.join("packages/ui/src/lib", name),
          name,
        ])
          .flat()
          .filter((file) => file !== path && known.has(file))
          .map((file) => ({ path, file })),
      );
    // A theme's sheet, which many of them read, means every piece anyway (touched.ts). The list of all
    // exports is written by sync, and it changes only when a piece does.
    const code = named.filter(({ file }) => /\.tsx?$/.test(file) && file !== `${SOURCES}/index.ts`);
    expect(code.length).toBeGreaterThan(10);
    const missed = code.filter(({ path, file }) => !users([file]).has(path));
    expect(missed).toEqual([]);
  });

  // library.ts finds what a piece needs from the other end, for the registry: the two have to agree.
  it("knows every file that a piece needs as one whose change it feels", {
    timeout: 120_000,
  }, async () => {
    const library = await loadLibrary();
    const needed = neededFiles(library);
    const users = usersIn(library);
    const owner = ownerIn(library);
    const files = new Map<string, string[]>();
    for (const { id, kind } of library.items) {
      if (kind === "theme" || kind === "font") continue;
      for (const file of needed(id)) files.set(file, [...(files.get(file) ?? []), id]);
    }
    expect(files.size).toBeGreaterThan(500);
    const missed = library.sources.flatMap((path) => {
      const felt = new Set([...users([path])].map(owner));
      const module = path.slice(SOURCES.length + 1).replace(/\.tsx?$/, "");
      return (files.get(module) ?? []).filter((id) => !felt.has(id)).map((id) => `${id}: ${path}`);
    });
    expect(missed).toEqual([]);
  });
});
