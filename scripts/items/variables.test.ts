import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { Item } from "../../apps/docs/src/content/item.ts";
import { loadItems } from "./load.ts";
import { groupWords, settableIn, variableGroups, variableRows } from "./variables.ts";

const items = await loadItems();
const rows = variableRows(items);
const rowOf = (name: string) => rows.find((row) => row.name === name);
const drawn = items.find((item) => item.kind === "component") as Extract<
  Item,
  { kind: "component" }
>;

const made: string[] = [];
afterEach(() => {
  for (const folder of made.splice(0)) rmSync(folder, { recursive: true, force: true });
});
/** A library with these files and no others. */
function library(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), "glowyx-variables-"));
  made.push(root);
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
}
const tokens = "packages/ui/src/tokens";

describe("variableRows", () => {
  it("gives each variable once, in one of the groups, with a sentence", () => {
    const names = rows.map(({ name }) => name);
    expect(new Set(names).size).toBe(names.length);
    for (const { name, group, what } of rows) {
      expect(Object.keys(variableGroups), name).toContain(group);
      expect(what, name).toMatch(/^[A-Z].{8,}\.$/);
    }
  });

  it("tells the values of dark and wireframe mode where they differ", () => {
    expect(rowOf("--primary")).toMatchObject({ group: "colors", type: "color" });
    expect(rowOf("--primary")?.dark).toMatch(/^oklch\(/);
    expect(rowOf("--primary")?.wireframeDark).toMatch(/^oklch\(/);
    expect(rowOf("--radius")).toMatchObject({
      group: "shape",
      type: "radius",
      dark: null,
      wireframe: "0rem",
      wireframeDark: null,
    });
    expect(rowOf("--chart-1")?.group).toBe("charts");
    expect(rowOf("--glowyx-text-body-sm-size")).toMatchObject({
      group: "text",
      type: "size",
      what: "Size of small body text.",
      dark: null,
    });
  });

  it("leaves out what only says which mode it is", () => {
    expect(rowOf("--glow-dark")).toBeUndefined();
  });

  it("reads the list of variables in place of the CSS, as soon as there is one", () => {
    const root = library({
      "packages/ui/src/styles/tokens.css": ":root { --old: red; } .dark { --old: pink; }",
      [`${tokens}/core.json`]: JSON.stringify({
        title: "Core",
        tokens: {
          primary: {
            type: "color",
            description: "The main colour.",
            light: "blue",
            dark: "navy",
            wireframe: ["grey", "silver"],
          },
          "glow-dark": { type: "number", description: "Which mode.", value: "0", switch: true },
        },
      }),
      [`${tokens}/motion.json`]: JSON.stringify({
        title: "Motion",
        description: "Times and easings.",
        tokens: {
          "glowyx-time": { type: "time", description: "How long.", derives: "200ms" },
        },
      }),
    });
    expect(variableRows([], root)).toEqual([
      {
        name: "--primary",
        group: "colors",
        type: "color",
        what: "The main colour.",
        light: "blue",
        dark: "navy",
        wireframe: "grey",
        wireframeDark: "silver",
        usedBy: [],
      },
      {
        name: "--glowyx-time",
        group: "motion",
        type: "time",
        what: "How long.",
        light: "200ms",
        dark: null,
        wireframe: null,
        wireframeDark: null,
        usedBy: [],
      },
    ]);
    expect(groupWords(root).motion).toEqual({ title: "Motion", lead: "Times and easings." });
    expect(Object.keys(groupWords(root)).at(-1)).toBe("components");
  });

  it("takes a piece's own variables from its entry, in either form", () => {
    const own = { "--glowyx-dock-scale": { default: "1.5", what: "How large it grows." } };
    const list = [
      {
        name: "--glowyx-dock-scale",
        type: "number",
        default: "1.5",
        description: "How large it grows.",
      },
    ];
    for (const variables of [own, list]) {
      const dock = { ...drawn, id: "dock", variables } as Item;
      expect(variableRows([dock]).at(-1)).toMatchObject({
        name: "--glowyx-dock-scale",
        what: "How large it grows.",
        light: "1.5",
        usedBy: ["dock"],
      });
    }
  });

  it("stops at an entry that leaves out one of its piece's variables", () => {
    const root = library({
      "packages/ui/src/components/ui/dock.tsx": `<i className="w-[var(--glowyx-dock-gap,1rem)]" />`,
    });
    const dock = (variables: Record<string, { default: string; what: string }>) =>
      ({ ...drawn, id: "dock", variables }) as Item;
    expect(() => variableRows([dock({})], root)).toThrow(
      "dock: its variables don't say what --glowyx-dock-gap is",
    );
    const said = { "--glowyx-dock-gap": { default: "1rem", what: "The space between." } };
    expect(variableRows([dock(said)], root)).toHaveLength(1);
  });
});

describe("settableIn", () => {
  it("finds what a source reads with something behind the comma and sets nowhere", () => {
    const source = `
      "h-[var(--glowyx-dock-size,3rem)] gap-(--glowyx-dock-gap,1rem) [--glowyx-dock-row:2]"
      "m-[var(--glowyx-dock-row,1)] p-[var(--glowyx-dock-pad)] w-[var(--glowyx-card-width,1px)]"
      style={{ "--glowyx-dock-at": at, left: "var(--glowyx-dock-at, 0)" }}`;
    expect(settableIn(source, "dock")).toEqual(["--glowyx-dock-gap", "--glowyx-dock-size"]);
  });
});
