import { afterEach, describe, expect, it, vi } from "vitest";
import { type FindTextOptions, findText } from "./find-text.js";

/** The words that are found, cut out of the text. */
const found = (text: string, query: string | readonly string[], options?: FindTextOptions) =>
  findText(text, query, options).map(({ start, end }) => text.slice(start, end));

afterEach(() => vi.unstubAllGlobals());

describe("findText", () => {
  it("finds a word in any case, and says where and for what", () => {
    expect(findText("Paris, and paris again", "PARIS")).toEqual([
      { start: 0, end: 5, term: "PARIS" },
      { start: 11, end: 16, term: "PARIS" },
    ]);
    expect(found("Paris, and paris again", "paris", { matchCase: true })).toEqual(["paris"]);
  });

  it("finds nothing for an empty query, or for spaces, or in an empty text", () => {
    for (const query of ["", "   ", "\n", [], ["", " "], "\u200d", "\u0301"]) {
      expect(findText("some text", query), JSON.stringify(query)).toEqual([]);
      expect(findText("some text", query, { terms: "phrase" })).toEqual([]);
    }
    expect(findText("", "a")).toEqual([]);
  });

  it("takes a query as it is typed, not as a pattern", () => {
    expect(found("f(x) = .*", "(")).toEqual(["("]);
    expect(found("f(x) = .*", ".*")).toEqual([".*"]);
    expect(found("C++ and [a-z]\\", ["c++", "[a-z]\\"])).toEqual(["C++", "[a-z]\\"]);
  });

  it("finds a letter with and without its accent, however it is written", () => {
    expect(found("The Café and the cafe\u0301", "cafe")).toEqual(["Café", "cafe\u0301"]);
    expect(found("cafe, Café, CAFE\u0301", "café")).toEqual(["cafe", "Café", "CAFE\u0301"]);
    expect(found("Tiếng Việt", "tieng viet", { terms: "phrase" })).toEqual(["Tiếng Việt"]);
    expect(found("Łódź, Tromsø, Đà Nẵng", "lodz tromso da")).toEqual(["Łódź", "Tromsø", "Đà"]);
    expect(found("Straße, STRASSE", "strasse")).toEqual(["Straße", "STRASSE"]);
    expect(found("Œuvre and Ægir", "oeuvre aegir")).toEqual(["Œuvre", "Ægir"]);
  });

  it("tells accents apart when they matter, and still both ways of writing them", () => {
    const options = { matchAccents: true };
    expect(found("cafe Café cafe\u0301", "café", options)).toEqual(["Café", "cafe\u0301"]);
    expect(found("cafe Café cafe\u0301", "cafe", options)).toEqual(["cafe"]);
    expect(found("resume\u0301 resume", "resume", options)).toEqual(["resume"]);
  });

  it("is right behind a letter that changes its length in small letters", () => {
    expect(found("In İstanbul now", "istanbul")).toEqual(["İstanbul"]);
    expect(found("İİİ then", "then")).toEqual(["then"]);
    expect(found("ßßß then", "then")).toEqual(["then"]);
  });

  it("follows the rules of a language when it is told which", () => {
    expect(found("ISPARTA", "ısparta", { locale: "tr" })).toEqual(["ISPARTA"]);
    expect(found("ISPARTA", "isparta", { locale: "tr" })).toEqual([]);
    expect(found("İzmir", "izmir", { locale: "tr" })).toEqual(["İzmir"]);
  });

  it("knows both small sigmas, curly quotes and hyphens that hold a word together", () => {
    expect(found("ΟΔΟΣ οδός", "οδος")).toEqual(["ΟΔΟΣ", "οδός"]);
    expect(found("I don’t", "don't")).toEqual(["don’t"]);
    expect(found("an e\u2011mail", "e-mail")).toEqual(["e\u2011mail"]);
  });

  it("looks through marks nobody sees", () => {
    expect(found("Donau\u00addampf\u200bschiff", "donaudampfschiff")).toEqual([
      "Donau\u00addampf\u200bschiff",
    ]);
  });

  it("never cuts an emoji, a flag or a cluster of signs", () => {
    const family = "👨‍👩‍👧";
    expect(found(`our ${family} here`, "👩")).toEqual([family]);
    expect(found("yes 👍🏽", "👍")).toEqual(["👍🏽"]);
    expect(found("🇩🇪🇫🇷", "🇫🇷")).toEqual(["🇫🇷"]);
    // The vowel sign belongs to the letter before it.
    expect(found("किताब", "क")).toEqual(["कि"]);
    expect(found("한국어", "하")).toEqual(["한"]);
  });

  it("keeps apart the signs that make another letter", () => {
    expect(found("がか", "か")).toEqual(["か"]);
    expect(found("का", "की")).toEqual([]);
  });

  it("finds Arabic and Hebrew words with and without their vowel points", () => {
    expect(found("كِتَاب", "كتاب")).toEqual(["كِتَاب"]);
    expect(found("שָׁלוֹם", "שלום")).toEqual(["שָׁלוֹם"]);
  });

  it("looks for each word of a query, or for all of it as a phrase", () => {
    const text = "New shoes, York, New\n  York";
    expect(found(text, "new york")).toEqual(["New", "York", "New", "York"]);
    expect(found(text, " new york ", { terms: "phrase" })).toEqual(["New\n  York"]);
    expect(found(text, ["new york", "shoes"])).toEqual(["shoes", "New\n  York"]);
  });

  it("finds whole words only, in every script", () => {
    expect(found("art, party, Art", "art", { wholeWords: true })).toEqual(["art", "Art"]);
    expect(found("été étés", "ete", { wholeWords: true })).toEqual(["été"]);
    expect(found("кот которая", "кот", { wholeWords: true })).toEqual(["кот"]);
    expect(found("foo_bar foo", "foo", { wholeWords: true })).toEqual(["foo"]);
  });

  it("makes one place of terms that overlap, and leaves those that only touch", () => {
    expect(findText("notebook", ["note", "tebo", "book"])).toEqual([
      { start: 0, end: 8, term: "note" },
    ]);
    expect(findText("notebook", "note notebook")).toEqual([{ start: 0, end: 8, term: "notebook" }]);
    expect(found("notebook", "note book")).toEqual(["note", "book"]);
    expect(found("aaaa", "aa")).toEqual(["aa", "aa"]);
  });

  it("still finds words in a browser that can't take a text apart", () => {
    vi.stubGlobal("Intl", { ...Intl, Segmenter: undefined });
    expect(found("The Café and the cafe\u0301", "cafe")).toEqual(["Café", "cafe\u0301"]);
    expect(found("été étés art, party", "ete art", { wholeWords: true })).toEqual(["été", "art"]);
    expect(found("кот которая", "кот", { wholeWords: true })).toEqual(["кот"]);
  });

  it("gives the first places of all terms when there is a limit", () => {
    const text = "a b ".repeat(10);
    expect(findText(text, "b a", { limit: 3 }).map(({ start }) => start)).toEqual([0, 2, 4]);
    expect(findText(text, "a", { limit: 0 })).toEqual([]);
    expect(findText(text, "a")).toHaveLength(10);
  });

  it("finds the same places beside curly quotes and accents as beside straight signs", () => {
    const straight = 'The "steam"  box,\nand the  mast\'s heel: a cafe by the slip.';
    const typeset = "The “steam”  box,\nand the  mast’s heel: a café by the slip.";
    for (const query of ["the", "steam box", "mast's", "cafe", "e", "box, and", " ", "slip."]) {
      for (const terms of ["any", "phrase"] as const) {
        const places = findText(straight, query, { terms });
        expect(findText(typeset, query, { terms }), `${terms} ${query}`).toEqual(places);
      }
    }
    // An accent that follows a plain letter belongs to it.
    expect(found("slip cafe\u0301s", "cafe")).toEqual(["cafe\u0301"]);
    expect(found("slip cafe\u0301s", "cafe", { matchAccents: true })).toEqual([]);
  });

  it("stops after a thousand places unless it is told otherwise, and is quick about it", () => {
    const text = "Café and thé. ".repeat(15_000);
    const start = performance.now();
    expect(findText(text, "the")).toHaveLength(1000);
    expect(performance.now() - start).toBeLessThan(3000);
    expect(findText("the ".repeat(2000), "the", { limit: Number.POSITIVE_INFINITY })).toHaveLength(
      2000,
    );
  });

  it.each([
    ["word", "a", { wholeWords: true }, []],
    ["sign", "\u1100", {}, [{ start: 0, end: 100_000, term: "\u1100" }]],
  ])("is done at once with a %s as long as the text", (_, letter, options, places) => {
    const began = performance.now();
    expect(findText(letter.repeat(100_000), letter, options)).toEqual(places);
    expect(performance.now() - began).toBeLessThan(1000);
  });

  it("asks once for a long word that has something after it", () => {
    // Its places are all one, from the start of the sign to its end, and the word is asked for at each.
    const text = `${"\u1100".repeat(100_000)}\n`;
    const began = performance.now();
    expect(findText(text, "\u1100", { wholeWords: true })).toEqual([
      { start: 0, end: 100_000, term: "\u1100" },
    ]);
    expect(performance.now() - began).toBeLessThan(1000);
  });

  it("goes on with the next word when a place is in the middle of one", () => {
    const segments = Object.getPrototypeOf(new Intl.Segmenter().segment("")) as Intl.Segments;
    const asked = vi.spyOn(segments, "containing");
    const text = `${"à".repeat(10_000)} à, àà`;
    const places = findText(text, "à", { wholeWords: true });
    const times = asked.mock.calls.length;
    asked.mockRestore();
    expect(places).toEqual([{ start: 10_001, end: 10_002, term: "à" }]);
    // Not once for each of the letters.
    expect(times).toBeLessThan(50);
  });
});
