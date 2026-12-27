import { describe, expect, it } from "vitest";
import {
  cutInOrder,
  orderOf,
  type PieceOrder,
  placeOfSpace,
  rightToLeft,
  textOf,
  textPieces,
} from "./text-pieces.js";

/** The words and the spaces between them, as text. */
const words = (text: string) =>
  textPieces(text).parts.map((part) => (typeof part === "string" ? part : part.text));

/** The pieces of each word. */
const pieces = (text: string) =>
  textPieces(text).parts.flatMap((part) => (typeof part === "string" ? [] : [part.letters]));

describe("textPieces", () => {
  it.each([
    ["Latin", "Zoë", ["Z", "o", "ë"]],
    ["Latin with its accents apart", "Zoe\u0308", ["Z", "o", "e\u0308"]],
    ["Greek", "φως", ["φ", "ω", "ς"]],
    ["Cyrillic", "свет", ["с", "в", "е", "т"]],
    ["Korean", "빛이", ["빛", "이"]],
  ])("cuts %s into letters, each with its accents", (_, text, letters) => {
    expect(textPieces(text)).toEqual({ inline: false, parts: [{ text, letters }] });
  });

  it("leaves punctuation in its word", () => {
    expect(words("(really): yes")).toEqual(["(really):", " ", "yes"]);
  });

  it("cuts after a hyphen or a dash between letters, where a line may break", () => {
    expect(words("state-of-the-art")).toEqual(["state-", "of-", "the-", "art"]);
    expect(words("light\u2014moves")).toEqual(["light\u2014", "moves"]);
    expect(words("-5 to 10-20")).toEqual(["-5", " ", "to", " ", "10-20"]);
  });

  it("takes the wide space of Japanese and Chinese for a space", () => {
    expect(words("春の新作\u3000先行予約")).toEqual(["春の新作", "\u3000", "先行予約"]);
    expect(pieces("春の\u3000先行")).toEqual([
      ["春", "の"],
      ["先", "行"],
    ]);
  });

  it("leaves words that a no-break space joins as one", () => {
    expect(words("10\u00a0km")).toEqual(["10\u00a0km"]);
  });

  it.each([
    ["an emoji", "👩‍👩‍👧", false],
    ["Hindi", "नमस्ते", false],
    ["Arabic", "مرحبا", true],
    ["Hebrew", "שלום", true],
    ["Thai", "สวัสดี", true],
  ])("leaves %s whole", (_, text, inline) => {
    expect(textPieces(text)).toEqual({ inline, parts: [{ text, letters: [text] }] });
  });

  it.each([
    ["Japanese", "日本語です", ["日", "本", "語", "で", "す"]],
    ["Chinese", "光在动", ["光", "在", "动"]],
  ])("cuts %s into letters, as plain inline text", (_, text, letters) => {
    expect(textPieces(text)).toEqual({ inline: true, parts: [{ text, letters }] });
  });

  it("keeps spaces and line breaks exactly as they are", () => {
    expect(textPieces("  a \n\tb ").parts).toEqual([
      "  ",
      { text: "a", letters: ["a"] },
      " \n\t",
      { text: "b", letters: ["b"] },
      " ",
    ]);
    expect(textPieces("")).toEqual({ inline: false, parts: [] });
  });

  it("gives back every text when its pieces are joined up", () => {
    // Seeded, so that a failure can be repeated.
    let seed = 20_261_224;
    const next = () => {
      seed = (seed * 48_271) % 2_147_483_647;
      return seed / 2_147_483_647;
    };
    const drawnFrom = [
      ..."abcXYZ019-–—.,:()'\"",
      ...["é", "ü", "e\u0301", "\u0308"],
      ...["한", "글", "빛"],
      ...["か", "カ", "が", "か\u3099", "ー"],
      ...["س", "ل", "ا", "م", "\u064e"],
      ...["✨", "👩‍👧", "🇳🇴", "👍🏽"],
      ...[" ", "\t", "\n", "\r", "\f", "\u3000"],
    ];
    for (let i = 0; i < 1000; i++) {
      const length = Math.floor(next() * 40);
      const text = Array.from(
        { length },
        () => drawnFrom[Math.floor(next() * drawnFrom.length)],
      ).join("");
      expect(words(text).join("")).toBe(text);
      for (const part of textPieces(text).parts) {
        if (typeof part !== "string") expect(part.letters.join("")).toBe(part.text);
      }
      expect(cutInOrder(text).pieces.join("")).toBe(text);
    }
  });

  it("cuts an accent from its letter nowhere", () => {
    expect(pieces("Zoe\u0308 cafe\u0301")).toEqual([
      ["Z", "o", "e\u0308"],
      ["c", "a", "f", "e\u0301"],
    ]);
  });
});

