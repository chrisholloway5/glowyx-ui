import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

const src = join(import.meta.dirname, "..");

it("has Archivo's Latin letters, weights and widths, with their licence beside them", () => {
  const font = readFileSync(join(import.meta.dirname, "archivo.woff2"));
  expect(font.toString("latin1", 0, 4)).toBe("wOF2");
  // Another size is another set of letters, or a font that can't be set wide.
  expect(font.length).toBe(90_096);
  const licence = readFileSync(join(import.meta.dirname, "OFL.txt"), "utf8");
  expect(licence).toContain("The Archivo Project Authors");
  expect(licence).toContain("SIL OPEN FONT LICENSE Version 1.1");
});

it("is the font of the site, which asks no other host for one", () => {
  const files = ["app", "site"].flatMap((folder) =>
    readdirSync(join(src, folder), { recursive: true, encoding: "utf8" })
      .map((path) => join(folder, path).replaceAll("\\", "/"))
      // Written files show the font of an entry, until the site has its own copy of each.
      .filter((path) => /\.tsx?$/.test(path) && !path.includes("(pieces)")),
  );
  const asking = files.filter((path) =>
    /^import .* from "next\/font\/google"/m.test(readFileSync(join(src, path), "utf8")),
  );
  expect(asking).toEqual([]);
});
