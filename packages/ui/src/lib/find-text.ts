/** A place in a text, as `text.slice(start, end)`. */
export interface TextRange {
  start: number;
  end: number;
  /** The word or phrase it was found for, as it was asked for. Of two that overlap, the first one's. */
  term: string;
}

export interface FindTextOptions {
  /** The language of the text, such as `"tr"`, where İ is the capital of i. Default: none in particular. */
  locale?: string | undefined;
  /** Finds "art" only as a word of its own, not in "party". Default `false`. */
  wholeWords?: boolean | undefined;
  /** Default `false`: "paris" finds "Paris". */
  matchCase?: boolean | undefined;
  /** Default `false`: "cafe" finds "café", and "café" finds "cafe". */
  matchAccents?: boolean | undefined;
  /**
   * What a query in one string is: `"any"` of its words, or one `"phrase"`. In a list of strings each
   * is a phrase. Default `"any"`.
   */
  terms?: "any" | "phrase" | undefined;
  /** Stops after so many places. Default 1000, so that one letter searched in a whole book doesn't hold up the page. */
  limit?: number | undefined;
}

/** Accents and vowel points: not the signs of Indic or Japanese scripts, which make another letter. */
const accents =
  "\\u0300-\\u036f\\u0483-\\u0489\\u0591-\\u05bd\\u05bf\\u05c1\\u05c2\\u05c4\\u05c5\\u05c7\\u0610-\\u061a\\u064b-\\u065f\\u0670\\u06d6-\\u06dc\\u06df-\\u06e4\\u06e7\\u06e8\\u06ea-\\u06ed\\u1ab0-\\u1aff\\u1dc0-\\u1dff\\u20d0-\\u20ff\\ufe20-\\ufe2f";
// eslint-disable-next-line -- the marks stand for themselves
const accent = new RegExp(`[${accents}]`, "g");
// eslint-disable-next-line -- the marks stand for themselves
const startsWithAccent = new RegExp(`^[${accents}]`);
/** The two marks that turn a kana into another: か is no part of が. */
const startsWithVoicing = /^[\u3099\u309a]/;
/**
 * What is folded at once: a run of plain letters that no accent follows, a run of space, or a sign with the
 * accents that follow it. An English text has a curly quote here and there, and goes by almost as fast as without.
 */
// eslint-disable-next-line -- the marks stand for themselves
const unit = new RegExp(`(?:[!-~]| (?!\\s))+(?![${accents}])|\\s+|[^][${accents}]*`, "gu");
/** Signs without a width: soft hyphens, joiners, marks of direction, variation selectors. */
const unseen = /[\u00ad\u061c\u200b-\u200f\u202a-\u202e\u2060-\u2064\u2066-\u2069]|[\ufe00-\ufe0f]/;

/** Letters with a stroke or in one piece, which Unicode doesn't take apart. */
const plainLetters: Readonly<Record<string, string>> = {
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
  Æ: "AE",
  Œ: "OE",
  Ø: "O",
  Đ: "D",
  Ł: "L",
  Ħ: "H",
  Ŧ: "T",
};
/** Second small forms of one letter. */
const smallForms: Readonly<Record<string, string>> = { ß: "ss", ς: "σ", ſ: "s" };
/** Phones write curly quotes and people type straight ones. */
const signs: Readonly<Record<string, string>> = {
  "‘": "'",
  "’": "'",
  ʼ: "'",
  "“": '"',
  "”": '"',
  "„": '"',
  "\u2010": "-",
  "\u2011": "-",
};

type Rules = Pick<FindTextOptions, "locale" | "matchCase" | "matchAccents">;

function foldUnit(piece: string, { locale, matchCase, matchAccents }: Rules): string {
  if (/^\s/.test(piece)) return " ";
  if (unseen.test(piece)) return "";
  const own = signs[piece];
  if (own) return own;
  let folded = piece;
  if (!matchCase) {
    // Without a language, not the computer's: a server and a browser have to find the same.
    folded = locale ? folded.toLocaleLowerCase(locale) : folded.toLowerCase();
    folded = smallForms[folded] ?? folded;
  }
  folded = folded.normalize("NFD");
  if (matchAccents) return folded;
  folded = folded.replace(accent, "");
  return plainLetters[folded] ?? folded;
}

interface Folded {
  text: string;
  /** Where in the original each unit of `text` begins and ends. Left out when nothing has moved. */
  places?: { starts: number[]; ends: number[] } | undefined;
}

/** Plain letters, digits and signs, and lines of them. */
const plain = /^[\n\x20-\x7e]*$/;

function fold(text: string, rules: Rules): Folded {
  if (plain.test(text) && !/\s\s/.test(text)) {
    const { locale, matchCase } = rules;
    const spaced = text.replaceAll("\n", " ");
    if (matchCase) return { text: spaced };
    return { text: locale ? spaced.toLocaleLowerCase(locale) : spaced.toLowerCase() };
  }
  let folded = "";
  const starts: number[] = [];
  const ends: number[] = [];
  for (const { 0: piece, index } of text.matchAll(unit)) {
    if (piece.length > 1 && plain.test(piece) && /\S/.test(piece)) {
      folded += fold(piece, rules).text;
      for (let i = 0; i < piece.length; i += 1) {
        starts.push(index + i);
        ends.push(index + i + 1);
      }
      continue;
    }
    const made = foldUnit(piece, rules);
    folded += made;
    for (let i = 0; i < made.length; i += 1) {
      starts.push(index);
      ends.push(index + piece.length);
    }
  }
  return { text: folded, places: { starts, ends } };
}

/** Kept, as making one takes longer than reading a paragraph with it, and a page has thousands of those. */
const segmenters = new Map<string, Intl.Segmenter>();

