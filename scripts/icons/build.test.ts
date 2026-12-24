import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { afterAll, beforeAll, expect, it } from "vitest";
import { build, componentName, indexSource, moduleSource } from "./build.ts";
import { readDrawing } from "./drawing.ts";
import { large, save, sheet } from "./sheet.ts";
import { styles } from "./styles.ts";

let folder = "";
beforeAll(() => {
  folder = mkdtempSync(join(tmpdir(), "glowyx-icons-"));
});
afterAll(() => rmSync(folder, { recursive: true }));

it("names components after the drawing and the style", () => {
  expect(componentName("file-plus", "outline")).toBe("FilePlusIcon");
  expect(componentName("file-plus", "solid")).toBe("FilePlusSolidIcon");
  expect(componentName("volume-1", "bold")).toBe("Volume1BoldIcon");
});

it("writes path data that styles share once", () => {
  const source = moduleSource(
    "x",
    new Map([
      ["outline", { stroke: { d: "M1 1h2", width: 1.5 } }],
      ["thin", { stroke: { d: "M1 1h2", width: 1 } }],
      ["solid", { fill: "M5 5h2v2Z" }],
    ]),
    true,
  );
  expect(source).toBe(`import { createIcon } from "../lib/create-icon.js";
const d0 = "M1 1h2";
export const XIcon = /* @__PURE__ */ createIcon("XIcon", { stroke: { d: d0, width: 1.5 }, mirror: true });
export const XThinIcon = /* @__PURE__ */ createIcon("XThinIcon", { stroke: { d: d0, width: 1 }, mirror: true });
export const XSolidIcon = /* @__PURE__ */ createIcon("XSolidIcon", { fill: "M5 5h2v2Z", mirror: true });
`);
});

it("writes modules, types, an index and plain files for the drawings it is given", () => {
  const out = join(folder, "icons");
  const svg = join(folder, "svg");
  expect(build({ ids: ["bell", "arrow-right"], out, svg })).toEqual([]);
  const read = (...path: string[]) => readFileSync(join(folder, ...path), "utf8");
  expect(read("icons", "bell.js")).toContain("export const BellDuotoneIcon");
  expect(read("icons", "arrow-right.js")).toContain("mirror: true");
  expect(read("icons", "bell.d.ts")).toContain(
    "/** Bell, solid. */\nexport declare const BellSolidIcon: Icon;",
  );
  expect(read("icons", "index.js")).toBe(indexSource(["bell", "arrow-right"]));
  expect(read("icons", "index.d.ts")).toContain("export type { Icon, IconProps }");
  for (const style of styles) expect(read("svg", style, "bell.svg")).toMatch(/^<svg /);
  const { icons } = JSON.parse(read("svg", "icons.json"));
  expect(icons[1]).toMatchObject({ id: "arrow-right", category: "arrows", mirror: true });
});

it("writes nothing when a drawing is wrong", () => {
  const out = join(folder, "none");
  expect(build({ ids: ["bell", "no-such-icon"], out })).toEqual([
    "no-such-icon: there is no file no-such-icon.json",
  ]);
  expect(existsSync(out)).toBe(false);
});

it("draws sheets with a row for each drawing, light and dark", async () => {
  const drawings = ["bell", "file-plus"].map((id) => readDrawing(id));
  const file = join(folder, "sheet.png");
  await save(sheet(drawings), file);
  const { width = 0, height } = await sharp(file).metadata();
  expect(height).toBe(24 + 2 * 64);
  const corner = async (left: number) =>
    (await sharp(file).extract({ left, top: 2, width: 1, height: 1 }).raw().toBuffer())[0] ?? 0;
  expect(await corner(1)).toBeGreaterThan(240);
  expect(await corner(width - 2)).toBeLessThan(20);
  expect(large(drawings)).toContain("bell");
});
