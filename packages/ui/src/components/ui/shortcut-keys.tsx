"use client";

import { Fragment, forwardRef } from "react";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { hotkeyParts, isApple } from "../../lib/hotkey.js";
import { listOf, stepsOf, wordsOf } from "../../lib/shortcut-words.js";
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
