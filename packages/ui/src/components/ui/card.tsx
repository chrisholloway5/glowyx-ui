"use client";

import { cn } from "cn";
import { forwardRef } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { holdHiddenInputs } from "../../lib/hold-hidden-inputs.js";

/** Props of every Card part: a `div`'s props plus Base UI's `render` prop. */
export type CardPartProps = PartProps<"div">;

export const Card = forwardRef<HTMLElement, CardPartProps>(function Card(props, ref) {
  return usePart(
    "div",
    "card",
    cn(
      holdHiddenInputs,
      "flex flex-col gap-5 rounded-xl border border-border bg-card py-6 text-card-foreground shadow-foreground/6 shadow-xs",
    ),
    props,
    ref,
  );
});

/** Holds the title and description; puts a `CardAction` in the top-right corner. */
export const CardHeader = forwardRef<HTMLElement, CardPartProps>(function CardHeader(props, ref) {
  return usePart(
    "div",
    "card-header",
    "grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-1.5 px-6 [&>:not([data-slot=card-action])]:col-start-1",
    props,
    ref,
  );
});

/** A `div` by default; pass `render={<h2 />}` (or any level) to fit the page's outline. */
export const CardTitle = forwardRef<HTMLElement, CardPartProps>(function CardTitle(props, ref) {
  return usePart(
    "div",
    "card-title",
    "font-semibold text-lg leading-snug tracking-tight",
    props,
    ref,
  );
});

export const CardDescription = forwardRef<HTMLElement, CardPartProps>(
  function CardDescription(props, ref) {
    return usePart("div", "card-description", "text-muted-foreground text-sm", props, ref);
  },
);

export const CardAction = forwardRef<HTMLElement, CardPartProps>(function CardAction(props, ref) {
  return usePart("div", "card-action", "col-start-2 row-span-2 row-start-1 self-start", props, ref);
});

export const CardContent = forwardRef<HTMLElement, CardPartProps>(function CardContent(props, ref) {
  return usePart("div", "card-content", "px-6", props, ref);
});

export const CardFooter = forwardRef<HTMLElement, CardPartProps>(function CardFooter(props, ref) {
  return usePart("div", "card-footer", "flex items-center gap-3 px-6", props, ref);
});
