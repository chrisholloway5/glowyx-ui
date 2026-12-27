import { expect, it } from "vitest";
import { overLimit, symbolsIn } from "./icon-costs.ts";
import { drawnIcons } from "./size-budgets.ts";

const { files, bytes, symbols, symbolsByPath } = drawnIcons;
const most = { files, bytes, symbols, symbolsByPath };

it("takes what is within the limits, and names each cost that isn't", () => {
  expect(overLimit(most)).toEqual([]);
  expect(overLimit({ ...most, files: 14_240, symbolsByPath: symbols })).toEqual([
    "14,240 files in dist/icons, over the limit of 300",
    "110,000 symbols for TypeScript in glowyx-ui/icons/calendar, over the limit of 2,500",
  ]);
});

it("reads the symbols from what TypeScript prints, and says so when there are none", () => {
  expect(symbolsIn("Files:              97\nSymbols:        116256\nTypes: 69161\n")).toBe(116_256);
  expect(() => symbolsIn("error TS2307: Cannot find module 'glowyx-ui/icons'")).toThrow("TS2307");
});
