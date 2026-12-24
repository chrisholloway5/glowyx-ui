import { describe, expect, it } from "vitest";
import { type DiffHunk, diffLines, diffWords, parsePatch } from "./diff-lines.js";
import { seeded } from "./seeded-random.js";

/** Lines as version control prints them. */
const print = (hunks: readonly DiffHunk[]) =>
  hunks.map(({ lines }) =>
    lines.map(({ kind, text }) => ({ same: " ", added: "+", removed: "-" })[kind] + text),
  );

const splitOf = (text: string) => text.match(/[^\n]*\n|[^\n]+$/g) ?? [];

/** Puts the hunks into the first text, and checks that each line is where it says. */
function apply(before: string, hunks: readonly DiffHunk[]): string {
  const old = splitOf(before);
  const out: string[] = [];
  let at = 0;
  for (const { lines, hiddenBefore, beforeStart, afterStart } of hunks) {
    out.push(...old.slice(at, at + hiddenBefore));
    at += hiddenBefore;
    const has = (kind: string) => lines.some((line) => line.kind === "same" || line.kind === kind);
    expect(beforeStart).toBe(has("removed") ? at + 1 : at);
    expect(afterStart).toBe(has("added") ? out.length + 1 : out.length);
    for (const { kind, text, before: from, after: to, noNewline } of lines) {
      const whole = text + (noNewline ? "" : "\n");
      if (kind !== "added") {
        expect(old[at]).toBe(whole);
        at += 1;
        expect(from).toBe(at);
      }
      if (kind !== "removed") {
        out.push(whole);
        expect(to).toBe(out.length);
      }
    }
  }
  return out.join("") + old.slice(at).join("");
}

const numbered = (count: number) => Array.from({ length: count }, (_, i) => `line ${i + 1}`);
const put = (lines: readonly string[], at: number, line: string) =>
  lines.map((each, i) => (i === at ? line : each));
const text = (lines: readonly string[]) => lines.map((line) => `${line}\n`).join("");

