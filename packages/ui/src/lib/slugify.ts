export interface SlugifyOptions {
  /** What stands between two words. Default `"-"`. */
  separator?: string | undefined;
  /**
   * The language of the text, for what its people write without their own letters: ä is "ae" in
   * German, å is "aa" in Danish. Left out, both are "a".
   */
  locale?: Intl.LocalesArgument | undefined;
  /** The most characters. It is cut at the end of a word, if one ends in the last third. */
  maxLength?: number | undefined;
  /** Signs that stay, asked for one at a time: `/[.]/` leaves "1.2.3" as it is. */
  keep?: RegExp | undefined;
  /** Words for signs, such as `{ "&": "and" }`, or letters for letters. */
  replace?: Readonly<Record<string, string>> | undefined;
}

/** Latin letters in one piece, which Unicode doesn't take apart. */
const inOnePiece: Readonly<Record<string, string>> = {
  ß: "ss",
  æ: "ae",
  œ: "oe",
  ø: "o",
  đ: "d",
  ð: "d",
  ł: "l",
  ħ: "h",
  ŧ: "t",
  þ: "th",
  ı: "i",
  ŋ: "ng",
  ə: "e",
};
const german = { ä: "ae", ö: "oe", ü: "ue" };
const danish = { å: "aa", ø: "oe", ä: "ae", ö: "oe" };
const byLanguage: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  de: german,
  da: danish,
  nb: danish,
  nn: danish,
  no: danish,
};
/** Here an apostrophe stands for the end of a word: "l'été" is two. */
const splitsWords = /^(?:fr|it|ca|oc)$/;

const apostrophes = /['’‘ʼ`´]/g;
/** Signs that aren't read, and marks without a width. */
const silent = /[™℠®©\p{Cf}]/gu;

/** `text` without the signs of `pattern`, but for those to keep. */
const without = (text: string, pattern: RegExp, keeps: (sign: string) => boolean, by = "") =>
  text.replace(pattern, (sign) => (keeps(sign) ? sign : by));

function putWords(text: string, words: Readonly<Record<string, string>>): string {
  const pairs = Object.entries(words)
    .map(([sign, word]) => [sign.normalize("NFC").toLowerCase(), word] as const)
    .filter(([sign]) => sign !== "")
    // "C++" before "+".
    .sort(([a], [b]) => b.length - a.length);
  if (pairs.length === 0) return text;
  const signs = pairs.map(([sign]) => sign.replace(/[\\^$.*+?()[\]{}|/-]/g, "\\$&"));
  return text.replace(new RegExp(signs.join("|"), "g"), (found) => {
    const word = pairs.find(([sign]) => sign === found)?.[1] ?? found;
    // "R&D" has three words then. A letter for a letter stays in its word.
    return word === "" || /\p{L}/u.test(found) ? word : ` ${word} `;
  });
}

/** The first characters of a word, and no letter without the marks that belong to it. */
function cutWord(word: string, length: number): string {
  const signs = [...word];
  let end = Math.max(0, Math.floor(length));
  while (end > 0 && end < signs.length && /\p{M}/u.test(signs[end] as string)) end -= 1;
  return signs.slice(0, end).join("");
}

const lengthOf = (text: string) => [...text].length;

/**
 * Makes the part of a web address from a title: "Über uns!" is "uber-uns", and "ueber-uns" in German.
 * Letters of other scripts stay, as addresses may hold them. A text of signs only gives "", and you
 * say what stands there then. A slug gives itself.
 */
export function slugify(
  text: string,
  { separator = "-", locale, maxLength, keep, replace }: SlugifyOptions = {},
): string {
  const tag = String((Array.isArray(locale) ? locale[0] : locale) ?? "");
  const language = (tag.toLowerCase().split(/[-_]/)[0] ?? "") as string;
  const letters = { ...inOnePiece, ...byLanguage[language] };
  // With g or y an expression remembers where it was.
  const kept = keep && new RegExp(keep.source, keep.flags.replace(/[gy]/g, ""));
  const keeps = (sign: string) => kept?.test(sign) === true;

  let plain = text.normalize("NFC").toLowerCase();
  if (replace) plain = putWords(plain, replace);
  plain = without(plain, apostrophes, keeps, splitsWords.test(language) ? " " : "");
  plain = without(plain, silent, keeps)
    // Full-width letters, ligatures and raised numbers as ordinary ones.
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\p{Script=Latin}/gu, (letter) => letters[letter] ?? letter)
    .normalize("NFD")
    // Accents go from Latin letters. In other scripts a mark makes another letter: й is no и.
    .replace(/(\P{M})\p{M}+/gu, (whole, base: string) =>
      /\p{L}/u.test(base) && !/\p{Script=Latin}/u.test(base) ? whole : base,
    )
    .replace(/^\p{M}+/u, "")
    .normalize("NFC");
  // Again: a letter such as ŉ brings one along.
  plain = without(plain, apostrophes, keeps);

  const words = [...plain]
    .map((sign) => (/[\p{L}\p{M}\p{N}]/u.test(sign) || keeps(sign) ? sign : " "))
    .join("")
    .split(" ")
    .filter(Boolean);
  if (maxLength === undefined) return words.join(separator);

  let slug = "";
  for (const word of words) {
    const begun = slug && slug + separator;
    if (lengthOf(begun + word) <= maxLength) {
      slug = begun + word;
      continue;
    }
    if (lengthOf(slug) * 3 < maxLength * 2) {
      const part = cutWord(word, maxLength - lengthOf(begun));
      if (part) slug = begun + part;
    }
    break;
  }
  return slug;
}
