"use client";

import { type ForwardedRef, forwardRef } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";

export type KbdProps = PartProps<"kbd">;

/** A key or shortcut, set in the keyboard's own type. */
export const Kbd = forwardRef<HTMLElement, KbdProps>(function Kbd(props, ref) {
  return usePart(
    "kbd",
    "kbd",
    "inline-flex h-5 min-w-5 items-center justify-center gap-1 whitespace-nowrap rounded-sm border border-border bg-muted px-1.5 font-medium font-mono text-foreground text-xs [&>svg]:size-3",
    props,
    ref as ForwardedRef<HTMLElement>,
  );
});
