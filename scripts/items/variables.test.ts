import { describe, expect, it } from "vitest";
import type { Item } from "../../apps/docs/src/content/item.ts";
import { loadItems } from "./load.ts";
import { variableGroups, variableRows } from "./variables.ts";

const items = await loadItems();
const rows = variableRows(items);
const rowOf = (name: string) => rows.find((row) => row.name === name);

describe("variableRows", () => {
  it("gives each variable once, in one of the groups", () => {
    const names = rows.map(({ name }) => name);
    expect(new Set(names).size).toBe(names.length);
    for (const { name, group } of rows) expect(Object.keys(variableGroups), name).toContain(group);
  });

  it("tells the values of dark and wireframe mode where they differ", () => {
    expect(rowOf("--primary")).toMatchObject({ group: "colors", what: "Primary" });
    expect(rowOf("--primary")?.dark).toMatch(/^oklch\(/);
    expect(rowOf("--radius")).toMatchObject({ group: "shape", dark: null, wireframe: "0rem" });
    expect(rowOf("--chart-1")?.group).toBe("charts");
    expect(rowOf("--glowyx-text-body-size")).toMatchObject({ group: "text", dark: null });
  });

  it("takes a piece's own variables from its entry", () => {
    const dock = items.find((item) => "variants" in item) as Extract<Item, { kind: "component" }>;
    const own = { "--glowyx-dock-scale": { default: "1.5", what: "How large it grows." } };
    const [row] = variableRows([{ ...dock, id: "dock", variables: own }]).slice(-1);
    expect(row).toMatchObject({ name: "--glowyx-dock-scale", light: "1.5", usedBy: ["dock"] });
  });
});
