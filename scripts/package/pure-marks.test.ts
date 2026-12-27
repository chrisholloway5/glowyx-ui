import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const src = join(import.meta.dirname, "..", "..", "packages", "ui", "src");

/** Where the bracket that opens at `from` closes, as the place behind it. */
function behindBracket(source: string, from: number): number {
  let depth = 0;
  for (let at = from; at < source.length; at += 1) {
    if ("([{".includes(source.charAt(at))) depth += 1;
    if (")]}".includes(source.charAt(at))) depth -= 1;
    if (depth === 0) return at + 1;
  }
  return source.length;
}

/** What a source marks as pure that is no call, each as the line it begins on. */
function marksOfNoCall(source: string): number[] {
  return Array.from(source.matchAll(/\/\* @__PURE__ \*\/\s*/g)).flatMap(({ 0: mark, index }) => {
    const from = index + mark.length;
    const behind = /[([{]/.test(source.charAt(from)) ? behindBracket(source, from) : from;
    if (/^\s*(new )?[\w$\s.]*[(<]/.test(source.slice(behind))) return [];
    return source.slice(0, index).split("\n").length;
  });
}

describe("marks of a pure call", () => {
  it("are told from marks of something else", () => {
    const source = `
      const a = /* @__PURE__ */ icon("a", /* @__PURE__ */ [/* @__PURE__ */ line(1)], true);
      const b = /* @__PURE__ */ ["b", "c"].map(icon);
      const c = /* @__PURE__ */ (() => [1])();
      const d = /* @__PURE__ */ new Map<string, number>();
      const e = /* @__PURE__ */ { e: 1 };
      const f = /* @__PURE__ */
        createContext<string | null>(null);
    `;
    expect(marksOfNoCall(source)).toEqual([2, 6]);
  });

  // Vite 8 can't read a mark on an array, and warns of it at each build of an app that copied the file.
  it("stand in front of calls alone", () => {
    const files = readdirSync(src, { recursive: true, encoding: "utf8" })
      .map((name) => name.replaceAll("\\", "/"))
      .filter((name) => /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name));
    const wrong = files.flatMap((file) =>
      marksOfNoCall(readFileSync(join(src, file), "utf8")).map((line) => `${file}:${line}`),
    );
    expect(wrong).toEqual([]);
  });
});
