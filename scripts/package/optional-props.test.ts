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

/** The regular expressions in a source with a flag that is younger than ES2017. */
function youngFlags(source: string): string[] {
  const literals =
    /(?:^|[(,=:[!&|?{;]|return)\s*(\/(?![*/])(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n[])+\/([dgimsuvy]*)(?!\w))/gm;
  return Array.from(source.matchAll(literals))
    .filter(([, , flags = ""]) => /[dsv]/.test(flags))
    .map(([, literal = ""]) => literal);
}

describe("regular expressions", () => {
  it("are told from paths, comments and divisions, whatever stands in them", () => {
    const source = [
      "const [, all] = /<b>(.*)<\\/b>/s.exec(html) ?? [];",
      "text.replace(/[/\\]]+/gd, half / s);",
      "return /a.b/u.test(text) || /^\\p{L}/v.test(text);",
      '// A path such as "src/lib/s", or 3 m/s, or https://example.com/s.',
      'const path = "/a/s";',
    ].join("\n");
    expect(youngFlags(source)).toEqual(["/<b>(.*)<\\/b>/s", "/[/\\]]+/gd", "/^\\p{L}/v"]);
  });

  // It compiles for ES2017, and its type check refuses them: `[\s\S]` is what `.` is with the flag "s".
  it("have no flag that a new Next.js app refuses in a copied file", () => {
    const young = files.flatMap((file) =>
      youngFlags(readFileSync(join(src, file), "utf8")).map((literal) => `${file}: ${literal}`),
    );
    expect(young).toEqual([]);
  });
});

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
