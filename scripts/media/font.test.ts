import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { fontFace } from "./font.ts";

const folder = join(import.meta.dirname, "..", "..", "apps", "docs", "src", "fonts");

it("keeps the site's font with its width axis, and its licence beside it", () => {
  const file = join(folder, "archivo.woff2");
  expect(readFileSync(file).subarray(0, 4).toString()).toBe("wOF2");
  // Another size is another subset, or a file without the axis that the headings are set by.
  expect(statSync(file).size).toBe(90_096);
  expect(existsSync(join(folder, "OFL.txt"))).toBe(true);
  expect(readFileSync(join(folder, "OFL.txt"), "utf8")).toMatch(/Archivo[\s\S]+OPEN FONT LICENSE/i);
  expect(fontFace()).toMatch(/^@font-face\{font-family:Archivo;.+format\("woff2"\)\}$/);
});
