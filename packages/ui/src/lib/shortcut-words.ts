import { hotkeyAria, parseHotkey } from "./hotkey.js";

/** Most screen readers pass over a sign that stands alone, or say another word for it. */
const signNames: Readonly<Record<string, string>> = {
  "?": "Question mark",
  "!": "Exclamation mark",
  "/": "Slash",
  "\\": "Backslash",
  ",": "Comma",
  ".": "Period",
  ";": "Semicolon",
  ":": "Colon",
  "'": "Apostrophe",
  "`": "Backtick",
  "-": "Minus",
  "=": "Equals",
  "[": "Left bracket",
  "]": "Right bracket",
  "#": "Hash",
  "@": "At",
  "*": "Asterisk",
  "<": "Less than",
  ">": "Greater than",
};

/** One shortcut or several that do the same, as a list. */
export const listOf = (keys: string | readonly string[]) =>
  typeof keys === "string" ? [keys] : keys;
/** The steps of a sequence: `"g then h"` has two. */
export const stepsOf = (keys: string) => keys.trim().split(/(?<!\s)\s+then\s+/i);

/** The keys of one step as words: `["Control", "Shift", "P"]`. */
export function wordsOf(
  step: string,
  apple: boolean,
  names: Readonly<Record<string, string>> = {},
): string[] {
  const { mod, ctrl, meta, alt, shift, key } = parseHotkey(step);
  const none = { mod: false, ctrl: false, meta: false, alt: false, shift: false };
  const last = hotkeyAria({ key, ...none });
  const words = [
    (meta || (mod && apple)) && (apple ? "Command" : "Meta"),
    (ctrl || (mod && !apple)) && "Control",
    alt && (apple ? "Option" : "Alt"),
    shift && "Shift",
    signNames[last] ?? last,
  ].filter((word) => word !== false);
  return words.map(
    (word, i) =>
      names[(i === words.length - 1 ? last : word).toLowerCase()] ??
      // "ArrowUp" is said as two words.
      word.replace(/([a-z])([A-Z])/g, "$1 $2"),
  );
}
