/**
 * Makes the ids of headings.
 * Kept free of "use client" so any module can import it, a server component too.
 */

/** Signs without a width, and those within a word: "don't" is one. */
const silent = /[\p{Cf}'’ʼ]/gu;

/**
 * The id of a heading, out of its words: "What's new?" is `whats-new`. Letters of all languages stay as they
 * are, accents too, so a heading in Japanese has a readable address as well. Words without a letter or a
 * number give `section`. The same words give the same id, on a server and in a browser.
 *
 * With `taken`, one Set for the whole page, the second "Example" is `example-2`. The Set then holds that id
 * too.
 */
export function headingId(text: string, taken?: Set<string>): string {
  const words =
    text
      .normalize("NFC")
      .toLowerCase()
      .replace(silent, "")
      .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
      .replace(/^-|-$/g, "") || "section";
  let id = words;
  for (let count = 2; taken?.has(id); count++) id = `${words}-${count}`;
  taken?.add(id);
  return id;
}
