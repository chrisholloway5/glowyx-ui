/**
 * How well what somebody typed fits a name. The galleries' filters and the search dialog both ask
 * here, so they agree on what fits and in which order.
 */

/** Words that say nothing about which page is meant. They count only when nothing else was typed. */
const FILLERS = new Set(
  "a an the of for to in on with and or how do i add use using make my component components react ui glowyx".split(
    " ",
  ),
);

const PLAIN = /^[\p{ASCII}]*$/u;

/** Lower case, without accents, American, and in words with one space between them. */
export function normalise(text: string): string {
  const letters = PLAIN.test(text) ? text : text.normalize("NFD").replace(/\p{M}/gu, "");
  return letters
    .toLowerCase()
    .replace(/['’]/g, "")
    .replaceAll("colour", "color")
    .replace(/\bgrey/g, "gray")
    .replace(/\bcentre/g, "center")
    .replace(/\blicence/g, "license")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

const squash = (text: string) => text.replaceAll(" ", "");

/** "boxes" as "box", "tables" as "table". Short words stay: "css", "ios". */
const singular = (word: string) =>
  word.length > 3 ? word.replace(/(x|ss|sh|ch)es$/, "$1").replace(/([^s])s$/, "$1") : word;

const singulars = (text: string) => text.split(" ").map(singular).join(" ");

const withoutFillers = (text: string) =>
  text
    .split(" ")
    .filter((word) => !FILLERS.has(word))
    .join(" ");

/** Whether one word is the other with one letter missed, added or wrong, or two swapped. */
export function oneSlip(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let start = 0;
  while (start < a.length && a[start] === b[start]) start += 1;
  if (start === a.length && start === b.length) return true;
  let end = 0;
  const shorter = Math.min(a.length, b.length) - start;
  while (end < shorter && a[a.length - 1 - end] === b[b.length - 1 - end]) end += 1;
  const left = a.length - start - end;
  const right = b.length - start - end;
  if (left <= 1 && right <= 1) return true;
  return (
    left === 2 && right === 2 && a[start] === b[start + 1] && a[start + 1] === b[start] // swapped
  );
}

/** A name, made ready once so that a keystroke only compares. */
export interface Name {
  text: string;
  squashed: string;
  /** In the singular. */
  one: string;
}

export const nameOf = (text: string): Name => ({
  text,
  squashed: squash(text),
  one: squash(singulars(text)),
});

/** What was typed, made ready in the same way. */
export interface Ask extends Name {
  words: readonly string[];
  /** The words in the singular: a name's word that begins with one fits it. */
  stems: readonly string[];
  /** The same without the words that say nothing, when it has some and others. */
  bare?: Ask;
}

function askFrom(text: string): Ask {
  const words = text.split(" ");
  return { ...nameOf(text), words, stems: words.map(singular) };
}

/** `undefined` when there is no letter in it. */
export function askOf(query: string): Ask | undefined {
  const text = normalise(query);
  if (!text) return;
  const bare = withoutFillers(text);
  return { ...askFrom(text), ...(bare && bare !== text && { bare: askFrom(bare) }) };
}

/** In the plural, where one was typed, or the other way round. */
const OTHER_FORM = 0.98;

/**
 * How well it fits, from 0 to 1. A whole name is best, then a whole word of it, its beginning, the
 * beginning of a later word, and every word somewhere in it.
 */
export function fit({ text, squashed, one }: Name, ask: Ask): number {
  if (squashed === ask.squashed) return 1;
  // Less than what a name loses by its place, so that the same name further on comes first.
  if (one === ask.one) return OTHER_FORM;
  const spaced = ` ${text} `;
  if (spaced.startsWith(` ${ask.text} `)) return 0.935;
  if (spaced.includes(` ${ask.text} `)) return 0.93;
  if (squashed.startsWith(ask.squashed)) {
    return 0.87 + 0.05 * (ask.squashed.length / squashed.length);
  }
  if (spaced.includes(` ${ask.text}`)) return 0.8;
  if (ask.stems.length > 1 && ask.stems.every((stem) => spaced.includes(` ${stem}`))) return 0.75;
  return 0;
}

/** From this many letters on, a slip can be told from another word. */
const SLIP_FROM = 5;

/** The same with one slip in it, also while the rest is still to be typed. */
function fitWithSlip({ text }: Name, ask: Ask): number {
  if (oneSlip(ask.text, text)) return 0.7;
  if (text.split(" ").some((word) => oneSlip(ask.text, word))) return 0.6;
  if (text.length > ask.text.length && oneSlip(ask.text, text.slice(0, ask.text.length))) {
    return 0.55;
  }
  return 0;
}

/** The title of a page and its other names. */
export interface Names {
  /** The title first, each with its place. A name with small words stands twice, once without them. */
  list: readonly (Name & { at: number; bare: boolean })[];
  /** All of it with a space before each word: whether a word begins somewhere is one look. */
  all: string;
}

/** "useInView" as "use In View". */
export const spacedOut = (name: string) =>
  name.replace(/([\p{Ll}\p{N}])(\p{Lu})/gu, "$1 $2").replace(/(\p{Lu})(\p{Lu}\p{Ll})/gu, "$1 $2");

export function namesOf(title: string, others: readonly string[]): Names {
  const list = [title, ...others].flatMap((given, at) => {
    const text = normalise(given);
    if (!text) return [];
    const parts = at === 0 ? normalise(spacedOut(given)) : text;
    const bare = withoutFillers(parts);
    return [
      { ...nameOf(text), at, bare: false },
      ...(parts === text ? [] : [{ ...nameOf(parts), at, bare: false }]),
      ...(bare && bare !== parts ? [{ ...nameOf(bare), at, bare: true }] : []),
    ];
  });
  const all = list.map(({ text, squashed }) => (text === squashed ? text : `${text} ${squashed}`));
  return { list, all: ` ${all.join(" ")} ` };
}

/** Whether each word begins a word of the text, or all of them together do. */
export const beginsIn = (all: string, { stems, squashed, one }: Ask): boolean =>
  stems.every((stem) => all.includes(` ${stem}`)) ||
  all.includes(` ${squashed}`) ||
  all.includes(` ${one}`);

/**
 * Which of many texts a word begins somewhere in, without reading them: their words stand in order,
 * each with the numbers of its texts. A keystroke then looks at a few texts and not at thousands.
 */
export class WordIndex {
  /** In order, once somebody has asked for one. */
  #words: readonly string[] | undefined;
  readonly #texts = new Map<string, number[]>();
  #size = 0;

  /** Each text as `Names.all` is: normalised, with a space on either side of a word. */
  constructor(texts: readonly string[] = []) {
    this.add(texts);
  }

  /** More texts, which are numbered from the last one on. */
  add(texts: readonly string[]): void {
    for (const text of texts) {
      for (const word of new Set(text.split(" "))) {
        if (!word) continue;
        const known = this.#texts.get(word);
        if (known) known.push(this.#size);
        else this.#texts.set(word, [this.#size]);
      }
      this.#size += 1;
    }
    this.#words = undefined;
  }

  /** The texts with a word that starts like this. */
  begins(start: string): Set<number> {
    this.#words ??= [...this.#texts.keys()].sort();
    const words = this.#words;
    let from = 0;
    for (let to = words.length; from < to; ) {
      const middle = (from + to) >> 1;
      if ((words[middle] as string) < start) from = middle + 1;
      else to = middle;
    }
    const texts = new Set<number>();
    for (let at = from; words[at]?.startsWith(start); at += 1) {
      for (const text of this.#texts.get(words[at] as string) as readonly number[]) texts.add(text);
    }
    return texts;
  }

  /** The texts for which `beginsIn` holds. */
  find({ stems, squashed, one }: Ask): Set<number> {
    const [first, ...others] = stems.map((stem) => this.begins(stem));
    const texts = new Set(first);
    for (const each of others) for (const text of texts) if (!each.has(text)) texts.delete(text);
    if (stems.length > 1) for (const text of this.begins(squashed)) texts.add(text);
    for (const text of this.begins(one)) texts.add(text);
    return texts;
  }
}

export interface NameScore {
  /** From 40 to 100. */
  score: number;
  /** Which name fits: 0 is the title. `undefined` when it took several. */
  at: number | undefined;
}

const TITLE = 100;
const OTHER = 95;
const OTHER_PART = 75;
const SEVERAL = 40;
/** A name that fits only without the small words is worth less: "sign in" is Log in before Signature. */
const WITHOUT_FILLERS = 2;
/** So many names are worth less, one after the other. */
const PLACES = 10;

function best(names: Names, ask: Ask, bare: boolean, by: typeof fit): NameScore | undefined {
  let found: NameScore | undefined;
  for (const name of names.list) {
    if (name.bare && !bare) continue;
    const how = by(name, ask);
    if (how === 0) continue;
    const place = Math.min(name.at, PLACES);
    let score = TITLE * how;
    if (name.at > 0)
      score = how >= OTHER_FORM ? OTHER * how - place + 1 : OTHER_PART * how - place / 2;
    if (!found || score > found.score) found = { score, at: name.at };
  }
  return found;
}

const better = (a: NameScore | undefined, b: NameScore | undefined) =>
  !a || (b && b.score > a.score) ? b : a;

/** A list of names, ready to be searched. */
export class NameList {
  readonly #names: Names[] = [];
  readonly words = new WordIndex();

  constructor(names: readonly Names[] = []) {
    this.add(names);
  }

  add(names: readonly Names[]): void {
    for (const one of names) this.#names.push(one);
    this.words.add(names.map(({ all }) => all));
  }

  /** Every word of all names of one page, with a space on either side. */
  textOf = (at: number): string => this.#names[at]?.all ?? "";

  /** The pages that have every word that was typed in their names, by their place, and how well each fits. */
  score(ask: Ask): Map<number, NameScore> {
    const found = new Map<number, NameScore>();
    for (const [asked, bare] of [[ask, false] as const, [ask.bare, true] as const]) {
      if (!asked) continue;
      for (const at of this.words.find(asked)) {
        const own = best(this.#names[at] as Names, asked, bare, fit);
        if (own && bare) own.score -= WITHOUT_FILLERS;
        const score = better(own, { score: SEVERAL, at: undefined }) as NameScore;
        found.set(at, better(found.get(at), score) as NameScore);
      }
    }
    return found;
  }

  /** The same for what was typed with a slip in it. Only for when nothing fits as it is. */
  scoreWithSlip(ask: Ask): Map<number, NameScore> {
    const found = new Map<number, NameScore>();
    const own = ask.bare ?? ask;
    if (own.text.length < SLIP_FROM) return found;
    this.#names.forEach((names, at) => {
      const score = best(names, own, ask.bare !== undefined, fitWithSlip);
      if (score) found.set(at, score);
    });
    return found;
  }
}
