import { type Address, type AddressField, addressFormat, addressLines } from "./address-formats.js";
import { countryName } from "./region-data.js";

/** What a difference is about. The three lines of a street count as one part. */
export type AddressPart = Exclude<AddressField, "line2" | "line3"> | "houseNumber";

export interface AddressDifference {
  part: AddressPart;
  /** The words that only the typed address has, or "". */
  entered: string;
  /** The words that only the suggested one has, or "". */
  suggested: string;
}

/** A line of an address in pieces. The marked ones aren't in the other address. */
export type AddressLine = { text: string; marked: boolean }[];

export interface AddressComparison {
  /** The weightiest first: a postcode or a house number leads a parcel astray. */
  differences: AddressDifference[];
  entered: AddressLine[];
  suggested: AddressLine[];
}

export interface CompareAddressesOptions {
  /** The country it is sent from, whose name is left out. */
  from?: string | undefined;
  locale?: Intl.LocalesArgument | undefined;
  /** Says of two texts that differ that it doesn't matter. */
  ignore?: ((entered: string, suggested: string) => boolean) | undefined;
}

/** Words that people and the post write in two ways, and what both become here. */
const short: Readonly<Record<string, string>> = Object.fromEntries(
  [
    "street saint sankt sint st",
    "strasse straat str",
    "road rd",
    "avenue avenida ave av",
    "boulevard blvd bd",
    "drive dr",
    "lane ln",
    "court ct",
    "square sq",
    "place platz plaza pl",
    "terrace ter terr",
    "highway hwy",
    "parkway pkwy",
    "circle cir",
    "crescent cres",
    "close cl",
    "gardens gdns",
    "mount mt",
    "fort ft",
    "apartment apt",
    "suite ste",
    "floor fl",
    "building bldg",
    "number numero nummer no nr",
    "calle c",
    "north n",
    "south s",
    "east e",
    "west w",
    "northeast ne",
    "northwest nw",
    "southeast se",
    "southwest sw",
  ].flatMap((line) => {
    const words = line.split(" ");
    const last = words.at(-1) as string;
    return words.map((word) => [word, last]);
  }),
);

interface Word {
  start: number;
  end: number;
  /** Two words with a key in common are the same: "Müller" is "Muller" and "Mueller". */
  keys: string[];
  isNumber: boolean;
}

