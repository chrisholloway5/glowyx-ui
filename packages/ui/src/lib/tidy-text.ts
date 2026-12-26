/**
 * Typography for text that your own people write: titles, articles, mails. Not for what users typed, nor
 * for code or data, whose straight signs mean something.
 */

export interface TidyTextOptions {
  /**
   * The language of the text, such as `"en-GB"`. There are rules for Czech, Danish, Dutch, English, Finnish,
   * French, German, Italian, Norwegian, Polish, Portuguese, Russian, Spanish, Swedish and Ukrainian. In any
   * other, or without one, only three dots become an ellipsis.
   */
  locale?: string | undefined;
  /** Quotes, apostrophes and the primes of measures: 5′10″. Default `true`. */
  quotes?: boolean | undefined;
  /** Two hyphens become the dash of the language, and the hyphen in 10-12 one for ranges. Default `true`. */
  dashes?: boolean | undefined;
  /** Three dots become one sign. Default `true`. */
  ellipsis?: boolean | undefined;
  /**
   * Spaces at which no line breaks: before the signs ; : ! ? in French, after words of one letter in Polish
   * and Czech, before a dash that has spaces. Default `true`.
   */
  spaces?: boolean | undefined;
  /** Ties the last two words of each line together, as `noOrphan` does. Default `false`. */
  keepLast?: boolean | undefined;
}

const NO_BREAK = "\u00a0";
const NARROW = "\u202f";

interface Rules {
  /** Opening and closing, then the same for a quote in a quote. */
  marks: string;
  /** Where two hyphens stood. `"es"` is Spanish: each dash of a pair clings to the words between them. */
  dash: "—" | " – " | " — " | "es";
  /** The space inside the outer quotes and before the signs named here. */
  space?: { of: string; before: string } | undefined;
  /** Words of one letter that aren't left alone at the end of a line. */
  tied?: string | undefined;
  /** Short forms that begin with an apostrophe, which would otherwise look like a quote. */
  cut?: string | undefined;
}

const german: Rules = { marks: "„“‚‘", dash: " – ", cut: "(?:s|n|ne[mnrs]?)(?!')" };
const nordic: Rules = { marks: "””’’", dash: " – " };
const cyrillic: Rules = { marks: "«»„“", dash: " — " };
const english: Rules = {
  marks: "“”‘’",
  dash: "—",
  cut: "n|t(?:is|was|il|ill)|em|cause|bout|round|cuz|kay|nuff|sup",
};
const french: Rules = { marks: "«»“”", dash: " – ", space: { of: NARROW, before: ";:!?" } };

const rules: Readonly<Record<string, Rules>> = {
  en: english,
  "en-gb": { ...english, dash: " – " },
  de: german,
  "de-ch": { ...german, marks: "«»‹›" },
  fr: french,
  "fr-ca": { ...french, space: { of: NO_BREAK, before: ":" } },
  es: { marks: "«»“”", dash: "es" },
  "es-419": { marks: "“”‘’", dash: "es" },
  it: { marks: "«»“”", dash: " – " },
  nl: { marks: "“”‘’", dash: " – ", cut: "[smtnkr]|ns" },
  pl: { marks: "„”«»", dash: " – ", tied: "aiouwz" },
  cs: { marks: "„“‚‘", dash: " – ", tied: "aikosuvz" },
  pt: { marks: "“”‘’", dash: " — " },
  "pt-pt": { marks: "«»“”", dash: " – " },
  sv: nordic,
  da: nordic,
  fi: nordic,
  nb: { marks: "«»‘’", dash: " – " },
  ru: cyrillic,
  uk: cyrillic,
};

function rulesOf(locale: string | undefined): Rules | undefined {
  const [first = "", ...rest] = (locale ?? "").toLowerCase().split(/[-_]/);
  const language = first === "no" || first === "nn" ? "nb" : first;
  const region = rest.find((part) => /^(?:[a-z]{2}|\d{3})$/.test(part));
  // Spanish is written in one way in Spain and in another in America.
  const own = language === "es" && region && region !== "es" ? "419" : region;
  const key = `${language}-${own}`;
  if (Object.hasOwn(rules, key)) return rules[key];
  return Object.hasOwn(rules, language) ? rules[language] : undefined;
}

/**
 * Stand for pieces that aren't prose while the rest is worked on: one that counts as a letter, a tag that
 * begins something and one that ends it. Tags aren't seen, so what follows the first is like the start of a line.
 */
