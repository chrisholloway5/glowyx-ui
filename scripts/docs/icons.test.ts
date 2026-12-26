import { inflateRawSync } from "node:zlib";
import { parseSync } from "vite";
import { describe, expect, it } from "vitest";
import { iconGroups } from "../../apps/docs/src/lists/groups.ts";
import {
  type Art,
  componentCode,
  componentName,
  type IconStyle,
  iconStyles,
  importLine,
  jsxCode,
  type Look,
  svgCode,
} from "../../apps/docs/src/site/icons/art.ts";
import { createIcon } from "../../packages/ui/src/lib/create-icon.tsx";
import { componentName as builtName } from "../icons/build.ts";
import { readDrawing } from "../icons/drawing.ts";
import { art, styles, svg } from "../icons/styles.ts";
import { iconFilesOf } from "./assets/icons.ts";
import { artOf, iconFacts } from "./icons.ts";
import { iconPages } from "./pages/icons.ts";

/** Ten that differ: lines alone, a dot, a hole, soft lines, a slash, a mirror, a turned part. */
const TEN = [
  "arrow-right",
  "bell-off",
  "calendar",
  "camera",
  "cup",
  "file-check",
  "robot",
  "settings",
  "users",
  "wifi",
];
const drawn = new Map(
  TEN.map((id) => {
    const one = readDrawing(id);
    const arts = Object.fromEntries(iconStyles.map((style) => [style, art(one, style)]));
    return [id, arts as Record<IconStyle, Art>];
  }),
);
const every = [...drawn].flatMap(([id, arts]) =>
  iconStyles.map((style) => ({ id, style, art: arts[style] })),
);
const looks: Look[] = [
  { size: 24, color: "", tone: 0 },
  { size: 40, color: "primary", tone: 0 },
  { size: 16, color: "#e0457b", tone: 60 },
];

describe("what the site knows of the icons", () => {
  it("has the styles and names of the package", () => {
    expect(iconStyles).toEqual(styles);
    for (const { id, style } of every) expect(componentName(id, style)).toBe(builtName(id, style));
  });

  it("reads the paths that a component draws", () => {
    for (const { id, art: given } of every) {
      expect(artOf(createIcon(id, { ...given, mirror: true })), id).toEqual(given);
    }
  });

  it("lists every drawing once, in the categories of the lists", () => {
    const facts = iconFacts();
    const counted = Object.values(iconGroups).reduce((sum, { count }) => sum + count, 0);
    expect(facts).toHaveLength(counted);
    const text = iconPages([]).get("generated/icons.ts") ?? "";
    expect(facts.filter(({ id }) => text.split(`    ["${id}",`).length !== 2)).toEqual([]);
  });
});

describe("what somebody copies", () => {
  it("is the package's own SVG file", () => {
    for (const { id, art: given } of every) {
      expect(svgCode(given, looks[0] as Look), id).toBe(svg(given));
    }
  });

  it("is an SVG file in the chosen size and colour, well-formed", () => {
    for (const { art: given } of every) {
      const text = svgCode(given, looks[2] as Look, "#e0457b");
      expect(text).toMatch(/^<svg xmlns="[^"]+" width="16" height="16" viewBox="0 0 24 24">/);
      // Nothing but paths that close themselves, each attribute in quotes.
      expect(text).toMatch(
        /^<svg(?: [\w-]+="[^"<>]*")+>(?:<path(?: [\w-]+="[^"<>]*")+\/>)+<\/svg>\n$/,
      );
      expect(text).toContain('="#e0457b"');
      expect(text).not.toContain("currentColor");
      if (given.tone) expect(text).toContain('opacity="0.6"');
    }
  });

  it("parses as TSX, as a component, its import and the drawing itself", () => {
    for (const { id, style, art: given } of every) {
      for (const look of looks) {
        const code = `${importLine(id, style)}
export const a = ${componentCode(id, style, look)};
export const b = ${jsxCode(given, look)}`;
        expect(parseSync("icon.tsx", code).errors, code).toEqual([]);
      }
    }
  });

  it("carries the look", () => {
    const [plain, themed, own] = looks as [Look, Look, Look];
    expect(componentCode("file-plus", "outline", plain)).toBe("<FilePlusIcon size={24} />");
    expect(componentCode("file-plus", "solid", themed)).toBe(
      '<FilePlusSolidIcon size={40} className="text-primary" />',
    );
    expect(componentCode("file-plus", "bold", own)).toBe(
      '<FilePlusBoldIcon size={16} style={{ color: "#e0457b" }} />',
    );
    expect(componentCode("file-plus", "duotone", own)).toBe(
      '<FilePlusDuotoneIcon size={16} style={{ color: "#e0457b", "--glowyx-icon-tone": 0.6 } as React.CSSProperties} />',
    );
    expect(importLine("file-plus", "solid")).toBe(
      'import { FilePlusSolidIcon } from "glowyx-ui/icons/file-plus";',
    );
  });
});

/** The files of a zip archive, read from the list at its end as every program does. */
function unzip(bytes: Buffer): Map<string, string> {
  const end = bytes.lastIndexOf("PK\x05\x06");
  const files = new Map<string, string>();
  let at = bytes.readUInt32LE(end + 16);
  for (let left = bytes.readUInt16LE(end + 10); left > 0; left -= 1) {
    expect(bytes.toString("latin1", at, at + 4)).toBe("PK\x01\x02");
    const packed = bytes.readUInt32LE(at + 20);
    const length = bytes.readUInt16LE(at + 28);
    const start = bytes.readUInt32LE(at + 42);
    const name = bytes.toString("utf8", at + 46, at + 46 + length);
    expect(bytes.toString("utf8", start + 30, start + 30 + length)).toBe(name);
    const data = bytes.subarray(start + 30 + length, start + 30 + length + packed);
    const text = inflateRawSync(data).toString("utf8");
    expect(text.length > 0).toBe(true);
    files.set(name, text);
    at += 46 + length;
  }
  expect(at).toBe(end);
  return files;
}

describe("the files to fetch and to download", () => {
  const facts = iconFacts().filter(({ id }) => TEN.includes(id));
  const files = iconFilesOf(facts, drawn, "MIT License");

  it("are the shapes of each category in each style, the names and the tags", () => {
    const read = (name: string) => JSON.parse(files.get(`icons/${name}.json`) as string);
    expect(read("solid/time")).toEqual({ calendar: drawn.get("calendar")?.solid });
    expect(read("names")).toContainEqual(["time", [["calendar", "Calendar"]]]);
    expect(read("names").flat(2)).toContainEqual(["arrow-right", "Arrow right", 1]);
    expect(read("tags").calendar).toContain("schedule");
    // Each shape stands once.
    const shapes = [...files.keys()].filter((name) => /^icons\/.+\/.+\.json$/.test(name));
    expect(shapes).toHaveLength(read("names").length * iconStyles.length);
  });

  it("are an archive of each style, with the licence", () => {
    const archives = [...files.keys()].filter((name) => name.endsWith(".zip"));
    expect(archives).toHaveLength(iconStyles.length);
    const solid = unzip(files.get("icons/glowyx-icons-solid.zip") as Buffer);
    expect(solid.size).toBe(TEN.length + 2);
    expect(solid.get("glowyx-icons/solid/cup.svg")).toBe(svg(drawn.get("cup")?.solid as Art));
    expect(solid.get("glowyx-icons/LICENSE.txt")).toBe("MIT License");
  });
});