describe("diffLines", () => {
  it("gives the lines round a change, with their numbers", () => {
    const lines = numbered(10);
    const hunks = diffLines(text(lines), text(put(lines, 5, "line six")), { context: 1 });
    expect(hunks).toEqual([
      {
        beforeStart: 5,
        afterStart: 5,
        hiddenBefore: 4,
        lines: [
          { kind: "same", text: "line 5", before: 5, after: 5 },
          {
            kind: "removed",
            text: "line 6",
            before: 6,
            pair: 6,
            words: [
              { text: "line ", changed: false },
              { text: "6", changed: true },
            ],
          },
          {
            kind: "added",
            text: "line six",
            after: 6,
            pair: 6,
            words: [
              { text: "line ", changed: false },
              { text: "six", changed: true },
            ],
          },
          { kind: "same", text: "line 7", before: 7, after: 7 },
        ],
      },
    ]);
  });

  it("gives no hunks for equal texts, and one when a text is empty", () => {
    expect(diffLines("", "")).toEqual([]);
    expect(diffLines("a\nb\n", "a\nb\n")).toEqual([]);
    expect(print(diffLines("", "a\nb\n"))).toEqual([["+a", "+b"]]);
    expect(diffLines("", "a\n")[0]).toMatchObject({ beforeStart: 0, afterStart: 1 });
    expect(print(diffLines("a\n\nb\n", ""))).toEqual([["-a", "-", "-b"]]);
  });

  it("joins changes that lie close together", () => {
    const before = text(numbered(30));
    const after = text(put(put(put(numbered(30), 4, "x"), 11, "y"), 25, "z"));
    expect(diffLines(before, after).map(({ hiddenBefore }) => hiddenBefore)).toEqual([1, 7]);
    expect(diffLines(before, after, { context: 0 })).toHaveLength(3);
    const [all, ...others] = diffLines(before, after, { context: Number.POSITIVE_INFINITY });
    expect(others).toEqual([]);
    expect(all?.lines).toHaveLength(33);
  });

  it("gives the second text when the hunks are put into the first", () => {
    const random = seeded(3);
    const words = ["a", "b", "c", "", "}", "  d"];
    const some = () => {
      const lines = Array.from({ length: Math.floor(random() * 14) }, () => {
        return words[Math.floor(random() * words.length)] as string;
      });
      return lines.join("\n") + (random() < 0.7 ? "\n" : "");
    };
    for (let round = 0; round < 400; round += 1) {
      const [before, after] = [some(), some()];
      const context = Math.floor(random() * 3);
      expect(apply(before, diffLines(before, after, { context }))).toBe(after);
    }
  });

  it("finds the shortest edit", () => {
    const length = (a: string[], b: string[]) => {
      const table = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
      for (let i = 1; i <= a.length; i += 1)
        for (let j = 1; j <= b.length; j += 1)
          (table[i] as number[])[j] =
            a[i - 1] === b[j - 1]
              ? table[i - 1]?.[j - 1] + 1
              : Math.max(table[i - 1]?.[j], table[i]?.[j - 1]);
      return a.length + b.length - 2 * table[a.length]?.[b.length];
    };
    const random = seeded(11);
    const some = () =>
      Array.from({ length: Math.floor(random() * 30) }, () => String(Math.floor(random() * 5)));
    for (let round = 0; round < 150; round += 1) {
      const [a, b] = [some(), some()];
      const lines = diffLines(text(a), text(b)).flatMap((hunk) => hunk.lines);
      expect(lines.filter(({ kind }) => kind !== "same")).toHaveLength(length(a, b));
    }
  });

  it("says that the last newline is missing", () => {
    const [hunk] = diffLines("a\nb", "a\nb\n");
    expect(hunk?.lines).toEqual([
      { kind: "same", text: "a", before: 1, after: 1 },
      { kind: "removed", text: "b", before: 2, pair: 2, noNewline: true },
      { kind: "added", text: "b", after: 2, pair: 2 },
    ]);
  });

  it("keeps a carriage return, so that other line ends are a change", () => {
    const [hunk] = diffLines("a\r\n", "a\n");
    expect(hunk?.lines.map((line) => line.text)).toEqual(["a\r", "a"]);
    expect(diffLines("a\r\n", "a\n", { ignoreWhitespace: true })).toEqual([]);
  });

  it("can leave spaces out of account", () => {
    const before = "if (a) {\n  b();\n}\n";
    const after = "if (a)  {\n\tb( );\n}";
    expect(diffLines(before, after, { ignoreWhitespace: true })).toEqual([]);
    const [hunk] = diffLines(before, after.replace("b", "c"), { ignoreWhitespace: true });
    // An equal line is shown as it is now.
    expect(hunk?.lines[0]?.text).toBe("if (a)  {");
    expect(print([hunk as DiffHunk])[0]).toEqual([" if (a)  {", "-  b();", "+\tc( );", " }"]);
  });

  it("keeps a function that came whole", () => {
    const one = "function one() {\n  go();\n}\n";
    const two = "function two() {\n  go();\n}\n";
    const three = "function three() {\n  go();\n}\n";
    const [hunk] = diffLines(`${one}\n${three}`, `${one}\n${two}\n${three}`, { context: 0 });
    expect(print([hunk as DiffHunk])[0]).toEqual(["+function two() {", "+  go();", "+}", "+"]);
  });

  it("pairs the lines that belong together", () => {
    const before = "const total = sum(prices);\nreturn total;\n";
    const after = "// With tax.\nconst total = sum(prices) * 1.2;\nlog(`done`);\nreturn total;\n";
    const lines = diffLines(before, after).flatMap((hunk) => hunk.lines);
    expect(lines.find(({ kind }) => kind === "removed")).toMatchObject({ before: 1, pair: 2 });
    expect(lines.filter(({ kind, words }) => kind === "added" && words)).toMatchObject([
      { after: 2, pair: 1 },
    ]);
  });

  it("marks no words where most of a line changed", () => {
    const lines = diffLines("the cat sat on a mat\n", "the dogs ran away quickly\n")[0]?.lines;
    expect(lines?.some(({ words }) => words)).toBe(false);
  });

  it("stays quick with long texts", () => {
    const lines = numbered(20_000);
    const [before, after] = [text(lines), text(put(lines, 12_345, "changed"))];
    const times = Array.from({ length: 5 }, () => {
      const start = performance.now();
      expect(diffLines(before, after)).toHaveLength(1);
      return performance.now() - start;
    });
    // The quickest: the others wait for the computer.
    expect(Math.min(...times)).toBeLessThan(50);
  });

  it("compares by blocks when thousands of lines have moved about", () => {
    const random = seeded(5);
    const lines = Array.from({ length: 12_000 }, (_, i) =>
      i % 100 === 0 ? `chapter ${i}` : `word ${Math.floor(random() * 900)}`,
    );
    const other = lines.map((line, i) =>
      i % 100 === 0 ? line : `word ${Math.floor(random() * 900)}`,
    );
    const [before, after] = [text(lines), text(other)];
    const hunks = diffLines(before, after);
    expect(apply(before, hunks)).toBe(after);
    // The headings, which are there once, still hold the two together.
    const same = hunks.flatMap((hunk) => hunk.lines).filter(({ kind }) => kind === "same");
    expect(same.filter((line) => line.text.startsWith("chapter")).length).toBeGreaterThan(100);
  });
});

