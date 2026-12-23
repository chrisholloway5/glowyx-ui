import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const src = join(import.meta.dirname, "..", "..", "packages", "ui", "src");
const files = readdirSync(src, { recursive: true, encoding: "utf8" })
  .map((name) => name.replaceAll("\\", "/"))
  .filter((name) => /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name));

/** The optional properties in a source whose type leaves out `undefined`. */
function withoutUndefined(source: string): string[] {
  const found: string[] = [];
  for (const match of source.matchAll(/^[ \t]+(?:readonly )?([\w"'-]+)\?:\s/gm)) {
    const from = match.index + match[0].length;
    let depth = 0;
    let to = from;
    for (; to < source.length; to += 1) {
      const c = source.charAt(to);
      if (source.startsWith("=>", to)) to += 1;
      else if ("([{<".includes(c)) depth += 1;
      else if (depth > 0 && ")]}>".includes(c)) depth -= 1;
      else if (depth === 0 && /[;,)]/.test(c)) break;
    }
    // A parameter ends in "," or ")", and takes undefined as it is.
    const type = source.slice(from, to);
    if (source.charAt(to) === ";" && !/\|\s*undefined\s*$/.test(type)) found.push(match[1] ?? "");
  }
  return found;
}

describe("optional props", () => {
  it("are told from parameters, whatever their type looks like", () => {
    const source = `
      interface Props {
        plain?: string;
        fine?: string | undefined;
        action?: { label: string; onClick: () => void };
        onClose?: (() => void) | undefined;
        union?:
          | "a"
          | "b";
      }
      function show(
        id?: string,
        format?: (value: number) => string,
      ) {}
    `;
    expect(withoutUndefined(source)).toEqual(["plain", "action", "union"]);
  });

  // With exactOptionalPropertyTypes on, `size?: Size` refuses `size={maybe}` when maybe can be
  // undefined. Base UI's own props take it, so ours do too.
  it("take undefined in projects with exactOptionalPropertyTypes", () => {
    const strict = files.flatMap((file) =>
      withoutUndefined(readFileSync(join(src, file), "utf8")).map((prop) => `${file}: ${prop}`),
    );
    expect(strict).toEqual([]);
  });
});
