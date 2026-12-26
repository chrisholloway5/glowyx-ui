/** What the scripts read: packages of fonts, pages, and the sources that people copy. */
import * as fc from "fast-check";
import { expect } from "vitest";
import { holds, textOf } from "../packages/ui/test/fuzz/fuzz.ts";
import { filesInTar } from "./docs/fonts/package.ts";
import { betweenTags, decoded, withoutScripts } from "./docs/html.ts";
import { rewriteImports } from "./registry/lib.ts";

/** A file as tar writes it: 512 bytes that name it, and its content in pieces of 512. */
function packed(name: string, content: Uint8Array, type = "0"): Buffer {
  const head = Buffer.alloc(512);
  const cut = name.length > 100 ? name.lastIndexOf("/", 150) : -1;
  head.write(name.slice(cut + 1), 0);
  if (cut > 0) head.write(name.slice(0, cut), 345);
  head.write(`${content.length.toString(8).padStart(11, "0")} `, 124);
  head.write(type, 156);
  const body = Buffer.alloc(Math.ceil(content.length / 512) * 512);
  body.set(content);
  return Buffer.concat([head, body]);
}
const path = fc
  .array(fc.stringMatching(/^[a-z\d][\w.@-]{0,30}$/), { minLength: 1, maxLength: 4 })
  .map((parts) => parts.join("/"));
holds(
  "filesInTar finds every file with its content",
  [fc.dictionary(path, fc.uint8Array({ maxLength: 1500 }), { maxKeys: 5 }), fc.boolean()],
  (files, withFolder) => {
    const all = Object.entries(files).map(([name, content]) => packed(`package/${name}`, content));
    if (withFolder) all.unshift(packed("package/", new Uint8Array(), "5"));
    const found = filesInTar(Buffer.concat([...all, Buffer.alloc(1024)]));
    expect([...found.keys()].sort()).toEqual(Object.keys(files).sort());
    for (const [name, content] of found)
      expect(content.equals(files[name] ?? Buffer.of(0))).toBe(true);
  },
);
holds(
  "filesInTar comes to an end with any bytes",
  [
    fc.array(
      fc.record({
        name: path,
        size: fc.oneof(
          fc.stringMatching(/^[-+ 0-9a-z.]{0,12}$/),
          fc.integer({ min: -2000, max: 2000 }).map(String),
        ),
        type: fc.constantFrom("0", "", "5", "L"),
      }),
      { maxLength: 6 },
    ),
    fc.uint8Array({ maxLength: 600 }),
  ],
  (heads, rest) => {
    const blocks = heads.map(({ name, size, type }) => {
      const head = packed(name, new Uint8Array(), type);
      head.write(size.padEnd(12, "\0"), 124);
      return head;
    });
    const tar = Buffer.concat([...blocks, rest]);
    for (const content of filesInTar(tar).values())
      expect(content.length).toBeLessThanOrEqual(tar.length);
  },
);

const page = [..."<>/&;\"'= a", "<p>", "</p>", "&amp;", "<!--", "-->"];
/** A piece of a page, and what is left of it without its scripts. */
const piece = fc.oneof(
  textOf(page).map((text) => [text, text] as const),
  fc
    .tuple(
      fc.constantFrom("<script>", '<script src="/a.js" async>', "<SCRIPT\n>"),
      textOf([...page, "<script>", "</"]),
      fc.constantFrom("</script>", "</script >", "</SCRIPT\n>", "</script/a>"),
    )
    .map(([begin, code, end]) => [begin + code + end, begin] as const),
);
holds(
  "withoutScripts takes out what is in a script, and nothing else",
  [fc.array(piece, { maxLength: 6 })],
  (pieces) => {
    const [html, left] = [0, 1].map((side) => pieces.map((all) => all[side]).join(""));
    expect(withoutScripts(html ?? "")).toBe(left);
    expect(betweenTags(html ?? "")).not.toMatch(/<[^>]*>/);
  },
);
holds(
  "decoded gives back what a page writes for a text",
  [fc.string({ unit: "binary" })],
  (text) => {
    const written = text
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#x27;");
    expect(decoded(written)).toBe(text);
  },
);

const same = (code: string): [code: string, copied: string] => [code, code];
/** Lines of code, each with what becomes of it when it is copied. */
const line = fc.constantFrom(
  ['import { a } from "./button.js";', 'import { a } from "@/registry/glowyx/ui/button";'],
  ["import * as b from './card.js';", "import * as b from '@/registry/glowyx/ui/card';"],
  ['import "../../lib/cn.js";', 'import "@/registry/glowyx/lib/cn";'],
  [
    'import {\n  a,\n  type B,\n} from "../../hooks/use-a.js";',
    'import {\n  a,\n  type B,\n} from "@/registry/glowyx/hooks/use-a";',
  ],
  ['export { a } from "./button.js";', 'export { a } from "@/registry/glowyx/ui/button";'],
  ['const c = import("./card.js");', 'const c = import("@/registry/glowyx/ui/card");'],
  same('import { useState } from "react";'),
  same('// import { a } from "./button.js";'),
  same('/* Don\'t\n import { a } from "./button.js";\n*/'),
  same("const text = 'import { a } from \"./button.js\"';"),
  same('const text = `\nimport { a } from "./button.js";\n`;'),
  same(`const text = \`\${{ a: "'" }.a} // \${'\`'}\`;`),
  same("const sign = /[\"'`]/g;"),
  same("const sign = /\\/\\*[^/]/.test(a) ? 1 / 2 : a / b / c;"),
  same('const from = "from";'),
  same('const path = "./button.js";'),
  same('const text = "http://a.b/*";'),
  same("return <p title=\"it's\">Isn't it 1 / 2?</p>;"),
  same(`return <a href={\`/\${a}\`}>{"'"}</a>; // a "quote`),
  same("const quote = \"\\\"\", other = '\\'';"),
) as fc.Arbitrary<[code: string, copied: string]>;
holds(
  "rewriteImports changes the imports of a source and nothing else",
  [fc.array(line, { maxLength: 8 })],
  (lines) => {
    const [code, copied] = [0, 1].map((side) => lines.map((line) => line[side]).join("\n"));
    expect(rewriteImports(code ?? "", "components/ui/dialog.tsx")).toBe(copied);
  },
);
