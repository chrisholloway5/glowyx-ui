/**
 * The letters an avatar shows while there is no picture.
 * Kept free of "use client" so server components can call it.
 */

const readable = /[\p{L}\p{N}]/u;
/** Scripts in which one character says more than two, and two don't fit. */
const oneCharacter = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;
/** Scripts whose letters join: two initials side by side would read as a word. */
const joined = /[\p{Script=Arabic}\p{Script=Syriac}\p{Script=Nko}]/u;

/** What a reader takes for one character: "é" also when it is two, a whole flag, a whole family. */
function charactersOf(word: string): string[] {
  // Firefox has it since version 125.
  if (typeof Intl.Segmenter !== "function") return Array.from(word);
  return Array.from(new Intl.Segmenter().segment(word), ({ segment }) => segment);
}

/** Georgian has capitals that hardly a font holds and no name is written with. */
const capital = (letter: string) =>
  /\p{Script=Georgian}/u.test(letter) ? letter : letter.toUpperCase();

/**
 * The initials of a name: the first letter of its first and of its last word, "AL" for "Ana María
 * López". One word gives one letter, a Chinese, Japanese or Korean name its first character. Signs
 * and what stands in brackets don't count, and an emoji only when there is nothing else. Without a
 * name it gives "", for which `AvatarFallback` draws a person.
 */
export function initialsOf(name: string | null | undefined): string {
  const whole = name ?? "";
  let outside = whole;
  // From the inside out: there may be brackets in brackets.
  for (let depth = 0; depth < 3; depth++) {
    outside = outside.replace(/\([^()]*\)|\[[^[\]]*\]|（[^（）]*）/gu, " ");
  }
  const words = (readable.test(outside) ? outside : whole).split(/\s+/u);
  const letters = words.flatMap((word) => {
    const letter = readable.test(word) && charactersOf(word).find((one) => readable.test(one));
    return letter ? [letter] : [];
  });
  const first = letters[0];
  const last = letters.at(-1);
  if (first === undefined || last === undefined) {
    return charactersOf(whole).find((one) => /\p{Extended_Pictographic}|\p{RI}/u.test(one)) ?? "";
  }
  if (letters.length === 1 || oneCharacter.test(first)) return capital(first);
  return `${capital(first)}${joined.test(first) ? "\u200c" : ""}${capital(last)}`;
}
