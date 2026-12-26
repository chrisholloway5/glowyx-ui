import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { deserialize, serialize } from "node:v8";
import sharp from "sharp";
import { afterAll, beforeAll, expect, it } from "vitest";
import { build, componentName, indexSource, moduleSource, moduleTypes } from "./build.ts";
import { iconsFolder, readDrawing } from "./drawing.ts";
import type { Made } from "./make.ts";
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

it("writes path data that styles share once, and a module for several drawings", () => {
  const arts: Made["arts"] = new Map([
    ["outline", { stroke: { d: "M1 1h2", width: 1.5 } }],
    ["thin", { stroke: { d: "M1 1h2", width: 1 } }],
    ["solid", { fill: "M5 5h2v2Z" }],
  ]);
  const y: Made["arts"] = new Map([
    ["outline", { fill: "M2 2Z" }],
    ["solid", { fill: "M2 2Z" }],
  ]);
  const source = moduleSource([
    { id: "x", arts, mirror: true },
    { id: "y", arts: y },
  ]);
  expect(source).toBe(`import { createIcon } from "../lib/create-icon.js";
const d0 = "M1 1h2";
export const XIcon = /* @__PURE__ */ createIcon("XIcon", { stroke: { d: d0, width: 1.5 }, mirror: true });
export const XThinIcon = /* @__PURE__ */ createIcon("XThinIcon", { stroke: { d: d0, width: 1 }, mirror: true });
export const XSolidIcon = /* @__PURE__ */ createIcon("XSolidIcon", { fill: "M5 5h2v2Z", mirror: true });
const d1 = "M2 2Z";
export const YIcon = /* @__PURE__ */ createIcon("YIcon", { fill: d1 });
export const YSolidIcon = /* @__PURE__ */ createIcon("YSolidIcon", { fill: d1 });
`);
  expect(moduleSource([])).toBe("export {};\n");
  expect(moduleTypes([])).toBe("export {};\n");
});

it("writes modules, types, an index and plain files for the drawings it is given", async () => {
  const out = join(folder, "icons");
  const svg = join(folder, "svg");
  expect(await build({ ids: ["bell", "arrow-right"], out, svg })).toEqual([]);
  const read = (...path: string[]) => readFileSync(join(folder, ...path), "utf8");
  expect(read("icons", "icons-be.js")).toContain("export const BellDuotoneIcon");
  expect(read("icons", "icons-ar.js")).toContain("mirror: true");
  expect(read("icons", "icons-be.d.ts")).toContain(
    "/** Bell, solid. */\nexport declare const BellSolidIcon: Icon;",
  );
  expect(read("icons", "index.js")).toBe(indexSource(["bell", "arrow-right"]));
  expect(read("icons", "index.js")).toContain(' BellDuotoneIcon } from "./icons-be.js";');
  expect(
    read("icons", "index.d.ts"),
  ).toBe(`export type { Icon, IconProps } from "../lib/create-icon.js";
export * from "./icons-ar.js";
export * from "./icons-be.js";
`);
  for (const style of styles) expect(read("svg", style, "bell.svg")).toMatch(/^<svg /);
  const { icons } = JSON.parse(read("svg", "icons.json"));
  expect(icons[1]).toMatchObject({ id: "arrow-right", category: "arrows", mirror: true });
});

it("writes nothing when a drawing is wrong", async () => {
  const out = join(folder, "none");
  expect(await build({ ids: ["bell", "no-such-icon"], out })).toEqual([
    "no-such-icon: there is no file no-such-icon.json",
  ]);
  expect(existsSync(out)).toBe(false);
});

it("keeps what it made until the drawing or a part of it changes", async () => {
  const from = join(folder, "drawings");
  const out = join(folder, "built");
  const kept = join(folder, "kept");
  mkdirSync(from);
  cpSync(join(iconsFolder, "parts"), join(from, "parts"), { recursive: true });
  cpSync(join(iconsFolder, "bell.json"), join(from, "bell.json"));
  const options = { ids: ["bell"], from, out, kept };
  const built = async () => {
    expect(await build(options)).toEqual([]);
    return readFileSync(join(out, "icons-be.js"), "utf8");
  };
  const first = await built();

  // Marked, to see whether it is taken from there.
  const file = join(kept, readdirSync(kept)[0] as string);
  const mark = () => {
    const made = deserialize(readFileSync(file)) as Map<string, { value: Made }>;
    const { value } = made.get("bell") as { value: Made };
    value.arts = new Map([["outline", { fill: "M0 0Z" }]]);
    writeFileSync(file, serialize(made));
  };
  mark();
  expect(await built()).toContain('fill: "M0 0Z"');

  const drawing = JSON.parse(readFileSync(join(from, "bell.json"), "utf8"));
  writeFileSync(join(from, "bell.json"), JSON.stringify({ ...drawing, title: "Loud bell" }));
  expect(await built()).toBe(first);
  expect(readFileSync(join(out, "icons-be.d.ts"), "utf8")).toContain("/** Loud bell, solid. */");

  mark();
  const part = join(from, "parts", "bell.json");
  writeFileSync(part, `${readFileSync(part, "utf8")}\n`);
  expect(await built()).toBe(first);

  writeFileSync(file, "nothing that can be read");
  expect(await built()).toBe(first);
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
