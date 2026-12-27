import type { RecoveryPhraseFieldLabels } from "../components/ui/recovery-phrase-field.js";

export const defaultLabels: RecoveryPhraseFieldLabels = {
  group: "Recovery phrase",
  word: (at, of) => `Word ${at} of ${of}`,
  list: "Words",
  unknown: (at) => `Word ${at} isn't in the list`,
  unknowns: (at) => `Words ${at.slice(0, -1).join(", ")} and ${at.at(-1)} aren't in the list`,
  tooMany: (count, length) => `The text has ${count} words, this phrase ${length}.`,
  checking: "Checking the phrase",
  right: "The phrase is right",
  wrong: "These words don't fit together",
  failed: "The phrase couldn't be checked",
};

/** The words in a pasted text, each from its first letter on: without numbers, dashes and quotes round it. */
export function wordsOf(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[\s,;|]+/)
    .flatMap((part) => /\p{L}(?:.*[\p{L}\p{M}\p{N}])?/u.exec(part)?.[0] ?? []);
}

/** A word as it is compared: a letter with its accent can be written as one sign or as two. */
export const plainWord = (word: string) => word.normalize("NFKD").toLowerCase();

/** Whether one word becomes the other with a letter or two changed, added, left out or swapped. */
function near(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let start = 0;
  while (start < a.length && a[start] === b[start]) start++;
  let end = 0;
  while (end < a.length - start && end < b.length - start && a.at(-1 - end) === b.at(-1 - end))
    end++;
  const left = a.slice(start, a.length - end);
  const right = b.slice(start, b.length - end);
  const swapped = left.length === 2 && left === `${right[1]}${right[0]}`;
  return swapped || (left.length <= 1 && right.length <= 1);
}

/**
 * The words to offer for what has been typed, by their plain form. Those that begin so may be taken as
 * they are; `guessed` ones are only like it, and somebody has to choose.
 */
export function offersFor(
  typed: string,
  list: ReadonlyMap<string, string>,
): { offers: string[]; guessed: boolean } {
  if (!typed) return { offers: [], guessed: false };
  const plain = plainWord(typed);
  const those = (fits: (word: string) => boolean, most: number) =>
    [...list].flatMap(([word, written]) => (fits(word) ? [written] : [])).slice(0, most);
  const begins = those((word) => word.startsWith(plain), 6);
  if (begins.length === 1 && list.has(plain)) return { offers: [], guessed: false };
  if (begins.length) return { offers: begins, guessed: false };
  return { offers: those((word) => near(plain, word), 4), guessed: true };
}

/** The one list of words, under the field that has the focus. */
export function Offers({
  id,
  label,
  offers,
  current,
  onTake,
}: {
  id: string;
  label: string;
  offers: readonly string[];
  current: number;
  onTake: (offer: string) => void;
}) {
  return (
    <div
      id={id}
      role="listbox"
      aria-label={label}
      data-slot="recovery-phrase-field-options"
      className="absolute start-7 end-0 top-full z-50 mt-1 rounded-md border border-border bg-popover p-1 text-popover-foreground shadow-md"
    >
      {offers.map((offer, i) => (
        // biome-ignore lint/a11y/useKeyWithClickEvents: the field has the keys
        <div
          key={offer}
          id={`${id}-${i}`}
          role="option"
          tabIndex={-1}
          aria-selected={i === current}
          data-slot="recovery-phrase-field-option"
          className="flex min-h-6 cursor-default items-center rounded-sm px-2 py-1 font-mono aria-selected:bg-accent aria-selected:text-accent-foreground aria-selected:outline-1 forced-colors:aria-selected:outline"
          // The focus stays in the field.
          onPointerDown={(event) => event.preventDefault()}
          onClick={() => onTake(offer)}
        >
          {offer}
        </div>
      ))}
    </div>
  );
}
