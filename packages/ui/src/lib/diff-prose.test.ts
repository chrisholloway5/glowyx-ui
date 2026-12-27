import { afterEach, describe, expect, it, vi } from "vitest";
import { applyProse, type DiffProseOptions, diffProse, fitProse } from "./diff-prose.js";

/** What changed, as pairs. Checks on the way that all changes together make the second text. */
function changes(before: string, after: string, options?: DiffProseOptions) {
  const all = diffProse(before, after, { locale: "en", ...options });
  expect(applyProse(before, all)).toBe(after);
  for (const { before: part, start } of all)
    expect(before.slice(start).startsWith(part)).toBe(true);
  expect(all.map(({ id }) => id)).toEqual(all.map((_, index) => String(index + 1)));
  return all.map((change) => [change.before, change.after]);
}

afterEach(() => vi.unstubAllGlobals());

describe("diffProse", () => {
  it("gives the words that changed, and where they stand", () => {
    expect(diffProse("The boat leaves at nine.", "The boat leaves at ten.")).toEqual([
      { id: "1", before: "nine", after: "ten", start: 19 },
    ]);
    expect(changes("A very good day.", "A good day.")).toEqual([["very ", ""]]);
    expect(changes("A good day.", "A very good day.")).toEqual([["", "very "]]);
    expect(changes("Same.", "Same.")).toEqual([]);
  });

  it("goes from nothing to a text, and back", () => {
    expect(changes("", "All of it is new.")).toEqual([["", "All of it is new."]]);
    expect(changes("All of it goes.", "")).toEqual([["All of it goes.", ""]]);
    expect(changes("", "")).toEqual([]);
  });

  it("makes one change of words that stand close to each other", () => {
    expect(
      changes(
        "The quick brown fox jumps over the lazy dog, and nobody in the whole village minds.",
        "A fast brown cat leaps over a lazy hound, and nobody in the whole village minds.",
      ),
    ).toEqual([
      ["The quick brown fox jumps over the lazy dog", "A fast brown cat leaps over a lazy hound"],
    ]);
  });

  it("leaves two small mistakes two changes", () => {
    expect(
      changes(
        "The report was send to all member of the team.",
        "The report was sent to all members of the team.",
      ),
    ).toEqual([
      ["send", "sent"],
      ["member", "members"],
    ]);
  });

  it("doesn't join what stands in two sentences or paragraphs", () => {
    expect(changes("It ends now. We go.", "It ends today. They go.")).toEqual([
      ["now", "today"],
      ["We", "They"],
    ]);
    expect(changes("It ends now. We go.", "It ends today! They go.")).toEqual([
      ["now.", "today!"],
      ["We", "They"],
    ]);
    expect(changes("One\n\ntwo", "Eins\n\nzwei")).toEqual([
      ["One", "Eins"],
      ["two", "zwei"],
    ]);
  });

  it("leaves out the spaces around a change that both texts have", () => {
    expect(
      changes(
        "As you know, the gate of the park is going to be locked. Get in touch with Marta.",
        "The gate of the park will be locked. Tell Marta.",
      ),
    ).toEqual([
      ["As you know, the", "The"],
      ["is going to", "will"],
      ["Get in touch with", "Tell"],
    ]);
  });

  it("changes a time or a date as a whole, and no more than the number elsewhere", () => {
    expect(changes("Open from 7:00 today.", "Open from 7:30 today.")).toEqual([["7:00", "7:30"]]);
    expect(changes("It ends on 24/12/2026.", "It ends on 23/12/2026.")).toEqual([
      ["24/12/2026", "23/12/2026"],
    ]);
    expect(changes("Bring 12: we need them.", "Bring 14: we need them.")).toEqual([["12", "14"]]);
  });

  it("knows the words of a language without spaces", () => {
    expect(changes("我们明天去北京开会。", "我们后天去北京开会。", { locale: "zh" })).toEqual([
      ["明天", "后天"],
    ]);
    expect(changes("ฉันกินข้าวที่บ้าน", "ฉันกินขนมที่บ้าน", { locale: "th" })).toHaveLength(1);
  });

  it("keeps signs together that make one", () => {
    expect(changes("Well done 👩‍👩‍👧!", "Well done 👩‍👩‍👦!")).toEqual([["👩‍👩‍👧", "👩‍👩‍👦"]]);
    expect(changes("Cafe\u0301 open", "Café open")).toEqual([["Cafe\u0301", "Café"]]);
  });

  it("counts spaces and line breaks, to the letter", () => {
    expect(changes("One  two", "One two")).toEqual([["  ", " "]]);
    expect(changes("One two", "One\ntwo")).toEqual([[" ", "\n"]]);
    expect(changes("One\r\ntwo", "One\ntwo")).toEqual([["\r\n", "\n"]]);
    expect(changes("One\ntwo", "One\u2028two")).toEqual([["\n", "\u2028"]]);
    expect(changes("One.", "One.\n")).toEqual([["", "\n"]]);
  });

  it("changes whole sentences, each by itself", () => {
    const before = "I write about the flat. The tap drips. It is loud at night. Please call me.";
    const after =
      "I write about the flat. The kitchen tap drips. You hear it at night. Please call me.";
    expect(changes(before, after, { granularity: "sentence" })).toEqual([
      ["The tap drips. ", "The kitchen tap drips. "],
      ["It is loud at night. ", "You hear it at night. "],
    ]);
    // Three that became two: nobody can say which is which.
    expect(
      changes("One is. Two are. Three were. End.", "Ships sail. Birds fly. End.", {
        granularity: "sentence",
      }),
    ).toEqual([["One is. Two are. Three were. ", "Ships sail. Birds fly. "]]);
    expect(
      changes("The tap drips. End.", "Good morning! The tap drips a lot. End.", {
        granularity: "sentence",
      }),
    ).toEqual([
      ["", "Good morning! "],
      ["The tap drips. ", "The tap drips a lot. "],
    ]);
  });

  it("changes whole paragraphs", () => {
    expect(
      changes("One.\n\nThe tap drips.\n\nEnd.", "One.\n\nThe tap drips a lot.\n\nEnd.", {
        granularity: "paragraph",
      }),
    ).toEqual([["The tap drips.\n\n", "The tap drips a lot.\n\n"]]);
  });

  it("compares a very long text by paragraph", () => {
    const paragraph = "Seven words are in every line here. ".repeat(20).trim();
    const before = Array.from({ length: 200 }, (_, at) => `${at} ${paragraph}`).join("\n\n");
    const after = before.replace("100 Seven", "100 Eight").replace("180 Seven", "180 Eight");
    const all = changes(before, after);
    expect(all).toHaveLength(2);
    expect(all[0]?.[0]).toBe(`100 ${paragraph}\n\n`);
  });

  it("holds for any two texts", () => {
    let seed = 7;
    const random = (below: number) => {
      seed = (seed * 48271) % 2147483647;
      return seed % below;
    };
    const words = [
      "one",
      "two ",
      " ",
      "\n",
      "three",
      ". ",
      "four",
      "\n\n",
      ", ",
      "five",
      "二",
      "!",
    ];
    const text = () =>
      Array.from({ length: random(30) }, () => words[random(words.length)]).join("");
    for (let turn = 0; turn < 300; turn++) {
      const granularity = (["word", "sentence", "paragraph"] as const)[turn % 3];
      const [before, after] = [text(), text()];
      const all = diffProse(before, after, { granularity });
      expect(applyProse(before, all)).toBe(after);
      expect(applyProse(before, [])).toBe(before);
      // Any part of them leaves the others as they were.
      const some = all.filter((_, at) => at % 2 === 0);
      let at = 0;
      let expected = "";
      for (const change of all) {
        expected += before.slice(at, change.start);
        expected += some.includes(change) ? change.after : change.before;
        at = change.start + change.before.length;
      }
      expect(applyProse(before, some)).toBe(expected + before.slice(at));
    }
  });

  it("cuts words and sentences by itself in a browser that can't", () => {
    vi.stubGlobal("Intl", { ...Intl, Segmenter: undefined });
    expect(changes("The boat leaves at nine.", "The boat leaves at ten.")).toEqual([
      ["nine", "ten"],
    ]);
    expect(
      changes("One is. Two are! Three", "One is. Two were! Three", { granularity: "sentence" }),
    ).toEqual([["Two are! ", "Two were! "]]);
  });
});

describe("fitProse", () => {
  it("puts changes in order, and leaves out what doesn't fit the text", () => {
    const text = "One two three";
    const change = (start: number, before: string, after: string) => ({ start, before, after });
    const [first, last, wrong, over, far] = [
      change(0, "One", "Eins"),
      change(8, "three", "drei"),
      change(4, "tow", "zwei"),
      change(1, "ne two", "x"),
      change(99, "", "far"),
    ] as const;
    expect(fitProse(text, [last, wrong, over, far, first])).toEqual([first, last]);
    expect(applyProse(text, [first, last])).toBe("Eins two drei");
  });
});
