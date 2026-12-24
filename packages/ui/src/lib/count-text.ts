/** What to count: what people see as characters, words, JavaScript's `length`, or bytes in UTF-8. */
export type TextUnit = "characters" | "words" | "code-units" | "bytes";

// Making a segmenter costs more than using it, and a counter runs at every key.
const segmenters = new Map<string, Intl.Segmenter>();

function segments(
  text: string,
  granularity: "grapheme" | "word",
  locale: Intl.LocalesArgument | undefined,
) {
  // Never the machine's own language: a server and a browser would then count by different rules.
  const language = locale ?? "en";
  const key = `${granularity} ${String(language)}`;
  let segmenter = segmenters.get(key);
  if (!segmenter) {
    segmenter = new Intl.Segmenter(language, { granularity });
    segmenters.set(key, segmenter);
  }
  return segmenter.segment(text);
}

/**
 * The length of `text` as people see it, or in another unit. Check a limit with it in the browser
 * and on the server, and both say the same. A line break is one, also as the CR LF a form sends.
 */
export function countText(
  text: string,
  unit: TextUnit = "characters",
  locale?: Intl.LocalesArgument,
): number {
  const plain = text.replace(/\r\n?/g, "\n");
  if (unit === "code-units") return plain.length;
  if (unit === "bytes") return new TextEncoder().encode(plain).length;

  const segmented = typeof Intl.Segmenter === "function";
  if (unit === "words") {
    if (!segmented) return plain.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
    let words = 0;
    for (const { isWordLike } of segments(plain, "word", locale)) if (isWordLike) words++;
    return words;
  }

  // In ASCII every character stands alone, now that no CR LF is left.
  if (!/[^\0-\x7f]/.test(plain)) return plain.length;
  let characters = 0;
  // eslint-disable-next-line -- it is only kept out of the rest
  for (const _ of segmented ? segments(plain, "grapheme", locale) : plain) characters++;
  return characters;
}
