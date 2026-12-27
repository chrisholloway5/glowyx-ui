"use client";

import { Fragment, forwardRef } from "react";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { hotkeyAria, hotkeyParts, isApple, parseHotkey } from "../../lib/hotkey.js";
import { Kbd } from "./kbd.js";

/** The words of ShortcutKeys. */
export interface ShortcutKeysLabels {
  /** Between two shortcuts that do the same. Default `"or"`. */
  or: string;
  /** Between the steps of a sequence. Default `"then"`. */
  then: string;
  /**
   * What a screen reader says for a key, by its name in small letters: `{ control: "Steuerung",
   * "?": "Fragezeichen" }`. What isn't named keeps its English name.
   */
  names: Readonly<Record<string, string>>;
}

export interface ShortcutKeysOwnProps {
  /** The shortcut, as `useHotkey` takes it: `"mod+shift+p"`, `"g then h"`, or several that do the same. */
  keys: string | readonly string[];
  /**
   * Whose keys it draws. A server can't tell without a request at hand, writes those of `other`, and a
   * Mac changes them once the page has woken up. Default `"auto"`.
   */
  system?: "auto" | "apple" | "other" | undefined;
  /** The words between the keys, and the names of the keys, for another language. */
  labels?: Partial<ShortcutKeysLabels> | undefined;
}
export type ShortcutKeysProps = ShortcutKeysOwnProps & Omit<PartProps<"span">, "children">;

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
export const stepsOf = (keys: string) => keys.trim().split(/\s+then\s+/i);

/** The keys of one step as words: `["Control", "Shift", "P"]`. */
export function wordsOf(
  step: string,
  apple: boolean,
  names: ShortcutKeysLabels["names"] = {},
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

/**
 * A keyboard shortcut in keys: ⌘ ⇧ P on Apple's systems, Ctrl Shift P elsewhere. A screen reader says
 * "Command, Shift, P". It shows the keys and binds nothing.
 */
export const ShortcutKeys = forwardRef<HTMLElement, ShortcutKeysProps>(function ShortcutKeys(
  { keys, system = "auto", labels, ...props },
  ref,
) {
  const hydrated = useHydrated();
  const apple = system === "auto" ? hydrated && isApple() : system === "apple";
  const { or = "or", then = "then", names } = labels ?? {};
  const all = listOf(keys);
  const between = (word: string) => (
    <span data-slot="shortcut-keys-word" className="text-muted-foreground text-xs">
      {word}
    </span>
  );
  return usePart(
    "span",
    "shortcut-keys",
    "relative inline-flex flex-wrap items-center gap-x-1.5 gap-y-1",
    {
      ...props,
      children: (
        <>
          <span aria-hidden="true" className="contents" data-slot="shortcut-keys-signs">
            {all.map((shortcut, i) => (
              <Fragment key={shortcut}>
                {i > 0 && between(or)}
                {stepsOf(shortcut).map((step, j) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: "g then g" has the same step twice, and steps never move
                  <Fragment key={j}>
                    {j > 0 && between(then)}
                    {/* Ctrl stands before P in every language. */}
                    <span
                      dir="ltr"
                      data-slot="shortcut-keys-step"
                      className="inline-flex items-center gap-1"
                    >
                      {hotkeyParts(step, apple ? "apple" : "other").map((part) => (
                        <Kbd key={part}>{part}</Kbd>
                      ))}
                    </span>
                  </Fragment>
                ))}
              </Fragment>
            ))}
          </span>
          <span data-slot="shortcut-keys-text" className="sr-only">
            {all
              .map((shortcut) =>
                stepsOf(shortcut)
                  .map((step) => wordsOf(step, apple, names).join(", "))
                  .join(` ${then} `),
              )
              .join(` ${or} `)}
          </span>
        </>
      ),
    },
    ref,
  );
});