/** Firefox before 125 has none. There the places are right but for signs of several parts, which may be cut. */
function segmentsOf(text: string, locale: string | undefined, granularity: "grapheme" | "word") {
  if (typeof Intl.Segmenter !== "function") return undefined;
  const key = `${granularity} ${locale}`;
  const segmenter = segmenters.get(key) ?? new Intl.Segmenter(locale, { granularity });
  segmenters.set(key, segmenter);
  return segmenter.segment(text);
}

/**
 * Says where the sign or word around a place begins and ends. It keeps the last one, for the browser hands
 * over a copy at each question, and one can be as long as the text: base64 is a single word.
 */
function segmentAt(segments: Intl.Segments) {
  let segment = { start: 0, end: 0 };
  return (at: number) => {
    if (at < segment.start || at >= segment.end) {
      const found = segments.containing(at);
      segment = found
        ? { start: found.index, end: found.index + found.segment.length }
        : { start: at, end: at + 1 };
    }
    return segment;
  };
}

/** Moves a place outwards until it cuts nothing that people see as one sign: é, a flag, a family. */
function toWholeSigns(text: string, locale: string | undefined) {
  // In plain letters every one stands alone, and there is nothing to ask.
  const isPlain = plain.test(text);
  let signAt: ReturnType<typeof segmentAt> | undefined;
  return (start: number, end: number) => {
    // Asked for with the first place: most paragraphs of a long page have none.
    const signs = isPlain || signAt ? undefined : segmentsOf(text, locale, "grapheme");
    if (signs) signAt = segmentAt(signs);
    return signAt ? ([signAt(start).start, signAt(end - 1).end] as const) : ([start, end] as const);
  };
}

/** Says whether a place begins and ends where a word does. `\b` knows Latin letters only. */
function wordsOf(text: string, locale: string | undefined) {
  const words = segmentsOf(text, locale, "word");
  // Where a place ends the next word begins. So each end keeps a word of its own: with one for both,
  // a long word would be handed over twice for every place in it.
  const [atStart, atEnd] = words ? [segmentAt(words), segmentAt(words)] : [];
  const inWord = /[\p{L}\p{M}\p{N}_]{2}/u;
  const isEdge = (at: number, wordAt: typeof atStart) =>
    at === text.length ||
    (wordAt ? wordAt(at).start === at : !inWord.test(text.slice(at - 1, at + 1)));
  return {
    begins: (start: number) => isEdge(start, atStart),
    ends: (end: number) => isEdge(end, atEnd),
    /** Where the word around a place is over, as far as anybody can tell. */
    over: (start: number) => atStart?.(start).end ?? start + 1,
  };
}

/** The terms a query stands for, as typed. */
function termsOf(query: string | readonly string[], terms: "any" | "phrase"): string[] {
  const list = typeof query !== "string" ? query : terms === "any" ? query.split(/\s+/) : [query];
  return list.map((term) => term.trim());
}

/**
 * Finds words in a text the way people expect: in any case, with accents or without, and in every script.
 * The places are in order and never overlap, and none ends inside a letter with its accent or an emoji.
 * An empty query finds nothing.
 */
export function findText(
  text: string,
  query: string | readonly string[],
  {
    locale,
    wholeWords = false,
    matchCase = false,
    matchAccents = false,
    terms = "any",
    limit = 1000,
  }: FindTextOptions = {},
): TextRange[] {
  const rules = { locale, matchCase, matchAccents };
  const wanted = new Map<string, string>();
  for (const term of termsOf(query, terms)) {
    const folded = fold(term, rules).text;
    if (folded && !wanted.has(folded)) wanted.set(folded, term);
  }
  if (wanted.size === 0 || text === "") return [];

  const { text: folded, places } = fold(text, rules);
  const whole = toWholeSigns(text, locale);
  const words = wholeWords ? wordsOf(text, locale) : undefined;

  /** The next place of a term, from a position in the folded text on. */
  function next(needle: string, term: string, from: number) {
    let at = folded.indexOf(needle, from);
    while (at >= 0) {
      const after = at + needle.length;
      const rest = folded.slice(after, after + 1);
      let on = at + 1;
      // e finds no é when accents count, though é is an e with an accent after it here.
      if (!startsWithVoicing.test(rest) && !(matchAccents && startsWithAccent.test(rest))) {
        const [start, end] = whole(places?.starts[at] ?? at, places?.ends[after - 1] ?? after);
        if (!words || (words.begins(start) && words.ends(end)))
          return { needle, term, start, end, after };
        // From the middle of a word on to the next one: a long word has a place at each of its letters.
        if (!words.begins(start)) {
          const over = words.over(start);
          while (on < folded.length && (places?.starts[on] ?? on) < over) on += 1;
        }
      }
      at = folded.indexOf(needle, on);
    }
  }

  // Each term's next place, of which the first in the text is taken: so the limit holds for all of them
  // together, and a long text isn't searched to its end for nothing.
  const open = [...wanted].flatMap(([needle, term]) => next(needle, term, 0) ?? []);
  const found: TextRange[] = [];
  while (open.length > 0) {
    let first = 0;
    open.forEach((place, i) => {
      const best = open[first];
      if (!best) return;
      if (place.start < best.start || (place.start === best.start && place.end > best.end))
        first = i;
    });
    const place = open[first];
    if (!place) break;
    const { needle, term, start, end, after } = place;
    const last = found.at(-1);
    if (last && start < last.end) last.end = Math.max(last.end, end);
    else if (found.length >= limit) break;
    else found.push({ start, end, term });
    const following = next(needle, term, after);
    if (following) open[first] = following;
    else open.splice(first, 1);
  }
  return found;
}
