import { describe, expect, it } from "vitest";
import { type DiffLine, diffLines, parsePatch } from "./diff-lines.js";
import {
  blocksOfHunks,
  colorLines,
  compareTexts,
  foldLines,
  piecesOfLine,
  proseOf,
  splitRows,
} from "./diff-viewer-rows.js";

const numbered = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => `line ${from + i}`).join("\n");
const before = `${numbered(1, 60)}\n`;
const after = before.replace("line 30\n", "line thirty\n");
const { lines } = compareTexts(before, after, false);
const shape = (blocks: ReturnType<typeof foldLines>) =>
  blocks.map((block) => (block.type === "gap" ? `(${block.count})` : block.lines.length));

describe("compareTexts", () => {
  it("tells of another kind of line end by itself, beside what changed", () => {
    const same = compareTexts("a\r\nb\r\n", "a\nb\n", false);
    expect(same).toEqual({ lines: [], ends: ["CRLF", "LF"], onlySpaces: false });
    const more = compareTexts("a\r\nb\r\n", "a\nc\n", false);
    expect(more.lines.map(({ kind }) => kind)).toEqual(["same", "removed", "added"]);
    expect(more.ends).toEqual(["CRLF", "LF"]);
  });

  it("knows a text that differs only in spaces", () => {
    expect(compareTexts("a  b", "a b", true)).toMatchObject({ lines: [], onlySpaces: true });
    expect(compareTexts("a b", "a b", true)).toMatchObject({ lines: [], onlySpaces: false });
  });
});

describe("foldLines", () => {
  it("hides what is far from a change, at the start and at the end too", () => {
    expect(shape(foldLines(lines, 3))).toEqual(["(26)", 8, "(27)"]);
    expect(foldLines(lines, 3)[0]).toMatchObject({ first: { after: 1 }, last: { after: 26 } });
  });

  it("opens a gap from either side, and then all of it", () => {
    const [, , last] = foldLines(lines, 3);
    const id = last?.type === "gap" ? last.id : -1;
    expect(shape(foldLines(lines, 3, { [id]: [20, 0] }))).toEqual(["(26)", 28, "(7)"]);
    expect(shape(foldLines(lines, 3, { [id]: [0, 27] }))).toEqual(["(26)", 35]);
    expect(shape(foldLines(lines, 3, { 0: [0, 20] }))).toEqual(["(6)", 28, "(27)"]);
  });

  it("shows one line by itself, and lines that are kept", () => {
    expect(shape(foldLines(lines.slice(0, 35), 28))).toEqual([35]);
    expect(shape(foldLines(lines, 1, {}, (line) => line.after === 10))).toEqual([
      "(8)",
      3,
      "(17)",
      4,
      "(29)",
    ]);
  });
});

describe("splitRows", () => {
  const line = (kind: DiffLine["kind"], number: number, pair?: number): DiffLine => ({
    ...{ kind, text: `${kind} ${number}`, pair },
    ...(kind !== "added" && { before: number }),
    ...(kind !== "removed" && { after: number }),
  });

  it("puts two versions of a line in one row, and others in the rows between", () => {
    const rows = splitRows([
      line("same", 1),
      line("removed", 2),
      line("removed", 3, 4),
      line("removed", 4),
      line("added", 2),
      line("added", 3),
      line("added", 4, 3),
    ]);
    expect(rows.map(([a, b]) => [a?.before, b?.after])).toEqual([
      [1, 1],
      [2, 2],
      [undefined, 3],
      [3, 4],
      [4, undefined],
    ]);
  });
});

describe("piecesOfLine", () => {
  it("cuts where the colour or the mark changes, and keeps every letter", () => {
    const pieces = piecesOfLine(
      "const size = 12",
      [
        { text: "const", kind: "keyword" },
        { text: " size = ", kind: "plain" },
        { text: "12", kind: "number" },
      ],
      [
        { text: "const size", changed: false },
        { text: " = 12", changed: true },
      ],
    );
    expect(pieces.map(({ text }) => text)).toEqual(["const", " size", " = 12"]);
    expect(pieces.map(({ changed }) => changed)).toEqual([false, false, true]);
  });

  it("shows the text when a highlighter lost some of it", () => {
    const pieces = piecesOfLine("a b", [{ text: "a", kind: "keyword" }], undefined);
    expect(pieces).toEqual([{ text: "a b", kind: "plain", changed: false }]);
    expect(piecesOfLine("", [], undefined)).toEqual([]);
  });
});

describe("colorLines", () => {
  it("colours each side as a text of its own", () => {
    const seen: string[] = [];
    const changed = diffLines("a\nb\n", "a\nc\n").map((hunk) => hunk.lines);
    const colors = colorLines(changed, (code) => {
      seen.push(code);
      return code.split("\n").map((text) => [{ text, kind: "string" }]);
    });
    expect(seen).toEqual(["a\nb", "a\nc"]);
    expect(colors.after.get(2)).toEqual([{ text: "c", kind: "string" }]);
    expect(colorLines(changed, () => "no pieces").before.size).toBe(0);
  });
});

describe("proseOf", () => {
  const read = (before: string, after: string) =>
    proseOf(compareTexts(before, after, false).lines).map((pieces) =>
      pieces
        .map(({ kind, text }) =>
          kind === "removed" ? `[-${text}-]` : kind === "added" ? `[+${text}+]` : text,
        )
        .join(""),
    );

  it("reads as one text, with words that were replaced together", () => {
    expect(
      read(
        "The museum opens at nine on weekdays, and entry is free.",
        "The museum opens at half past ten on weekdays, and entry is free.",
      ),
    ).toEqual(["The museum opens at [-nine-][+half past ten+] on weekdays, and entry is free."]);
    expect(
      read(
        "Please bring your old winter coat to the front desk before noon.",
        "Please bring your new summer coat to the front desk before noon.",
      ),
    ).toEqual([
      "Please bring your [-old winter-][+new summer+] coat to the front desk before noon.",
    ]);
  });

  it("strikes out and adds whole paragraphs", () => {
    expect(read("One.\n\nTwo is here.\n", "One.\n\nNothing alike\n")).toEqual([
      "One.",
      "",
      "[-Two is here.-]",
      "[+Nothing alike+]",
    ]);
  });
});

it("tells how much a patch leaves out between its hunks", () => {
  const [file] = parsePatch(
    "--- a/x\n+++ b/x\n@@ -10,2 +10,2 @@ function one() {\n a\n-b\n+c\n@@ -40 +40 @@\n-d\n+e\n",
  );
  expect(shape(blocksOfHunks(file?.hunks ?? []))).toEqual(["(9)", 3, "(28)", 2]);
  expect(blocksOfHunks(file?.hunks ?? [])[0]).toMatchObject({ section: "function one() {" });
});