function keysOf(text: string): string[] {
  const lower = text
    .toLowerCase()
    .replace(/['’.]/g, "")
    .replace(/ß/g, "ss")
    .replace(/ø/g, "o")
    .replace(/æ/g, "ae")
    .replace(/ł/g, "l");
  const bare = (word: string) => {
    const plain = word.normalize("NFD").replace(/\p{M}/gu, "").replace(/\s/g, "");
    const known = Object.hasOwn(short, plain) ? short[plain] : undefined;
    return known ?? plain.replace(/(?:strasse|straat)$/, "str");
  };
  const composed = lower.normalize("NFC");
  return [bare(composed), bare(composed.replace(/[äöü]/g, (letter) => `${bare(letter)}e`))];
}

/** A number with what belongs to it, as 12a, 3/21 or 10-12, or a word. "10 A" is one number. */
const wordPattern =
  /\p{N}+ \p{L}(?![\p{L}\p{M}\p{N}'’.])|\p{N}[\p{L}\p{M}\p{N}/-]*|[\p{L}\p{M}'’.]+/gu;

const wordsOf = (text: string): Word[] =>
  Array.from(text.matchAll(wordPattern), (match) => ({
    start: match.index,
    end: match.index + match[0].length,
    keys: keysOf(match[0]),
    isNumber: /^\p{N}/u.test(match[0]),
  })).filter(({ keys }) => keys[0]);

const isSame = (a: Word, b: Word) => a.keys.some((key) => b.keys.includes(key));

/** The words of each that the other doesn't have, in the same order. */
function onlyIn(a: Word[], b: Word[]): [Word[], Word[]] {
  // "Kasteel straat" is "Kasteelstraat", but 1 and 23 are not 12 and 3.
  const numbers = (words: Word[]) =>
    words.flatMap(({ isNumber, keys }) => (isNumber ? keys[0] : [])).join(" ");
  const whole = (words: Word[], key: 0 | 1) =>
    keysOf(words.map(({ keys }) => keys[key]).join(""))[0];
  if (numbers(a) === numbers(b)) {
    for (const key of [0, 1] as const) if (whole(a, key) === whole(b, key)) return [[], []];
  }

  // How many words the ends from here on have in common.
  const common = Array.from({ length: a.length + 1 }, () =>
    new Array<number>(b.length + 1).fill(0),
  );
  const at = (i: number, j: number) => common[i]?.[j] ?? 0;
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      (common[i] as number[])[j] = isSame(a[i] as Word, b[j] as Word)
        ? at(i + 1, j + 1) + 1
        : Math.max(at(i + 1, j), at(i, j + 1));
    }
  }
  const left: Word[] = [];
  const right: Word[] = [];
  let [i, j] = [0, 0];
  while (i < a.length || j < b.length) {
    const [one, other] = [a[i], b[j]];
    if (one && other && isSame(one, other)) {
      i++;
      j++;
    } else if (one && (!other || at(i + 1, j) >= at(i, j + 1))) {
      left.push(one);
      i++;
    } else if (other) {
      right.push(other);
      j++;
    }
  }

  // "12 High Street" is "High Street 12". With two numbers, their places tell the house from the flat.
  const count = (words: Word[]) => words.filter(({ isNumber }) => isNumber).length;
  const mayMove = count(a) < 2 && count(b) < 2;
  const kept = left.filter((word) => {
    const found = right.findIndex((other) => isSame(word, other) && (mayMove || !word.isNumber));
    if (found >= 0) right.splice(found, 1);
    return found < 0;
  });
  return [kept, right];
}

const streetLines = ["line1", "line2", "line3"] as const;

const clean = (text: string | undefined) => (text ?? "").replace(/\s+/g, " ").trim();

/** Around what is marked, while addressLines puts the parts in order: no address has these letters. */
const [open, close] = ["\uE000", "\uE001"];

/** Marks the words, and what stands between two of them that follow each other. */
function mark(text: string, words: Word[], all: Word[]): string {
  let marked = "";
  let from = 0;
  for (const word of words) {
    const before = all[all.indexOf(word) - 1];
    const joins = before !== undefined && words.includes(before);
    marked += text.slice(from, word.start);
    marked = joins ? marked.replace(new RegExp(`${close}([^${close}]*)$`), "$1") : marked + open;
    marked += text.slice(word.start, word.end) + close;
    from = word.end;
  }
  return marked + text.slice(from);
}

const textOf = (marked: string) =>
  Array.from(marked.matchAll(new RegExp(`${open}([^${close}]*)${close}`, "g")), ([, text]) => text);

const postcodeOf = (address: Address) => {
  const bare = clean(address.postalCode).replace(/[\s-]/g, "").toUpperCase();
  // The post adds four digits to an American ZIP code, which nobody has to know.
  return address.country.trim().toUpperCase() === "US" ? bare.slice(0, 5) : bare;
};

const eastAsian = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;

/** A region as addressLines shows it, whether the address has its code or its name. */
function regionOf({ country, region, line1, city, district }: Address): string {
  const typed = clean(region);
  const { regions, regionAs } = addressFormat(country);
  const found = regions?.find(({ code, name, localName }) =>
    [code, name, localName].some((text) => text?.toLowerCase() === typed.toLowerCase()),
  );
  if (!found) return typed;
  if (regionAs !== "name") return found.code;
  const isLocal = eastAsian.test([line1, city, district, typed].join(""));
  return (isLocal && found.localName) || found.name;
}

/** Parts that are one thing: they are the same or they aren't, and no word of them is marked alone. */
const wholeParts: Partial<Record<AddressField, (address: Address) => string>> = {
  postalCode: postcodeOf,
  region: (address) => keysOf(regionOf(address))[0] ?? "",
};

const toPieces = (line: string): AddressLine =>
  line
    .split(new RegExp(`(${open}[^${close}]*${close})`))
    .filter(Boolean)
    .map((text) =>
      text.startsWith(open) ? { text: text.slice(1, -1), marked: true } : { text, marked: false },
    );

const weight: readonly AddressPart[] = ["postalCode", "houseNumber", "country"];

/**
 * What differs between an address that somebody typed and one that the post knows. Capitals, accents,
 * spaces and "St." for "Street" are no difference.
 */
export function compareAddresses(
  entered: Address,
  suggested: Address,
  { from, locale, ignore }: CompareAddressesOptions = {},
): AddressComparison {
  const differences: AddressDifference[] = [];
  const [one, other] = [{ ...entered }, { ...suggested }];
  const code = (address: Address) => address.country.trim().toUpperCase();
  const isAbroad = code(entered) !== code(suggested);

  const note = (part: AddressPart, a: string, b: string): boolean => {
    if (ignore?.(a, b)) return false;
    differences.push({ part, entered: a, suggested: b });
    return true;
  };

  // A part that the country's mail has no use for isn't shown, so nobody could see what differs.
  const shown = addressFormat(entered.country, "latin").lines.flat();
  for (const field of ["name", "company", "district", "city", "region", "postalCode"] as const) {
    if (!shown.includes(field)) continue;
    let [a, b] = [clean(entered[field]), clean(suggested[field])];
    // The post seldom knows who lives there.
    if ((field === "name" || field === "company") && !(a && b)) continue;
    if (field === "region") [a, b] = [regionOf(entered), regionOf(suggested)];
    const read = wholeParts[field];
    if (read) {
      if (read(entered) === read(suggested) || !note(field, a, b)) continue;
      if (a) one[field] = open + a + close;
      if (b) other[field] = open + b + close;
      continue;
    }
    const [left, right] = [wordsOf(a), wordsOf(b)];
    const [onlyLeft, onlyRight] = onlyIn(left, right);
    if (onlyLeft.length + onlyRight.length === 0 || !note(field, a, b)) continue;
    one[field] = mark(a, onlyLeft, left);
    other[field] = mark(b, onlyRight, right);
  }

  // One text, because one writes "Flat 3" on the second line and the other before the street.
  const street = (address: Address) => streetLines.map((line) => clean(address[line])).join("\n");
  const [a, b] = [street(entered), street(suggested)];
  const [left, right] = [wordsOf(a), wordsOf(b)];
  const [onlyLeft, onlyRight] = onlyIn(left, right);
  if (onlyLeft.length + onlyRight.length > 0) {
    const [markedA, markedB] = [mark(a, onlyLeft, left), mark(b, onlyRight, right)];
    const words = (marked: string) => textOf(marked).join(" ").replace(/\n/g, " ");
    const isHouse =
      onlyLeft.length === 1 &&
      onlyRight.length === 1 &&
      [...onlyLeft, ...onlyRight].every((word) => word.isNumber);
    if (note(isHouse ? "houseNumber" : "line1", words(markedA), words(markedB))) {
      // A mark that runs over a line's end goes on in the next one.
      const lines = (marked: string) => {
        let isOpen = false;
        return marked.split("\n").map((line) => {
          const begin = isOpen ? open : "";
          isOpen =
            line.lastIndexOf(open) > line.lastIndexOf(close) || (isOpen && !line.includes(close));
          return begin + line + (isOpen ? close : "");
        });
      };
      const [linesA, linesB] = [lines(markedA), lines(markedB)];
      streetLines.forEach((line, i) => {
        one[line] = linesA[i];
        other[line] = linesB[i];
      });
    }
  }

  let markCountry = false;
  if (isAbroad) {
    const [a, b] = [countryName(code(entered), locale), countryName(code(suggested), locale)];
    markCountry = note("country", a, b);
  }

  const draw = (address: Address): AddressLine[] => {
    // Where the countries differ, both have to be there to see it.
    const lines = addressLines(address, { from: isAbroad ? undefined : from, locale }).map(
      toPieces,
    );
    const last = lines.at(-1);
    if (markCountry && last) for (const piece of last) piece.marked = true;
    return lines;
  };

  const place = (part: AddressPart) => weight.indexOf(part) + 1 || weight.length + 1;
  return {
    differences: differences.sort((x, y) => place(x.part) - place(y.part)),
    entered: draw(one),
    suggested: draw(other),
  };
}
