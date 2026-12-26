import { describe, expect, test } from "vitest";
import {
  findMentionWord,
  type MentionSign,
  moveMarks,
  readMarks,
  sliceMarks,
  writeMarks,
} from "./mentions-input-text.js";

const signs = ["@", "#"];
const stored = "Hi @[Ada](user:12), see #[Launch](topic:3)";
const read = readMarks(stored, signs);

/** What is still a mention once the text has become `text`, with the caret at the `|`. */
function after(from: string, to: string) {
  const caret = to.indexOf("|");
  const text = to.replace("|", "");
  const before = readMarks(from, signs);
  return moveMarks(before, text, caret).map(({ start, end }) => text.slice(start, end));
}

describe("readMarks and writeMarks", () => {
  test("a stored text goes in and comes out unchanged", () => {
    expect(read.text).toBe("Hi @Ada, see #Launch");
    expect(read.marks.map(({ id, start, end }) => [id, start, end])).toEqual([
      ["user:12", 3, 7],
      ["topic:3", 13, 20],
    ]);
    expect(writeMarks(read)).toBe(stored);
    const odd = "@[A \\[b\\] c](x\\)y) and @[](id-only)";
    expect(readMarks(odd, signs).text).toBe("@A [b] c and @id-only");
    expect(writeMarks(readMarks(odd, signs))).toBe(odd);
  });

  test("counts a line end of Windows as one letter, as a text box does", () => {
    const { text, marks } = readMarks("a\r\n@[Ada](1)", signs);
    expect(text).toBe("a\n@Ada");
    expect(marks[0]?.start).toBe(2);
  });

  test("a part has the mentions that are whole in it", () => {
    expect(writeMarks(sliceMarks(read, 3, 7))).toBe("@[Ada](user:12)");
    expect(writeMarks(sliceMarks(read, 4, 20))).toBe("Ada, see #[Launch](topic:3)");
  });
});

describe("moveMarks", () => {
  test("typing before, right after and between leaves the mentions right", () => {
    expect(after("@[Ada](1)", "x|@Ada")).toEqual(["@Ada"]);
    expect(after("@[Ada](1)", "@|@Ada")).toEqual(["@Ada"]);
    expect(after("@[Ada](1)", "@Adam|")).toEqual(["@Ada"]);
    expect(after("@[Ada](1)@[Bo](2)", "@Ada |@Bo")).toEqual(["@Ada", "@Bo"]);
  });

  test("a change within a mention makes that one plain text", () => {
    expect(after("@[Ada](1) @[Bo](2)", "@Ad| @Bo")).toEqual(["@Bo"]);
    expect(after("@[Ada](1) @[Bo](2)", "@Axda| @Bo")).toEqual(["@Bo"]);
    expect(after("@[Ada](1)", "|Ada")).toEqual([]);
  });

  test("of two same names the one that was deleted goes", () => {
    const before = readMarks("@[Ada](1) @[Ada](2)", signs);
    expect(moveMarks(before, "@Ada", 0).map(({ id }) => id)).toEqual(["2"]);
    expect(moveMarks(before, "@Ada ", 5).map(({ id }) => id)).toEqual(["1"]);
  });

  test("finds the change also when the caret is somewhere else", () => {
    expect(after("a b @[Ada](1)", "|a bcd @Ada")).toEqual(["@Ada"]);
    expect(after("a @[Ada](1) b", "|a @Ada")).toEqual(["@Ada"]);
  });
});

describe("findMentionWord", () => {
  const all: MentionSign[] = [
    { char: "@", at: "word", minLength: 0 },
    { char: "#", at: "word", minLength: 2 },
    { char: "/", at: "start", minLength: 0 },
  ];
  const find = (typed: string) => {
    const caret = typed.indexOf("|");
    const word = findMentionWord(readMarks(typed.replace("|", ""), signs), caret, all);
    return word && `${word.sign}${word.query}`;
  };

  test.each([
    ["@|", "@"],
    ["Hi @ad|", "@ad"],
    ["(@ad|", "@ad"],
    ["Hi @Ada Mo|", "@Ada Mo"],
    ["東京@ad|", "@ad"],
    ["@and/or|", "@and/or"],
    ["@ada #lau|", "#lau"],
    ["/ta|", "/ta"],
    ["@a|da", "@a"],
  ])("%s opens the list", (typed, word) => {
    expect(find(typed)).toBe(word);
  });

  test.each([
    "ada@example|",
    "and/or|",
    "see /ta|",
    "@ ada|",
    "#l|",
    "@ada\n|",
    "|@ada",
    `@${"a".repeat(61)}|`,
  ])("%s opens nothing", (typed) => {
    expect(find(typed)).toBeNull();
  });

  test("a mention that is there already is no word", () => {
    const text = readMarks("@[Ada](1) goes", signs);
    expect(findMentionWord(text, 4, all)).toBeNull();
    expect(findMentionWord(text, 9, all)).toBeNull();
    expect(findMentionWord(text, 2, all)).toBeNull();
  });
});
