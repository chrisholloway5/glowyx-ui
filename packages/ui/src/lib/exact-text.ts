/*
 * Texts of which every sign counts, such as a setting or a key: two that differ only in what nobody
 * sees must not look the same.
 */

const looks = (text: string) =>
  text
    .normalize("NFKC")
    .replace(/\p{Cf}/gu, "")
    .replace(/\s+/g, " ")
    .trim();

/** Whether two texts look the same to somebody who can't see blanks and marks. */
export const looksLike = (one: string, other: string): boolean => looks(one) === looks(other);

/** Signs that can't be seen, and accents that stand alone, by their numbers. */
export const spelt = (text: string): string =>
  text.replace(/[\p{Cf}\p{M}]|[^\S ]/gu, (sign) =>
    sign.replace(/[\s\S]/g, (unit) => `\\u${unit.charCodeAt(0).toString(16).padStart(4, "0")}`),
  );

/**
 * A text in quotes if one would miss its blanks or its lines. With `alike`, when another one looks the
 * same, always in quotes and with what can't be seen by its number.
 */
export function exactText(text: string, alike: boolean): string {
  if (alike) return spelt(JSON.stringify(text));
  return /^\s|\s$|\s\s|[\n\r\t]/.test(text) ? JSON.stringify(text) : text;
}
