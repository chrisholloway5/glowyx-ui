/** The words in a pasted text, without numbers and dashes in front of them. */
export function wordsOf(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[\s,;]+/)
    .map((part) => part.replace(/^\d+[.):]?/, ""))
    .filter((part) => /\p{L}/u.test(part));
}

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

/** The words to offer for what has been typed. */
export function offersFor(typed: string, list: readonly string[]): string[] {
  if (!typed) return [];
  const begins = list.filter((word) => word.startsWith(typed));
  if (begins.length) return begins.length === 1 && begins[0] === typed ? [] : begins.slice(0, 6);
  return list.filter((word) => near(typed, word)).slice(0, 4);
}
