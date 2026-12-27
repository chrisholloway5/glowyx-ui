import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { Item } from "../../apps/docs/src/content/item.ts";
import { tokenNames } from "../../packages/ui/src/lib/token-source.ts";
import { isDeclared, loadGroups } from "../theme/tokens.ts";
import { loadItems } from "./load.ts";
import { groupWords, variableGroups, variableRows } from "./variables.ts";

const items = await loadItems();
const rows = variableRows(items);
const rowOf = (name: string) => rows.find((row) => row.name === name);
/** The names that tokens.css gives a value, and those that Tailwind or an app does. */
const declared = new Set(
  loadGroups().flatMap(({ tokens }) => tokens.filter(isDeclared).map(({ name }) => name)),
);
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
  it("gives each variable once, in one of the groups, with more than a word about it", () => {
    const names = rows.map(({ name }) => name);
    expect(new Set(names).size).toBe(names.length);
    for (const { name, group, what } of rows) {
      expect(Object.keys(variableGroups), name).toContain(group);
      expect(what, name).toMatch(/^[A-Z]\S* .+\.$/);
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
      what: "The size of small body text.",
      dark: null,
    });
  });

  it("are as many as the package names", () => {
    expect(rows.map(({ name }) => name).sort()).toEqual([...tokenNames].sort());
  });

  it("gives what stands in for a variable that nobody declares, whole", () => {
    // Without its own default behind the comma an inner one would be no colour, and neither would this.
    const inner = rows.flatMap(({ name, light }) =>
      [...light.matchAll(/var\(--([\w-]+)\)/g)]
        .filter(([, read]) => !declared.has(read ?? ""))
        .map(([read]) => `${name}: ${read}`),
    );
    expect(inner).toEqual([]);
  });

  it("leaves out what only says which mode it is", () => {
    expect(rowOf("--glow-dark")).toBeUndefined();
  });

  it("reads every file, puts what a theme paints into its groups and gives any other a group", () => {
    const root = library({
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
          radius: { type: "radius", description: "The corners.", value: "1rem", wireframe: "0rem" },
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
        name: "--radius",
        group: "shape",
        type: "radius",
        what: "The corners.",
        light: "1rem",
        dark: null,
        wireframe: "0rem",
        wireframeDark: null,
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
    // A group that nothing is in has no page.
    const ids = Object.keys(groupWords(root));
    expect(ids.filter((id) => !id.startsWith("components-"))).toEqual([
      "colors",
      "shape",
      "motion",
    ]);
  });

  it("takes a piece's own variables from its entry", () => {
    const variables = [
      {
        name: "--glowyx-dock-scale",
        type: "number",
        default: "1.5",
        description: "How large it grows.",
      },
    ];
    const dock = { ...drawn, id: "dock", variables } as Item;
    expect(variableRows([dock]).at(-1)).toMatchObject({
      name: "--glowyx-dock-scale",
      group: `components-${drawn.category}`,
      type: "number",
      what: "How large it grows.",
      light: "1.5",
      usedBy: ["dock"],
    });
  });
});
