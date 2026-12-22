"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import { type ForwardedRef, forwardRef } from "react";

/** Props of every Card part: a `div`'s props plus Base UI's `render` prop. */
export type CardPartProps = Omit<useRender.ComponentProps<"div">, "ref">;

function useCardPart(
  slot: string,
  classes: string,
  { render, className, ...props }: CardPartProps,
  ref: ForwardedRef<HTMLElement>,
) {
  const own: Record<string, unknown> = { "data-slot": slot, className: cn(classes, className) };
  return useRender({ defaultTagName: "div", render, ref, props: mergeProps<"div">(own, props) });
}

export const Card = forwardRef<HTMLElement, CardPartProps>(function Card(props, ref) {
  return useCardPart(
    "card",
    "flex flex-col gap-5 rounded-xl border border-border bg-card py-6 text-card-foreground shadow-foreground/6 shadow-xs",
    props,
    ref,
  );
});

/** Holds the title and description; puts a `CardAction` in the top-right corner. */
export const CardHeader = forwardRef<HTMLElement, CardPartProps>(function CardHeader(props, ref) {
  return useCardPart(
    "card-header",
    "grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-1.5 px-6 [&>:not([data-slot=card-action])]:col-start-1",
    props,
    ref,
  );
});

/** A `div` by default; pass `render={<h2 />}` (or any level) to fit the page's outline. */
export const CardTitle = forwardRef<HTMLElement, CardPartProps>(function CardTitle(props, ref) {
  return useCardPart("card-title", "font-semibold text-lg leading-snug tracking-tight", props, ref);
});

export const CardDescription = forwardRef<HTMLElement, CardPartProps>(
  function CardDescription(props, ref) {
    return useCardPart("card-description", "text-muted-foreground text-sm", props, ref);
  },
);

export const CardAction = forwardRef<HTMLElement, CardPartProps>(function CardAction(props, ref) {
  return useCardPart("card-action", "col-start-2 row-span-2 row-start-1 self-start", props, ref);
});

export const CardContent = forwardRef<HTMLElement, CardPartProps>(function CardContent(props, ref) {
  return useCardPart("card-content", "px-6", props, ref);
});

export const CardFooter = forwardRef<HTMLElement, CardPartProps>(function CardFooter(props, ref) {
  return useCardPart("card-footer", "flex items-center gap-3 px-6", props, ref);
});
