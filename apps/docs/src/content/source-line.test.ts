import { expect, it } from "vitest";
import { sourceLine } from "./source-line.ts";

it("names every file of a piece in one line", () => {
  expect(sourceLine(["components/ui/button", "lib/button-variants", "lib/merge-class-name"])).toBe(
    '@source "../node_modules/glowyx-ui/dist/{components/ui/button,lib/button-variants,lib/merge-class-name}.js";',
  );
});

it("writes no braces round a single file", () => {
  expect(sourceLine(["components/ui/kbd"])).toBe(
    '@source "../node_modules/glowyx-ui/dist/components/ui/kbd.js";',
  );
});

it("gives nothing for a piece without a file, as a theme has none", () => {
  expect(sourceLine([])).toBe("");
});
