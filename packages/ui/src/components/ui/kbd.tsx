import { Children, type ForwardedRef, forwardRef } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";

export type KbdProps = PartProps<"kbd">;

/** A key or shortcut, set in the keyboard's own type. */
export const Kbd = forwardRef<HTMLElement, KbdProps>(function Kbd(props, ref) {
  // Bare text sits in a block, because Firefox ignores the unicode-bidi of a flex container.
  const text = Children.toArray(props.children).every((child) => typeof child !== "object");
  return usePart(
    "kbd",
    "kbd",
    [
      text ? "inline-block content-center text-center" : "inline-flex",
      // The first two do nothing in the block. They centre the text once a caller makes the key flex.
      "items-center justify-center align-middle h-5 min-w-5 gap-1 whitespace-nowrap rounded-[min(calc(var(--radius)/3),0.375rem)] border border-border bg-muted px-1.5 font-medium font-mono text-foreground text-xs [&>svg]:size-3",
      // The keys of a shortcut keep their order in a right-to-left page, also in an element of their own.
      "[unicode-bidi:plaintext] [&>*]:[unicode-bidi:plaintext] [&:dir(rtl)]:flex-row-reverse",
    ].join(" "),
    props,
    ref as ForwardedRef<HTMLElement>,
  );
});