describe("cutInOrder", () => {
  it("cuts text that runs left to right into letters", () => {
    expect(cutInOrder("Hello")).toEqual({ ltr: true, pieces: ["H", "e", "l", "l", "o"] });
  });

  it("cuts into whole words when any of it runs right to left", () => {
    expect(cutInOrder("Hello عالم")).toEqual({ ltr: false, pieces: ["Hello", " ", "عالم"] });
  });
});

describe("orderOf", () => {
  it.each<[PieceOrder, number[]]>([
    ["start", [0, 1, 2, 3, 4]],
    ["end", [4, 3, 2, 1, 0]],
    ["center", [2, 1, 0, 1, 2]],
    ["center", [1, 0, 0, 1]],
    ["edges", [0, 1, 2, 1, 0]],
    ["edges", [0, 1, 1, 0]],
    ["scattered", [3, 1, 5, 2, 0, 4]],
  ])("gives each piece its place: %s, %j", (order, places) => {
    expect(orderOf(places.length, order)).toEqual(places);
  });

  it("begins at the start unless it is told otherwise", () => {
    expect(orderOf(3)).toEqual([0, 1, 2]);
  });

  it.each<[PieceOrder, 1 | 2]>([
    ["start", 1],
    ["end", 1],
    ["scattered", 1],
    ["center", 2],
    ["edges", 2],
  ])("leaves no place out, for 0 to 200 pieces: %s, %i on each", (order, each) => {
    for (let count = 0; count <= 200; count++) {
      const taken = new Map<number, number>();
      for (const place of orderOf(count, order)) taken.set(place, (taken.get(place) ?? 0) + 1);
      const places = Math.ceil(count / each);
      expect([...taken.keys()].sort((a, b) => a - b)).toEqual(
        Array.from({ length: places }, (_, place) => place),
      );
      // With an odd number the piece in the middle has its place alone.
      expect([...taken.values()].filter((pieces) => pieces !== each)).toHaveLength(
        each === 2 ? count % 2 : 0,
      );
    }
  });

  it("never goes on to the piece next door when it is scattered", () => {
    for (let count = 4; count <= 200; count++) {
      const places = orderOf(count, "scattered");
      const near = places.filter((place, i) => Math.abs(place - (places[i + 1] ?? -9)) === 1);
      expect(near, `${count} pieces`).toEqual([]);
    }
  });
});

describe("placeOfSpace", () => {
  it("lets a space come with the later one of its neighbours", () => {
    expect([0, 1, 2, 3].map((next) => placeOfSpace(orderOf(3), next))).toEqual([0, 1, 2, 3]);
    expect([1, 2].map((next) => placeOfSpace(orderOf(3, "end"), next))).toEqual([2, 1]);
    expect([1, 2].map((next) => placeOfSpace(orderOf(3, "center"), next))).toEqual([1, 1]);
  });
});

describe("rightToLeft", () => {
  it("finds a right-to-left letter, and none in other text", () => {
    expect(rightToLeft.test("Hello عالم")).toBe(true);
    expect(rightToLeft.test("שלום")).toBe(true);
    expect(rightToLeft.test("Hello 日本語 สวัสดี 12,480.50")).toBe(false);
  });
});

describe("textOf", () => {
  it("joins what JSX makes of text with values in it", () => {
    expect(textOf(["Hello ", 5])).toBe("Hello 5");
    expect(textOf("Hello")).toBe("Hello");
  });

  it("shows a zero, and nothing for no children", () => {
    expect(textOf(0)).toBe("0");
    expect(textOf(undefined)).toBe("");
  });
});
