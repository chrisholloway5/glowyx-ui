import { asciiDigits } from "./decimal-text.js";

/**
 * The shape of a text. In a pattern `0` takes a digit, `a` a letter and `*` either; a backslash makes
 * the next character stand for itself, as all others do; square brackets hold an end that may be
 * missing: "00/00/0000", "aa00 0000[ 0000]". End a pattern with one of the three, not with a
 * separator. A function gets the letters and digits typed so far and returns the pattern for them.
 * With `allow`, a letter or digit has to match that as well: `{ pattern: "**:**", allow: /[\da-f]/i }`.
 */
export type Mask = MaskPattern | { pattern: MaskPattern; allow: RegExp };

export type MaskPattern = string | ((raw: string) => string);

export interface MaskResult {
  /** What the field shows: "12/34". */
  text: string;
  /** The characters that fitted, without separators: "1234". */
  raw: string;
  /** Whether nothing is missing. A part in brackets may be, but not half of it. */
  complete: boolean;
  /** How many letters and digits fitted nowhere. */
  refused: number;
}

interface Token {
  char: string;
  /** Whether `char` is 0, a or * and takes what is typed. */
  slot: boolean;
  /** Whether a text may end before this. */
  end: boolean;
}

const alphanumeric = /[\p{L}\p{Nd}]/u;

/** One form for what looks the same: "é" typed in two parts, full-width letters, Arabic digits. */
const plain = (text: string) => [...asciiDigits(text.normalize("NFC"))];

const lettersAndDigits = (chars: readonly string[]) =>
  chars.filter((char) => alphanumeric.test(char)).join("");

function tokensOf(pattern: string): Token[] {
  const tokens: Token[] = [];
  let end = false;
  let escaped = false;
  for (const char of pattern) {
    if (!escaped && char === "\\") {
      escaped = true;
    } else if (!escaped && char === "[") {
      end = true;
    } else if (!escaped && char === "]") {
      end = false;
    } else {
      const slot = !escaped && /[0a*]/.test(char);
      tokens.push({ char, slot, end });
      // It is the first place in the brackets that may be missing.
      if (slot) end = false;
      escaped = false;
    }
  }
  return tokens;
}

function fits(slot: string, char: string, allow: RegExp | undefined): boolean {
  const kind = slot === "0" ? /\d/ : slot === "a" ? /\p{L}/u : alphanumeric;
  // `search` and not `test`, which goes on from the last match when the expression has a g.
  return kind.test(char) && (!allow || char.search(allow) >= 0);
}

/**
 * How many of `chars` from `from` on are the literal letters or digits before the next slot, such as
 * the 49 in "+49 000 000". Only when a separator sets them off: in "491234" they were typed.
 */
function literalLength(literal: string, chars: readonly string[], from: number): number {
  const word = lettersAndDigits([...literal]);
  if (!word) return 0;
  let start = from;
  while (start < chars.length && !alphanumeric.test(chars[start] as string)) start++;
  const length = [...word].length;
  if (chars.slice(start, start + length).join("") !== word) return 0;
  const next = chars[start + length];
  const apart = start > from || next === undefined || !alphanumeric.test(next);
  return apart || word === literal ? start + length - from : 0;
}

function fit(pattern: string, allow: RegExp | undefined, chars: readonly string[], shown: boolean) {
  const tokens = tokensOf(pattern);
  let [text, raw, literal] = ["", "", ""];
  let [refused, next, position] = [0, 0, 0];
  /** Collects the separators up to the next slot. They are written once a character follows them. */
  const advance = () => {
    literal = "";
    while (next < tokens.length && !tokens[next]?.slot) literal += tokens[next++]?.char;
    if (shown) position += literalLength(literal, chars, position);
  };
  advance();
  while (position < chars.length) {
    const char = chars[position++] as string;
    if (!alphanumeric.test(char)) continue;
    const token = tokens[next];
    if (token && fits(token.char, char, allow)) {
      text += literal + char;
      raw += char;
      next++;
      advance();
    } else {
      refused++;
    }
  }
  const missing = tokens[next];
  return { text, raw, complete: !missing || missing.end, refused };
}

function read(mask: Mask, value: string, shown: boolean): MaskResult & { pattern: string } {
  const { pattern, allow } = typeof mask === "object" ? mask : { pattern: mask, allow: undefined };
  const chars = plain(value);
  if (typeof pattern === "string") return { ...fit(pattern, allow, chars, shown), pattern };
  const first = pattern(lettersAndDigits(chars));
  const result = fit(first, allow, chars, shown);
  // What was refused may have misled the function.
  const second = pattern(result.raw);
  return second === first
    ? { ...result, pattern: first }
    : { ...fit(second, allow, chars, shown), pattern: second };
}

