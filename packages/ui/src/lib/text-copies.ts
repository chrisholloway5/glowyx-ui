import { createElement, Fragment, type ReactElement, type ReactNode } from "react";

export interface TextCopiesOptions {
  /** The whole text, as a sentence is read. */
  text: string;
  /** The effect's id. The moving copy is marked `data-<piece>-copy`, for its CSS. */
  piece: string;
  /** The same text in loose pieces, as it is seen. */
  children: ReactNode;
  /**
   * Set when the pieces are laid out one by one from left to right, or a right-to-left page would
   * turn the words of an English headline round. `cutInOrder` of text-pieces says when. Default `false`.
   */
  ltr?: boolean | undefined;
}

/**
 * The two copies of a text whose letters stay loose: one that is read aloud, whole, and one that is
 * seen. The element around them has to be `position: relative`, or the first escapes a box that
 * scrolls. It has no state, so a server component can call it. Without text there is nothing.
 */
export function textCopies({
  text,
  piece,
  children,
  ltr = false,
}: TextCopiesOptions): ReactElement | null {
  if (!text.trim()) return null;
  return createElement(
    Fragment,
    null,
    // Selecting takes the copy below, so nobody copies the text twice.
    createElement("span", { className: "glowyx sr-only select-none" }, text),
    createElement(
      "span",
      {
        [`data-${piece}-copy`]: "",
        "aria-hidden": true,
        dir: ltr ? "ltr" : undefined,
        className: "glowyx [text-decoration:inherit]",
      },
      children,
    ),
  );
}