const HELD = "\ue000";
const TAG = "\ue001";
const TAG_END = "\ue002";
const anyHeld = /[\ue000-\ue002]/g;
const isTag = /^<[\s\S]*>$/;
/** What a file, a mail address and a folder are made of, but for dots and slashes. */
const inName = "\\p{L}\\p{N}_~@+-";
/** An address goes on to the next space, without the signs of the sentence at its end. */
const address = '[^\\s<>"“”«»„]*[^\\s<>"\'“”‘’«»„‚‹›.,;:!?…)\\]}]';
const notProse = new RegExp(
  [
    "```[\\s\\S]*?(?:```|$)",
    "`[^`\\n]+`",
    "</?[a-z][^<>]*>",
    `(?<![${inName}])(?:[a-z][a-z\\d+.-]{0,20}://|www\\.)${address}`,
    `(?<![${inName}.…/\\\\)<])(?:~|\\.{1,2}|[a-z]:)?[/\\\\]${address}`,
    `(?<![${inName}./\\\\])[${inName}]+(?:[./\\\\][${inName}]+)*\\.[a-z][a-z\\d]*(?![${inName}])`,
    `[${HELD}${TAG}${TAG_END}]`,
  ].join("|"),
  "giu",
);

/** Works on the prose of a text and puts code, addresses and names of files back as they were. */
function inProse(text: string, change: (prose: string, held: readonly string[]) => string): string {
  const held: string[] = [];
  const prose = text.replace(notProse, (piece) => {
    held.push(piece);
    return isTag.test(piece) ? (piece[1] === "/" ? TAG_END : TAG) : HELD;
  });
  let next = 0;
  return change(prose, held).replace(anyHeld, () => held[next++] ?? "");
}

