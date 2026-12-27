import { describe, expect, it } from "vitest";
import { type PackageFiles, packedProblems } from "./packed-files.ts";

const manifest = {
  bin: { x: "bin/x.js" },
  types: "./dist/index.d.ts",
  exports: {
    ".": { types: "./dist/index.d.ts", default: "./dist/index.js" },
    "./styles.css": "./dist/styles.css",
    "./package.json": "./package.json",
  },
};

/** A package with nothing wrong, then the change a test makes to it. */
function pack(change: Record<string, string | null> = {}): PackageFiles {
  const files = new Map([
    ["package.json", "{}"],
    ["README.md", "# x"],
    ["LICENSE", "PolyForm"],
    ["CHANGELOG.md", "# x"],
    ["bin/x.js", ""],
    ["bin/other.js", ""],
    ["dist/index.js", 'export * from "./lib/a.js";'],
    ["dist/index.d.ts", ""],
    ["dist/lib/a.js", ""],
    ["dist/lib/a.d.ts", ""],
    ["dist/styles.css", ""],
    // For design tools.
    ["dist/tokens.json", ""],
    ["dist/tokens.resolver.json", ""],
  ]);
  for (const [path, text] of Object.entries(change)) {
    if (text === null) files.delete(path);
    else files.set(path, text);
  }
  return files;
}

describe("packedProblems", () => {
  it("finds nothing wrong with the package we mean to ship", () => {
    expect(packedProblems(pack(), manifest)).toEqual([]);
  });

  it.each(["README.md", "LICENSE", "CHANGELOG.md", "package.json"])("misses %s", (path) => {
    expect(packedProblems(pack({ [path]: null }), manifest)).toEqual([`${path} is missing`]);
  });

  it("misses a file that package.json points to", () => {
    expect(packedProblems(pack({ "dist/styles.css": null }), manifest)).toEqual([
      "dist/styles.css is missing, and package.json points to it",
    ]);
  });

  it("misses the package's command, and wants none where there is none", () => {
    expect(packedProblems(pack({ "bin/x.js": null }), manifest)).toEqual([
      "bin/x.js is missing, and package.json points to it",
    ]);
    const { bin: _, ...without } = manifest;
    expect(packedProblems(pack({ "bin/other.js": null }), without)).toEqual([
      "bin/x.js should not be there",
    ]);
  });

  it("misses the types of a module", () => {
    expect(packedProblems(pack({ "dist/lib/a.d.ts": null }), manifest)).toEqual([
      "dist/lib/a.js has no dist/lib/a.d.ts beside it",
    ]);
  });

  it.each([
    "src/index.ts",
    "dist/components/button.test.js",
    "dist/index.js.map",
    "dist/tsconfig.tsbuildinfo",
    "dist/lib/tokens.json",
    "test/setup.ts",
    "bin/x.test.ts",
  ])("refuses %s", (path) => {
    expect(packedProblems(pack({ [path]: "" }), manifest)).toEqual([`${path} should not be there`]);
  });

  it("refuses a pointer to a source map, since none is shipped", () => {
    const text = "export {};\n//# sourceMappingURL=index.js.map";
    expect(packedProblems(pack({ "dist/index.js": text }), manifest)).toEqual([
      "dist/index.js points to a source map that isn't shipped",
    ]);
  });
});