describe("diffWords", () => {
  const marked = (parts: readonly { text: string; changed: boolean }[]) =>
    parts.map((part) => (part.changed ? `[${part.text}]` : part.text)).join("");

  it.each([
    ["The red fox", "The quick red fox", "The red fox", "The [quick ]red fox"],
    ["due: 24 May", "due: 25 June", "due: [24 May]", "due: [25 June]"],
    ["getName()", "getTitle()", "[getName]()", "[getTitle]()"],
    ["  a", "    a", "[  ]a", "[    ]a"],
    ["今日は晴れ", "今日は雨", "今日は[晴れ]", "今日は[雨]"],
    ["Café 👩‍🚀", "Café 👩‍🍳", "Café [👩‍🚀]", "Café [👩‍🍳]"],
    ["", "new", "", "[new]"],
  ])("marks what changed between %j and %j", (before, after, one, other) => {
    const words = diffWords(before, after);
    expect(marked(words.before)).toBe(one);
    expect(marked(words.after)).toBe(other);
  });

  it("says how much changed", () => {
    expect(diffWords("same", "same").share).toBe(0);
    expect(diffWords("one", "two").share).toBe(1);
    expect(diffWords("ab cd", "ab ef").share).toBe(0.5);
  });
});

describe("parsePatch", () => {
  const patch = `From 1a2b Mon Sep 17 00:00:00 2001
Subject: [PATCH] Move things
---
 src/date.ts | 3 +--

diff --git a/src/date.ts b/src/date.ts
index 83db48f..bf2a9c1 100644
--- a/src/date.ts
+++ b/src/date.ts
@@ -3,3 +3,3 @@ import { zone } from "./zone";
 
--- total
+++ total
 end
@@ -20,2 +20,3 @@ function last() {
   a
+  b
 }
\\ No newline at end of file
diff --git a/old name.ts b/new name.ts
similarity index 100%
rename from old name.ts
rename to new name.ts
diff --git a/logo.png b/logo.png
index 1..2 100644
Binary files a/logo.png and b/logo.png differ
diff --git a/run.sh b/run.sh
old mode 100644
new mode 100755
diff --git a/empty.txt b/empty.txt
new file mode 100644
index 0000000..e69de29
diff --git "a/caf\\303\\251.txt" "b/caf\\303\\251.txt"
deleted file mode 100644
--- "a/caf\\303\\251.txt"
+++ /dev/null
@@ -1 +0,0 @@
-hello
-- 
2.39.0
`;

  it("reads the files of a patch, those without lines too", () => {
    const files = parsePatch(patch);
    expect(files.map(({ hunks, ...file }) => ({ ...file, hunks: hunks.length }))).toEqual([
      { file: "src/date.ts", oldFile: "src/date.ts", change: "modified", hunks: 2 },
      {
        file: "new name.ts",
        oldFile: "old name.ts",
        change: "renamed",
        reason: "renamed",
        hunks: 0,
      },
      { file: "logo.png", oldFile: "logo.png", change: "modified", reason: "binary", hunks: 0 },
      { file: "run.sh", oldFile: "run.sh", change: "modified", reason: "mode", hunks: 0 },
      { file: "empty.txt", oldFile: null, change: "added", reason: "empty", hunks: 0 },
      { file: "café.txt", oldFile: "café.txt", change: "deleted", hunks: 1 },
    ]);
  });

  it("gives hunks in the shape of diffLines", () => {
    const [{ hunks } = { hunks: [] }] = parsePatch(patch);
    // A line that begins with "-- " looks like the head of a file.
    expect(print(hunks)).toEqual([
      [" ", "--- total", "+++ total", " end"],
      ["   a", "+  b", " }"],
    ]);
    expect(hunks[0]).toMatchObject({ beforeStart: 3, hiddenBefore: 2 });
    expect(hunks[1]).toMatchObject({ hiddenBefore: 14, section: "function last() {" });
    expect(hunks[0]?.lines[1]).toMatchObject({ before: 4, pair: 4, words: expect.any(Array) });
    expect(hunks[1]?.lines.at(-1)).toMatchObject({ before: 21, after: 22, noNewline: true });
  });

  it("reads what diffLines would give, back from its printed form", () => {
    const [before, after] = [
      text(numbered(40)),
      text(numbered(40).flatMap((line, i) => (i === 3 ? "x" : i === 30 || i === 31 ? [] : line))),
    ];
    const hunks = diffLines(before, after);
    const count = (hunk: DiffHunk, kind: string) =>
      hunk.lines.filter((line) => line.kind === "same" || line.kind === kind).length;
    const printed = print(hunks).map((lines, i) => {
      const hunk = hunks[i] as DiffHunk;
      const [from, to] = [count(hunk, "removed"), count(hunk, "added")];
      return `@@ -${hunk.beforeStart},${from} +${hunk.afterStart},${to} @@\n${text(lines)}`;
    });
    const plain = `--- one.txt\t2026-12-24 10:00:00\n+++ two.txt\t2026-12-24 11:00:00\n${printed.join("")}`;
    const expected = [{ file: "two.txt", oldFile: "one.txt", change: "modified", hunks }];
    expect(parsePatch(plain)).toEqual(expected);
    // Saved by an editor on Windows.
    expect(parsePatch(plain.replaceAll("\n", "\r\n"))).toEqual(expected);
  });

  it("gives nothing for a text that is no patch", () => {
    expect(parsePatch("")).toEqual([]);
    expect(parsePatch("Hello\n--- \nthere\n@@ what @@\n")).toEqual([]);
  });

  it("reads a patch that was cut off", () => {
    const cut =
      "--- a/x\n+++ b/x\n@@ -1,9 +1,9 @@\n a\n-b\ndiff --git a/y b/y\nnew file mode 100644\n";
    expect(parsePatch(cut).map(({ file, hunks }) => [file, ...print(hunks)])).toEqual([
      ["x", [" a", "-b"]],
      ["y"],
    ]);
    const [file] = parsePatch("--- a/x\n+++ b/x\n@@ -1,9 +1,9 @@\n a\n");
    expect(print(file?.hunks ?? [])).toEqual([[" a"]]);
  });

  it("keeps a folder called a, where version control writes no marks", () => {
    const plain = "diff --git a/x.ts a/x.ts\n--- a/x.ts\n+++ a/x.ts\n@@ -1 +1 @@\n-a\n+b\n";
    expect(parsePatch(plain)).toMatchObject([{ file: "a/x.ts", oldFile: "a/x.ts" }]);
  });

  it("says of a file with another name and other rights that it was renamed", () => {
    const both =
      "diff --git a/x.sh b/y.sh\nold mode 100644\nnew mode 100755\nsimilarity index 100%\nrename from x.sh\nrename to y.sh\n";
    expect(parsePatch(both)).toMatchObject([{ file: "y.sh", oldFile: "x.sh", reason: "renamed" }]);
  });

  it("isn't misled by the message of the next commit", () => {
    const series = "--- a/x\n+++ b/x\n@@ -1 +1 @@\n-a\n+b\n-- \n2.39\n\nnew file mode 2\n";
    expect(parsePatch(series)).toMatchObject([{ file: "x", change: "modified" }]);
  });
});