const letter = /[\p{L}\p{M}\ue000\ue001]/u;
const digit = /\d/;
/** A quote after one of these begins. After a dash, an ellipsis or a star it depends on what comes next. */
const before = /[\s([{“‘„‚«‹¿¡\ue001]/;
const unclear = /[—–\-…/*_]/;
/** A quote before one of these ends. */
const after = /[\s.,;:!?…)\]}”’»›—–\-\ue002]/;

/** How many quotes can be open at once. */
const DEEPEST = 12;

/** Gives the quotes of one paragraph their direction. Speech that goes on in the next has no end in this one. */
function curl(text: string, { marks, space, cut }: Rules): string {
  const cutWord = cut && new RegExp(`'(?:${cut})(?![\\p{L}\\p{N}])`, "iuy");
  const shortYear = /'\d\d(?:s|er)?(?![\p{L}\p{N}'])/uy;
  const starts = (rule: RegExp, at: number) => {
    rule.lastIndex = at;
    return rule.test(text);
  };
  /** The row of quotes that was looked at last: from its first to behind its last. */
  let row = [0, 0] as [from: number, to: number];
  const isEnd = (at: number) => {
    // In a row of quotes, what follows the last one decides. What is known of the row isn't gone through again.
    let next = at + 1;
    while (text[next] === '"' || text[next] === "'") {
      next = row[0] <= next && next < row[1] ? row[1] : next + 1;
    }
    row = [row[1] === next ? Math.min(at, row[0]) : at, next];
    return next >= text.length || after.test(text[next] ?? "");
  };
  const couldClose = (at: number) =>
    at > 0 &&
    !before.test(text[at - 1] ?? "") &&
    !/[—–\-…/]/.test(text[at - 1] ?? "") &&
    (isEnd(at) || /[*_\ue001]/.test(text[at + 1] ?? ""));
  let lastSingle = text.lastIndexOf("'");
  while (lastSingle > 0 && !couldClose(lastSingle)) {
    lastSingle = text.lastIndexOf("'", lastSingle - 1);
  }

  /** The quotes that are open: the sign that was typed, and 0 for an outer or 1 for an inner one. */
  const open: { sign: string; level: 0 | 1 }[] = [];
  const mark = (level: 0 | 1, closing: boolean) => {
    const own = marks[level * 2 + Number(closing)] ?? "";
    const gap = level === 0 && space ? space.of : "";
    return closing ? gap + own : own + gap;
  };
  /** Whether the mark before this one, where nothing stands between them, was an opening one. */
  let opened = -1;

  return text.replace(/["']/g, (sign, at: number) => {
    const previous = text[at - 1] ?? " ";
    const next = text[at + 1] ?? " ";
    const single = sign === "'";
    const begins = opened === at - 1 || before.test(previous);
    if (opened !== at - 1 && begins && /\s/.test(next)) return sign;

    const isOpen = open.some((each) => each.sign === sign);
    // L'"arte": what stands before the word is an apostrophe, or a quote in a quote that ends.
    const isUnclear = unclear.test(previous) || (!single && /['’]/.test(previous));
    if (single) {
      if (begins && ((cutWord && starts(cutWord, at)) || starts(shortYear, at))) return "’";
      if (digit.test(previous) && digit.test(next)) return "′";
      const goesOn = digit.test(next) || (letter.test(next) && !(isOpen && next === TAG));
      if (!begins && !isUnclear && goesOn) return "’";
    }
    if (digit.test(previous)) {
      const inches = !single && /\d'\d{1,2}$/.test(text.slice(Math.max(0, at - 4), at));
      // In "The 6" pipe is long," the quote is still to end, so the first of the two is a measure.
      const following = text.indexOf(sign, at + 1);
      if (inches || !isOpen || (following > 0 && couldClose(following))) return single ? "′" : "″";
    }
    if (begins ? !(opened === at - 1 && isEnd(at) && isOpen) : isUnclear && !isEnd(at)) {
      if (single && at > lastSingle) return "’";
      const usual = single ? 1 : 0;
      const level = open.at(-1)?.level === usual ? ((1 - usual) as 0 | 1) : usual;
      open.push({ sign, level });
      // Nobody puts more quotes into one another. Of a long text full of quotes without an end, all would stay.
      if (open.length > DEEPEST) open.shift();
      opened = at;
      return mark(level, false);
    }
    const own = open.map((each) => each.sign).lastIndexOf(sign);
    if (own < 0) return single ? "’" : mark(0, true);
    const [closed] = open.splice(own);
    return mark(closed?.level ?? 0, true);
  });
}

const curlAll = (prose: string, own: Rules) =>
  prose
    .split(/(\n[^\S\n]*\n)/)
    .map((part) => curl(part, own))
    .join("");

/** What 1,000 or 1.5 is worth, and NaN for what has more in it, such as a date. */
const worth = (number: string) =>
  Number(
    /^\d{1,3}(?:[.,]\d{3})+$/.test(number)
      ? number.replace(/[.,]/g, "")
      : number.replace(/[.,:]/, "."),
  );

/** Whether two numbers with a hyphen between them are a range, and not a date, a number to call or a code. */
function isRange(from: string, to: string): boolean {
  const time = /^\d{1,2}:\d\d$/;
  if (time.test(from) && time.test(to)) return true;
  if (/^0\d/.test(from) || /^0\d/.test(to)) return false;
  if (/^\d+$/.test(from + to)) {
    if (from.length > 4 || to.length > 4 || (from.length === 3 && to.length === 4)) return false;
    // 2019-20 are two years. 2026-12 may be a month.
    if (from.length === 4 && to.length === 2) return Number(to) > 12 && +to > +from.slice(2);
  }
  return worth(from) < worth(to);
}

const number = "\\d+(?:[.,:]\\d+)*";
const ranges = new RegExp(
  `(?<![\\p{L}\\p{N}.,:/\\\\_#@+–-]|\\d[ ${NO_BREAK}])(${number})-(${number})(?![\\p{L}\\p{N}_/\\\\-]|[.,:]\\d| \\d)`,
  "gu",
);

const word = /[\p{L}\p{M}\p{N}\ue000\ue001]/u;

/** Whether two hyphens that cling to the word before them follow soon on the same line. */
const isPaired = (text: string, from: number) =>
  /^[^\n]*?[^\s-]--(?![\p{L}\p{N}-])/u.test(text.slice(from, from + 300));

/** Puts the dash of the language where two hyphens stood, and one between the numbers of a range. */
function dashed(prose: string, { dash }: Rules, hold: boolean): string {
  let inside = false;
  let last = 0;
  // What somebody says begins with a dash in Spanish.
  const said =
    dash === "es"
      ? prose.replace(
          // The hyphens first: looking back from each space of a long row would take too long.
          /--(?<=(?:^[ \t]*|\ue001)--)(?!-)([ \t]*)(?=\S)/gm,
          (all, space: string, at: number) =>
            space || !word.test(prose[at + 2] ?? "") || isPaired(prose, at + 2) ? "—" : all,
        )
      : prose;
  return said
    .replace(/(?<=\d)--(?=\d)/g, "–")
    .replace(
      /(?<=[^\s\ue001–—-])([ \t\u00a0]*)--(?!-)([ \t\u00a0]*)/g,
      (all, left: string, right: string, at: number, whole: string) => {
        const next = whole[at + all.length] ?? " ";
        const previous = whole[at - 1] ?? " ";
        const begins =
          left !== "" ||
          before.test(previous) ||
          (/["'’”]/.test(previous) && /[\s([{“‘„‚«‹¿¡—–\ue001]/.test(whole[at - 2] ?? " "));
        if (begins && !right && word.test(next)) {
          // An option of a command, --watch, or in Spanish the first dash of a pair: --dice--.
          if (dash !== "es" || !isPaired(whole, at + all.length)) return all;
          inside = false;
        }
        const quoted = /["']/.test(next) && !after.test(whole[at + all.length + 1] ?? " ");
        const ends = !quoted && (after.test(next) || /["']/.test(next));
        if (dash === "—") return dash;
        if (dash !== "es") return `${hold ? NO_BREAK : " "}${dash.trim()}${ends ? "" : " "}`;
        // A new sentence begins with an opening dash again, also when the last one had no closing one.
        if (/[.!?…]["'”’»)]*\s|\n/.test(whole.slice(last, at))) inside = false;
        last = at + all.length;
        inside = !inside && !ends;
        return inside ? " —" : `—${ends ? "" : " "}`;
      },
    )
    .replace(ranges, (all, from: string, to: string) =>
      isRange(from, to) ? `${from}–${to}` : all,
    );
}

function spaced(prose: string, { space, tied }: Rules): string {
  let result = prose;
  if (space) {
    result = result
      .replace(/«[ \u00a0\u202f]*(?=\S)/g, `«${space.of}`)
      .replace(/(?<=[^\s«])[ \u00a0\u202f]*»/g, `${space.of}»`)
      .replace(
        /(?<=[^\s([{«“;:!?\ue001])[ \u00a0\u202f]*(?:[!?](?=[\s"'»”’)\]…!?*_\ue001\ue002]|$)|[;:](?=[\s"'«“*_\ue001\ue002]|$))/g,
        (all) => (space.before.includes(all.slice(-1)) ? space.of + all.slice(-1) : all),
      );
  }
  if (tied) {
    result = result.replace(
      new RegExp(`(?<![\\p{L}\\p{N}\ue000\ue002'’.-])([${tied}]) (?=\\S)`, "giu"),
      `$1${NO_BREAK}`,
    );
  }
  return result;
}

/** Two words are tied only as long as they fit a narrow column together. */
const LONGEST = 24;

/** Ties the last two words of a line. `held` is what its placeholders stand for. */
function tieLast(line: string, held: readonly string[]): string {
  // From the first of a row only: from each space of a long one it would take too long.
  const words = line.replace(/(?<![\s\ue001\ue002])[\s\ue001\ue002]+$/, "");
  const at = Math.max(words.lastIndexOf(" "), words.lastIndexOf("\t"));
  const head = words.slice(0, Math.max(at, 0)).trimEnd();
  const last = words.slice(at + 1);
  const from = Math.max(...[" ", "\t", NO_BREAK, NARROW].map((each) => head.lastIndexOf(each)));
  if (from < 0 || /[\u00a0\u202f]/.test(last)) return line;
  let next = head.slice(0, from).match(anyHeld)?.length ?? 0;
  const shown = (head.slice(from + 1) + last).replace(anyHeld, (sign) => {
    const piece = held[next++] ?? "";
    return sign === HELD ? piece : "";
  });
  if (shown.length >= LONGEST) return line;
  return head + NO_BREAK + last + line.slice(words.length);
}

function tieLines(prose: string, held: readonly string[]): string {
  let next = 0;
  return prose
    .split("\n")
    .map((line) => {
      const first = next;
      next += line.match(anyHeld)?.length ?? 0;
      return tieLast(line, held.slice(first, next));
    })
    .join("\n");
}

/**
 * Ties the last two words of each line together, so that none stands alone below a title: for mails, a
 * canvas and pictures, where CSS has no `text-wrap: balance`. A line of two words stays as it is, and so do
 * two words with more than 24 characters, which might not fit a phone.
 */
export function noOrphan(text: string): string {
  return inProse(text, tieLines);
}

/** Only the quotes, apostrophes and primes of tidyText. */
export function tidyQuotes(text: string, locale: string): string {
  const own = rulesOf(locale);
  return own ? inProse(text, (prose) => curlAll(prose, own)) : text;
}

/**
 * Puts the signs of the language where a keyboard has only straight ones. Code between backticks, tags,
 * addresses and names of files stay as they are, and a second time changes nothing more.
 *
 * ```ts
 * tidyText(`"It's 5'10\" tall" -- pages 10-12...`, { locale: "en" }); // “It’s 5′10″ tall”—pages 10–12…
 * ```
 */
export function tidyText(
  text: string,
  {
    locale,
    quotes = true,
    dashes = true,
    ellipsis = true,
    spaces = true,
    keepLast = false,
  }: TidyTextOptions = {},
): string {
  const own = rulesOf(locale);
  return inProse(text, (prose, held) => {
    let result = ellipsis
      ? prose.replace(/(?<!\.)\.{3}(\.?)(?!\.)/g, (_, full: string) => `…${full}`)
      : prose;
    if (own) {
      if (dashes) result = dashed(result, own, spaces);
      if (quotes) result = curlAll(result, own);
      if (spaces) result = spaced(result, own);
    }
    return keepLast ? tieLines(result, held) : result;
  });
}
