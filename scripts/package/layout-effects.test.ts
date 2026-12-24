import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const src = join(import.meta.dirname, "..", "..", "packages", "ui", "src");

/** Lines that call `useLayoutEffect`, or give it another name without asking for a document first. */
function bareLayoutEffects(source: string): string[] {
  return source
    .replace(/import\s[^;]*;/g, "")
    .replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, "")
    .replace(/typeof document === "undefined"\s*\?\s*useEffect\s*:\s*useLayoutEffect/g, "")
    .split("\n")
    .filter((line) => /\buseLayoutEffect\b/.test(line))
    .map((line) => line.trim());
}

describe("useLayoutEffect", () => {
  it("is found where a server would run it", () => {
    const right =
      'import { useEffect, useLayoutEffect } from "react";\n' +
      "/** `useLayoutEffect`, but on a server. */\n" +
      'const useBrowserLayoutEffect =\n  typeof document === "undefined" ? useEffect : useLayoutEffect;\n';
    expect(bareLayoutEffects(right)).toEqual([]);
    expect(bareLayoutEffects(`${right}useLayoutEffect(() => {});\n`)).toEqual([
      "useLayoutEffect(() => {});",
    ]);
    expect(bareLayoutEffects("React.useLayoutEffect(measure, []);")).toHaveLength(1);
  });

  // React 18 warns about it on a server, in the console of everyone who renders there.
  it("is never what a server gets", () => {
    const files = readdirSync(src, { recursive: true, encoding: "utf8" }).filter(
      (name) => /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name),
    );
    const found = files.flatMap((name) =>
      bareLayoutEffects(readFileSync(join(src, name), "utf8")).map((line) => `${name}: ${line}`),
    );
    expect(files.length).toBeGreaterThan(50);
    expect(found).toEqual([]);
  });
});
