import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { repo } from "../../items/load.ts";
import { colourFiles } from "./colour-files.ts";

describe("the files of the colour presets and modes", () => {
  it("are as the tables have them: node scripts/theme/presets/colour-files.ts", () => {
    for (const [path, css] of colourFiles()) {
      expect(existsSync(join(repo, path)), path).toBe(true);
      expect(readFileSync(join(repo, path), "utf8") === css, path).toBe(true);
    }
  });
});
