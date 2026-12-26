/** Code, JSON, patches and templates for prompts. */
import * as fc from "fast-check";
import { expect } from "vitest";
import { jsonRules } from "../../src/components/ui/code-field.js";
import { type DiffLine, diffLines, diffWords, parsePatch } from "../../src/lib/diff-lines.js";
import { type CodeLanguage, highlightCode } from "../../src/lib/highlight-code.js";
import { fillPromptTemplate, parsePromptTemplate } from "../../src/lib/prompt-template-parts.js";
import { holds, reads, textOf } from "./fuzz.js";

const signs = [
  ..."\"'`/*\\{}()[]<>=;:.#$&@!-+|,_ \n\t0a",
  ...[
    "//",
    "/*",
    "*/",
    "<!--",
    "-->",
    "</",
    "/>",
    "${",
    '"""',
    "'''",
    "```",
    "--",
    "<<EOF",
    "\r\n",
  ],
  ...["function", "const ", "class", "x1", "0x1f", "1e3", "@@ -1 +1 @@", "- ", "# ", "&amp;", "\r"],
];
for (const language of [
  "tsx",
  "json",
  "css",
  "html",
  "bash",
  "python",
  "sql",
  "yaml",
  "markdown",
  "diff",
])
  reads(`highlightCode for ${language}`, signs, (text) => {
    const lines = highlightCode(text, language as CodeLanguage);
    const joined = lines.map((line) => line.map((piece) => piece.text).join("")).join("\n");
    // Never a character more or less, or what is copied isn't the code.
    if (joined !== text.replace(/\r\n?/g, "\n")) expect(joined).toBe(text.replace(/\r\n?/g, "\n"));
  });

const jsonSigns = [
  ...'{}[]:,"\\ \n\t0-1.eEu/',
  ...[
    "null",
    "true",
    "false",
    "\\u00e9",
    "//",
    '""',
    '"a"',
    '"a":',
    "\u2028",
    "\u00a0",
    "\u0000",
    "\u007f",
  ],
];
const parses = (text: string) => {
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
};
reads("jsonRules", jsonSigns, (text) => {
  if (!text.trim()) return;
  const [problem] = jsonRules.validate(text);
  expect(problem === undefined).toBe(parses(text));
  if (!problem) return;
  // The place exists: a field scrolls to it.
  const lines = text.split("\n");
  expect(problem.line).toBeLessThanOrEqual(lines.length);
  expect(problem.column).toBeLessThanOrEqual((lines[problem.line - 1] ?? "").length + 1);
});
holds(
  "jsonRules writes JSON as the browser does",
  [fc.jsonValue({ stringUnit: "binary" }), fc.nat(4)],
  (value, spaces) => {
    const text = JSON.stringify(value);
    expect(jsonRules.validate(text)).toEqual([]);
    expect(jsonRules.format(text, spaces)).toBe(
      spaces ? JSON.stringify(value, null, spaces) : jsonRules.format(text, 0),
    );
    expect(JSON.parse(jsonRules.format(text, spaces))).toEqual(JSON.parse(text));
  },
);

const linesOf = (text: string): string[] => text.match(/[^\n]*\n|[^\n]+$/g) ?? [];
const smallText = fc
  .array(fc.constantFrom("a", "b", "c", "", "  a", "a b c", "a x c"), { maxLength: 9 })
  .map((lines) => lines.join("\n"));

/** How many lines two texts have in common, in order: the slow way, for a check. */
function common(a: readonly string[], b: readonly string[]): number {
  let row = new Array<number>(b.length + 1).fill(0);
  for (const line of a) {
    const next = [0];
    for (const [j, other] of b.entries())
      next.push(line === other ? (row[j] ?? 0) + 1 : Math.max(row[j + 1] ?? 0, next[j] ?? 0));
    row = next;
  }
  return row.at(-1) ?? 0;
}
holds(
  "diffLines finds the shortest edit, and both texts are in it",
  [smallText, smallText],
  (before, after) => {
    const lines = diffLines(before, after, { context: 1000 }).flatMap((hunk) => hunk.lines);
    if (before === after) return expect(lines).toEqual([]);
    const side = (without: DiffLine["kind"]) =>
      lines
        .filter(({ kind }) => kind !== without)
        .map(({ text, noNewline }) => (noNewline ? text : `${text}\n`));
    expect(side("added")).toEqual(linesOf(before));
    expect(side("removed")).toEqual(linesOf(after));
    expect(lines.filter(({ kind }) => kind === "same")).toHaveLength(
      common(linesOf(before), linesOf(after)),
    );
  },
);
holds(
  "diffWords gives both lines back",
  [
    textOf(["a", "b", " ", "word", ",", "é", "👩‍👧", "  "]),
    textOf(["a", "b", " ", "word", ",", "é", "."]),
  ],
  (before, after) => {
    const words = diffWords(before, after);
    expect(words.before.map(({ text }) => text).join("")).toBe(before);
    expect(words.after.map(({ text }) => text).join("")).toBe(after);
    expect(words.share).toBeGreaterThanOrEqual(0);
    expect(words.share).toBeLessThanOrEqual(1);
  },
);

const patchSigns = [
  ..."+-\\ \n\ta1/@,",
  ...[
    "diff --git a/x b/x\n",
    "--- a/x\n",
    "+++ b/x\n",
    "@@ -1,2 +1,2 @@\n",
    "@@ -0,0 +1 @@",
    "\r\n",
  ],
  ...["index 1..2\n", "new file mode 100644\n", "Binary files a/x and b/x differ\n", '"a\\303"'],
  ...["rename from x\n", "rename to y\n", "\\ No newline at end of file\n", "@@@ -1 -1 +1 @@@\n"],
];
reads("parsePatch", patchSigns, parsePatch);
holds(
  "parsePatch reads the lines that diffLines found",
  [smallText, smallText],
  (before, after) => {
    const hunks = diffLines(before, after);
    const mark = { same: " ", added: "+", removed: "-" };
    const body = hunks.flatMap(({ beforeStart, afterStart, lines }) => {
      const count = (without: DiffLine["kind"]) =>
        lines.filter(({ kind }) => kind !== without).length;
      return [
        `@@ -${beforeStart},${count("added")} +${afterStart},${count("removed")} @@`,
        ...lines.map(({ kind, text }) => mark[kind] + text),
      ];
    });
    const files = parsePatch(["--- a/x", "+++ b/x", ...body, ""].join("\n"));
    const plain = (all: typeof hunks) =>
      all.map((hunk) =>
        hunk.lines.map(({ kind, text, before, after }) => [kind, text, before, after]),
      );
    if (hunks.length > 0) expect(plain([...(files[0]?.hunks ?? [])])).toEqual(plain(hunks));
  },
);

reads("parsePromptTemplate", [..."{} a1_-\n", "{{", "}}", "{topic}"], parsePromptTemplate);
holds(
  "fillPromptTemplate puts in what somebody typed as it is",
  [
    fc.array(textOf([..."{}a ", "{b}"])),
    textOf([..."{}a ", "{b}", "$&", "$1"]).filter((value) => /\S/.test(value)),
  ],
  (texts, value) => {
    const escaped = texts.map((text) => text.replaceAll("{", "{{").replaceAll("}", "}}"));
    const { text, missing } = fillPromptTemplate(escaped.join("{b}"), { b: value });
    expect(text).toBe(texts.join(value));
    expect(missing).toEqual([]);
  },
);
