import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const src = join(import.meta.dirname, "..", "..", "packages", "ui", "src");
const buildCss = readFileSync(join(src, "styles", "build.css"), "utf8");

/** The classes build.css keeps out of styles.css. */
const leftOut = Array.from(
  buildCss.matchAll(/@source not inline\("([^"]+)"\)/g),
  ([, names = ""]) => names.split(/\s+/),
).flat();

/** These are also a prop, a tag, a slot or a variant. Alone in a string, that is what they are. */
const names = /^(container|hidden|outline|table(-caption|-cell|-row)?)$/;

/** The words in the source's strings, but for a name that stands alone. */
function words(source: string): string[] {
  const code = source.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "");
  return Array.from(code.matchAll(/"([^"\n]*)"/g), ([, text = ""]) => text)
    .filter((text) => !names.test(text))
    .flatMap((text) => text.split(/\s+/));
}

describe("build.css", () => {
  // A class it leaves out does nothing on the prebuilt route, and nothing else would tell.
  it("leaves out no class that a component uses", () => {
    expect(leftOut).toContain("hidden");
    const files = ["components", "lib"].flatMap((dir) =>
      readdirSync(join(src, dir), { recursive: true, encoding: "utf8" })
        .filter((name) => /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name))
        .map((name) => join(dir, name)),
    );
    const used = files.flatMap((file) =>
      words(readFileSync(join(src, file), "utf8"))
        .filter((word) => leftOut.includes(word))
        .map((word) => `${file}: ${word}`),
    );
    expect(used).toEqual([]);
  });
});
