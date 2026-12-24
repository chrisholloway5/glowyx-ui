import { rmSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { type Library, loadLibrary } from "../items/library.ts";
import { entry, example, folderOf } from "../items/made-up.ts";
import { changedPieces, fileProblems, ownerIn, ownFiles } from "./pieces.ts";

const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

async function library(files: Record<string, string>): Promise<Library> {
  const root = folderOf(files);
  roots.push(root);
  return loadLibrary(root);
}

const ui = "packages/ui/src/components/ui";
const docs = "apps/docs/src";
const chip = {
  ...entry("component", "chip"),
  ...example("chip-basic"),
  [`${ui}/chip.tsx`]: 'import { shade } from "../../lib/shade.js";\nexport const Chip = shade;\n',
  [`${ui}/chip.test.tsx`]: "",
  "packages/ui/src/lib/shade.ts": "export const shade = () => null;\n",
  ...entry("lib", "shade"),
};

function problems(library: Library, id: string, isNew = false): string[] {
  const item = library.byId.get(id);
  if (!item) throw new Error(`no ${id}`);
  return fileProblems(library, item, isNew);
}

describe("the files of a piece", () => {
  it("are all it brings, and nothing of a piece whose name starts the same", async () => {
    const made = await library({
      ...chip,
      ...entry("component", "chip-group"),
      ...example("chip-group-basic"),
      [`${ui}/chip-group.tsx`]: "",
      "packages/ui/e2e/items/chip.spec.ts": "",
      "packages/ui/e2e/items/chip.fixture.tsx": "",
      "packages/ui/e2e/items/chip-group.spec.ts": "",
      ".changeset/chip.md": "",
    });
    const item = made.byId.get("chip");
    expect(item && ownFiles(made, item)).toEqual([
      ".changeset/chip.md",
      `${docs}/content/items/chip.ts`,
      `${docs}/examples/chip-basic.tsx`,
      "packages/ui/e2e/items/chip.fixture.tsx",
      "packages/ui/e2e/items/chip.spec.ts",
      `${ui}/chip.test.tsx`,
      `${ui}/chip.tsx`,
    ]);
    const owner = ownerIn(made);
    expect(owner(`${docs}/examples/chip-group-basic.tsx`)).toBe("chip-group");
    expect(owner(`${ui}/chip.test.tsx`)).toBe("chip");
    expect(owner("packages/ui/e2e/items/page.ts")).toBeUndefined();
    expect(owner("packages/ui/src/index.ts")).toBeUndefined();
    expect(owner("README.md")).toBeUndefined();
  });

  it("are complete when nothing is said", async () => {
    expect(problems(await library(chip), "chip")).toEqual([]);
  });

  it("are missed one by one", async () => {
    const made = await library({
      ...entry("component", "chip", { variants: { axes: { size: ["sm", "md"] } } }),
      ...entry("block", "wall"),
      [`${docs}/blocks/wall/wall.tsx`]: "",
    });
    expect(problems(made, "chip", true)).toEqual([
      `${ui}/chip.tsx: isn't there, and is the piece itself`,
      `${ui}/chip.test.tsx: isn't there: every piece has tests of its own`,
      `${docs}/examples/chip-basic.tsx: isn't there, and the entry names it`,
      `${docs}/variants/chip.tsx: isn't there, and the entry has variants`,
      ".changeset/chip.md: isn't there: a new piece says so",
    ]);
    // Not the changelog's line: a template isn't in the package.
    expect(problems(made, "wall", true)).toEqual([
      `${docs}/blocks/wall/wall.test.tsx: isn't there: every template has a test`,
    ]);
  });

  it("say what is left to do, and where", async () => {
    const made = await library({
      ...chip,
      ...entry("component", "chip", { title: "TODO: name it" }),
      [`${ui}/chip.tsx`]: "// first\n/** TODO: say what it is for. */\nexport const Chip = 1;\n",
    });
    expect(problems(made, "chip")).toEqual([
      expect.stringMatching(/items\/chip\.ts:1: to do: name it/),
      `${ui}/chip.tsx:2: to do: say what it is for.`,
    ]);
  });
});

describe("the changed pieces", () => {
  it("are those with a file of their own that changed, and those that use one", async () => {
    const made = await library({
      ...chip,
      ...entry("component", "badge"),
      ...example("badge-basic"),
      [`${ui}/badge.tsx`]: "export const Badge = 1;\n",
    });
    const ids = (...paths: string[]) => changedPieces(made, paths).ids;
    expect(ids(`${docs}/examples/badge-basic.tsx`)).toEqual(["badge"]);
    expect(ids("packages/ui/src/lib/shade.ts")).toEqual(["chip", "shade"]);
    expect(ids("packages/ui/src/lib/shade.test.ts")).toEqual(["shade"]);
    expect(ids("README.md", `${ui}/gone.tsx`)).toEqual([]);
    expect(changedPieces(made, ["packages/ui/src/lib/shade.ts"], 1)).toEqual({
      ids: ["shade"],
      leftOut: 1,
    });
  });
});
