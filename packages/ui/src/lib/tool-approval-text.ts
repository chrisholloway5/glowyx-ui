/**
 * Finds what can't be seen in a text that somebody is asked to allow. An invisible character, or one
 * that turns the direction of the line, makes a command look like another one.
 * Kept free of "use client" so any module can import it.
 */

export interface ApprovalTextPart {
  text: string;
  /** Set for one character that can't be seen. `text` is then its name, such as "U+202E". */
  hidden?: true | undefined;
}

/** Controls, format characters, private and broken ones, and letters and spaces without a picture. */
const unseen =
  /^(?:[\p{Cc}\p{Cf}\p{Co}\p{Cs}\p{Zl}\p{Zp}\p{Variation_Selector}\u115F\u1160\u2000-\u200A\u205F\u2800\u3164\uFFA0]|\u034F|\u17B4|\u17B5)$/u;
/** Lines and tabs do what they look like. The others are format characters with a picture, in Arabic. */
const plain = /^[\n\t\u0600-\u0605\u06DD\u070F\u0890\u0891\u08E2]$/u;
/** Scripts in which a joiner between two letters is spelling. */
const joining =
  /^[\p{Script=Arabic}\p{Script=Syriac}\p{Script=Mongolian}\p{Script=Devanagari}\p{Script=Bengali}\p{Script=Gurmukhi}\p{Script=Gujarati}\p{Script=Oriya}\p{Script=Tamil}\p{Script=Telugu}\p{Script=Kannada}\p{Script=Malayalam}\p{Script=Sinhala}\p{Script=Khmer}\p{Script=Myanmar}]$/u;
const picture = /^(?:[\p{Extended_Pictographic}\p{Emoji_Modifier}]|\uFE0F)$/u;

/** Whether an unseen character does its ordinary work, so that a mark would only be noise. */
function belongs(char: string, before: string, after: string): boolean {
  if (char === "\r") return after === "\n";
  if (char === "\u200C") return joining.test(before);
  if (char === "\u200D") {
    return joining.test(before) || (picture.test(before) && picture.test(after));
  }
  // The coloured or the plain drawing of an emoji, and the frame of a key such as 1.
  if (char === "\uFE0E" || char === "\uFE0F") {
    return /^\p{Extended_Pictographic}$/u.test(before) || after === "\u20E3";
  }
  return false;
}

/** The text in pieces: what can be read, and between it each character that can't be seen. */
export function approvalTextParts(text: string): ApprovalTextPart[] {
  const parts: ApprovalTextPart[] = [];
  const chars = Array.from(text);
  let seen = "";
  const flush = () => {
    if (seen) parts.push({ text: seen });
    seen = "";
  };
  chars.forEach((char, i) => {
    const isHidden =
      unseen.test(char) &&
      !plain.test(char) &&
      !belongs(char, chars[i - 1] ?? "", chars[i + 1] ?? "");
    if (!isHidden) {
      seen += char;
      return;
    }
    flush();
    const code = (char.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, "0");
    parts.push({ text: `U+${code}`, hidden: true });
  });
  flush();
  return parts;
}
