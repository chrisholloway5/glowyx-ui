import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseSync } from "vite";
import { describe, expect, it } from "vitest";

const src = join(import.meta.dirname, "..", "..", "packages", "ui", "src");

interface Node {
  type?: string;
  name?: { name?: string };
  attributes?: Node[];
}

/** The `<img>` and `<iframe>` of a source that name their address before their `loading`, by line. */
function lateLoading(source: string): number[] {
  const found: number[] = [];
  const look = (node: unknown): void => {
    if (typeof node !== "object" || node === null) return;
    const { type, name, attributes = [] } = node as Node;
    if (type === "JSXOpeningElement" && (name?.name === "img" || name?.name === "iframe")) {
      const names = attributes.map((attribute) => attribute.name?.name);
      const address = names.findIndex((each) => each === "src" || each === "srcSet");
      if (address >= 0 && names.indexOf("loading") > address) {
        found.push(source.slice(0, (node as { start: number }).start).split("\n").length);
      }
    }
    for (const each of Object.values(node)) look(each);
  };
  look(parseSync("source.tsx", source).program);
  return found;
}

describe("loading", () => {
  it("is found behind an address, and not before one", () => {
    expect(lateLoading('<img src="/a.jpg" alt="" loading="lazy" />')).toEqual([1]);
    expect(lateLoading('a;\n<iframe title="" src="/a" loading="lazy" />')).toEqual([2]);
    expect(lateLoading('<img alt="" loading="lazy" src="/a.jpg" />')).toEqual([]);
  });

  // React 18 writes the attributes in their order, and a browser asks for the picture as soon as it has its
  // address. It would load all that is far down a page or in a closed menu. React 19 writes src last.
  it("stands before the address in every picture and frame of ours", () => {
    const files = readdirSync(src, { recursive: true, encoding: "utf8" }).filter(
      (name) => name.endsWith(".tsx") && !name.endsWith(".test.tsx"),
    );
    const found = files.flatMap((name) =>
      lateLoading(readFileSync(join(src, name), "utf8")).map((line) => `${name}:${line}`),
    );
    expect(files.length).toBeGreaterThan(50);
    expect(found).toEqual([]);
  });
});
