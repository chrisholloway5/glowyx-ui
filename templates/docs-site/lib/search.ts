/** A part of a sheet that can be found: what stands below one heading. */
export interface Entry {
  /** The title of the sheet. */
  title: string;
  /** Its number, "2.3". */
  number: string;
  /** The heading of the part. The first part of a sheet has none. */
  heading?: string;
  href: string;
  text: string;
}

export interface Answer {
  entries: Entry[];
  /** The words that were looked for in the end, to mark them. */
  words: string[];
  /** Whether a word had to be read as another one that is nearly the same. */
  guessed: boolean;
}

/** Without accents and capitals. */
const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

const wordsIn = (text: string) => plain(text).match(/[\p{L}\p{N}]+/gu) ?? [];

/**
 * What a word is worth in a text: a whole word more than the start of one, and a start more than a piece. A text
 * that says it several times is a little more about it.
 */
function worth(text: string, word: string): number {
  let best = 0;
  let times = 0;
  for (let at = text.indexOf(word); at >= 0; at = text.indexOf(word, at + 1)) {
    const starts = at === 0 || !/[\p{L}\p{N}]/u.test(text.charAt(at - 1));
    const ends = !/[\p{L}\p{N}]/u.test(text.charAt(at + word.length));
    best = Math.max(best, starts && ends ? 3 : starts ? 2 : word.length > 2 ? 0.5 : 0);
    if (starts) times++;
  }
  return best + Math.min(0.9, Math.max(0, times - 1) * 0.3);
}

/** Whether two words differ by one letter: one too many, one missing, another one, or two the wrong way round. */
function isNear(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let start = 0;
  while (start < a.length && a[start] === b[start]) start++;
  let end = 0;
  const most = Math.min(a.length, b.length) - start;
  while (end < most && a[a.length - 1 - end] === b[b.length - 1 - end]) end++;
  const [left, right] = [a.slice(start, a.length - end), b.slice(start, b.length - end)];
  if (left.length < 2 && right.length < 2) return true;
  return left.length === 2 && right.length === 2 && left[0] === right[1] && left[1] === right[0];
}

const LIMIT = 12;

/** The parts that hold all the words, those that have them in a title first. */
export function search(entries: readonly Entry[], query: string): Answer {
  const asked = wordsIn(query);
  if (asked.length === 0) return { entries: [], words: [], guessed: false };
  const read = entries.map((entry) => ({
    entry,
    title: plain(entry.title),
    heading: plain(entry.heading ?? ""),
    text: plain(entry.text),
  }));

  const find = (words: readonly string[]) =>
    read
      .map(({ entry, title, heading, text }) => {
        let score = 0;
        for (const word of words) {
          // The title speaks for the first part alone, or each part of a sheet would come before all others.
          const inTitle = worth(title, word) * (entry.heading ? 0.6 : 5);
          const one = inTitle + worth(heading, word) * 4 + worth(text, word);
          if (one === 0) return { entry, score: 0 };
          score += one;
        }
        return { entry, score };
      })
      .filter(({ score }) => score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, LIMIT)
      .map(({ entry }) => entry);

  const found = find(asked);
  if (found.length > 0) return { entries: found, words: asked, guessed: false };

  // Nothing: perhaps a word has a typing mistake.
  const all = new Set(
    read.flatMap(({ title, heading, text }) => wordsIn(`${title} ${heading} ${text}`)),
  );
  const meant = asked.map((word) => {
    if (word.length < 4 || all.has(word)) return word;
    return [...all].find((other) => other.length > 3 && isNear(word, other)) ?? word;
  });
  const guessed = meant.some((word, i) => word !== asked[i]);
  return { entries: guessed ? find(meant) : [], words: meant, guessed };
}