/**
 * Fits raw characters into a mask. A separator appears with the character after it and not before,
 * so that Backspace never meets one that comes straight back. For a text that a masked field shows,
 * or that was pasted into it, take `unmask` first.
 */
export function applyMask(mask: Mask, raw: string): MaskResult {
  // eslint-disable-next-line -- it is only kept out of the rest
  const { pattern: _, ...result } = read(mask, raw, false);
  return result;
}

/** The raw characters of a text that was typed, edited or pasted, whatever separators it has. */
export function unmask(mask: Mask, text: string): string {
  return read(mask, text, true).raw;
}

/** Whether raw characters fill the mask, with none too many: the check before a value is sent. */
export function isMaskComplete(mask: Mask, raw: string): boolean {
  const { complete, refused } = applyMask(mask, raw);
  return complete && refused === 0;
}

/**
 * Where the caret belongs in a masked text: after its `count`-th raw character, or before the first.
 * Count them before the change with `unmask(mask, text.slice(0, caret)).length`. Pass the mask when
 * it has letters or digits of its own, such as "+49 000 000".
 */
export function caretAfter(text: string, count: number, mask?: Mask): number {
  const tokens = mask && tokensOf(read(mask, text, true).pattern);
  let position = 0;
  let passed = 0;
  let index = 0;
  for (const char of text) {
    const isRaw = tokens ? (tokens[index]?.slot ?? true) : alphanumeric.test(char);
    if (isRaw) {
      if (count <= 0) return position;
      passed += char.length;
      if (passed >= count) return position + char.length;
    }
    position += char.length;
    index++;
  }
  return position;
}

// The lengths in the IBAN registry. A country that isn't here may use up to 34.
const ibanLengths =
  "AD24AE23AL28AT20AZ28BA20BE16BG22BH22BI27BR29BY28CH21CR22CY28CZ24DE22DJ27DK18DO28EE20EG29ES24FI18FK18FO18FR27GB22GE22GI23GL18GR27GT28HN28HR21HU28IE22IL23IQ23IS26IT27JO30KW30KZ20LB28LC32LI21LT20LU20LV21LY25MC27MD24ME22MK19MN20MR27MT31MU30NI28NL18NO15OM23PK24PL28PS29PT25QA29RO24RS22RU33SA24SC31SD18SE24SI19SK24SM27SO23ST25SV28TL23TN24TR26UA29VA22VG24XK20YE30";

function iban(raw: string): string {
  const at = ibanLengths.indexOf(raw.slice(0, 2).toUpperCase());
  const known = raw.length >= 2 && at >= 0 && at % 4 === 0;
  const length = known ? Number(ibanLengths.slice(at + 2, at + 4)) : 34;
  let pattern = "aa00";
  for (let place = 4; place < length; place++) {
    const slot = place % 4 === 0 ? " *" : "*";
    // The shortest there is has 15.
    pattern += known || place < 15 ? slot : `[${slot}]`;
  }
  return pattern;
}

function creditCardSpacing(raw: string): string {
  if (/^3[47]/.test(raw)) return "0000 000000 00000";
  if (/^3(?:[689]|0[0-5])/.test(raw)) return "0000 000000 0000";
  return "0000 0000 0000 0000[ 000]";
}

/** Masks for what everybody writes in one way. They know the shape, not whether the number exists. */
export const masks = {
  /** In fours, as long as its country has it. */
  iban: { pattern: iban, allow: /[\da-z]/i },
  /** Ten characters or thirteen. Where the other hyphens go depends on the publisher. */
  isbn: {
    pattern: (raw: string) => (/^97[89]/.test(raw) ? "000-000000*[000]" : "000000000*"),
    allow: /[\dx]/i,
  },
  macAddress: { pattern: "**:**:**:**:**:**", allow: /[\da-f]/i },
  /** As it is printed on the card: American Express 4-6-5, Diners Club 4-6-4, others in fours. */
  creditCardSpacing,
  /** Three digits or six, or four or eight with opacity. */
  hexColor: { pattern: "#***[*][**][**]", allow: /[\da-f]/i },
} as const satisfies Readonly<Record<string, Mask>>;
