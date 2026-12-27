import type { Passage } from "./types";

/** The longest passage, in letters. A longer paragraph is cut at the end of a sentence. */
const LONG = 700;

/** Cuts the text of a file into parts that an answer can point to: at its headings, and else at its blank lines. */
export function passagesOf(text: string): Passage[] {
  const passages: Passage[] = [];
  let heading = "";
  for (const block of text.replace(/\r\n?/g, "\n").split(/\n\s*\n/)) {
    let words = block.trim();
    const title = /^#{1,6}\s+(.+)(?:\n|$)/.exec(words);
    if (title) {
      heading = title[1]?.trim() ?? "";
      words = words.slice(title[0].length).trim();
    }
    while (words) {
      const cut = words.length > LONG ? words.lastIndexOf(". ", LONG) + 1 || LONG : words.length;
      passages.push({
        at: `part-${passages.length + 1}`,
        heading: heading || `Part ${passages.length + 1}`,
        text: words.slice(0, cut).trim(),
      });
      words = words.slice(cut).trim();
    }
  }
  return passages;
}

/** The words of a text that say something, in small letters and without their accents. */
export function wordsIn(text: string): string[] {
  const plain = text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  return (plain.match(/[\p{L}\p{N}]+/gu) ?? []).filter((word) => !common.has(word));
}

const common = new Set(
  (
    "a about after all also am an and any are as at be been before but by can could did do does for from get give go had has have " +
    "he her here him his how i if in into is it its just like make many may me more most much must my no not now of off on one " +
    "only or other our out over please same say shall she should so some such tell than that the their them then there these they " +
    "this those to too up us very was we well were what when where which while who why will with would you your"
  ).split(" "),
);
