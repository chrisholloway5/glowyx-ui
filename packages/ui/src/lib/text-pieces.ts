/** What a text effect takes as children. The array is what JSX makes of `Hello {name}`. */
export type TextChildren = string | number | readonly (string | number)[];

export interface Word {
  text: string;
  /** The letters, or the whole word when it must not be cut. */
  letters: string[];
}

export interface TextPieces {
  /**
   * `true` when the words must stay plain inline text: right-to-left scripts, whose order an
   * inline block would break, and scripts without spaces, whose lines break inside a "word".
   */
  inline: boolean;
  /** Words and the whitespace between them, in order. Joined up, they are the text exactly. */
  parts: (string | Word)[];
}

// Fixed ranges, not \p{…} or Intl.Segmenter: those follow each engine's Unicode version, and
// the server and the browser have to agree on every piece. All of these are long assigned.
const marks = "\\u0300-\\u036f\\u0483-\\u0489\\u3099\\u309a\\uff9e\\uff9f";
// Latin, Greek, Cyrillic, punctuation, currency, Hangul, then kana, Han and full-width forms.
const cuttable =
  "!-~\\u00a0-\\u00ac\\u00ae-\\u02ff\\u0370-\\u0482\\u048a-\\u052f\\u1e00-\\u1fff\\u2010-\\u2027\\u202f-\\u205e\\u20a0-\\u20bf\\u2116\\u2122\\uac00-\\ud7a3" +
  "\\u3001-\\u3029\\u3030-\\u3098\\u309b-\\u30ff\\u3400-\\u4dbf\\u4e00-\\u9fef\\uff01-\\uff9d\\uffa0-\\uffee";
const cuttableWord = new RegExp(`^(?:[${cuttable}][${marks}]*)+$`);
const letter = new RegExp(`[^${marks}][${marks}]*`, "g");
const staysInline =
  // eslint-disable-next-line -- the marks stand for themselves
  /[\u0590-\u08ff\u0e00-\u109f\u1780-\u17ff\u1950-\u19ff\u1a20-\u1aaf\u200e\u200f\u202a-\u202e\u2066-\u2069\u3001-\u3029\u3030-\u30ff\u3400-\u4dbf\u4e00-\u9fff\ua980-\ua9df\uaa00-\uaadf\uf900-\ufaff\ufb1d-\ufdff\ufe70-\ufeff\uff01-\uffee\u{10800}-\u{10fff}\u{1e800}-\u{1efff}\u{20000}-\u{3ffff}]/u;
// U+3000 is the space that Japanese and Chinese set between phrases.
const space = /([ \t\n\r\f\u3000]+)/;
// Lines may break after a hyphen or dash between letters, so the word is cut there too.
const letters = "A-Za-z\\u00c0-\\u024f\\u0370-\\u052f";
const hyphen = new RegExp(`([${letters}][-\\u2010\\u2013\\u2014])(?=[${letters}])`);

export function textOf(children: TextChildren | undefined): string {
  return Array.isArray(children) ? children.join("") : String(children ?? "");
}

export function textPieces(text: string): TextPieces {
  const parts: (string | Word)[] = [];
  text.split(space).forEach((run, i) => {
    if (i % 2 === 1) parts.push(run);
    else {
      // split() with a group returns [before, "x-", between, "y-", after].
      const bits = run.split(hyphen);
      for (let b = 0; b < bits.length; b += 2) {
        const word = `${bits[b]}${bits[b + 1] ?? ""}`;
        if (word)
          parts.push({
            text: word,
            letters: cuttableWord.test(word) ? (word.match(letter) ?? [word]) : [word],
          });
      }
    }
  });
  return { inline: staysInline.test(text), parts };
}

/** Which pieces of a text come first. */
export type PieceOrder = "start" | "center" | "end" | "edges" | "scattered";

// The golden section. Its multiples, without their whole part, spread evenly between 0 and 1, and two
// that follow each other are never close. That holds for any number of pieces.
const share = (piece: number) => ((piece + 1) * 0.618033988749895) % 1;

/**
 * Each piece's place in the sequence, from 0 on. From the middle outwards and from both ends inwards
 * two pieces share a place. The number of pieces alone decides, so the server and the browser agree.
 */
export function orderOf(count: number, order: PieceOrder = "start"): number[] {
  const places = Array.from({ length: count }, (_, piece) => piece);
  const last = count - 1;
  if (order === "end") return places.map((piece) => last - piece);
  if (order === "edges") return places.map((piece) => Math.min(piece, last - piece));
  if (order === "center") return places.map((piece) => Math.floor(Math.abs(piece - last / 2)));
  if (order === "scattered") {
    const sequence = [...places].sort((a, b) => share(a) - share(b));
    for (const [place, piece] of sequence.entries()) places[piece] = place;
  }
  return places;
}

/** The place of a space in front of piece `next`. It comes with the later one of its neighbours. */
export function placeOfSpace(places: readonly number[], next: number): number {
  return Math.max(places[next - 1] ?? 0, places[next] ?? next);
}

/** Any right-to-left letter. */
export const rightToLeft =
  /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff\u{10800}-\u{10fff}\u{1e800}-\u{1efff}]/u;

/**
 * Letters, or whole words when any of the text runs right to left. For effects whose pieces each carry
 * a positioned mark, which the browser counts as a neutral character: between digits it would reverse
 * a number.
 */
export function cutInOrder(text: string): { ltr: boolean; pieces: string[] } {
  const ltr = !rightToLeft.test(text);
  const pieces = textPieces(text).parts.flatMap((part) =>
    typeof part === "string" ? [part] : ltr ? part.letters : [part.text],
  );
  return { ltr, pieces };
}
