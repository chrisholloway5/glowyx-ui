"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import { forwardRef } from "react";

/** Props of every Card part: a `div`'s props plus Base UI's `render` prop. */
export type CardPartProps = Omit<useRender.ComponentProps<"div">, "ref">;

function cardPart(slot: string, classes: string, displayName: string) {
  const Part = forwardRef<HTMLElement, CardPartProps>(function CardPart(
    { render, className, ...props },
    ref,
  ) {
    const own: Record<string, unknown> = { "data-slot": slot, className: cn(classes, className) };
    return useRender({ defaultTagName: "div", render, ref, props: mergeProps<"div">(own, props) });
  });
  Part.displayName = displayName;
  return Part;
}

export const Card = cardPart(
  "card",
  "flex flex-col gap-5 rounded-xl border border-border bg-card py-6 text-card-foreground shadow-foreground/6 shadow-xs",
  "Card",
);

/** Holds the title and description; puts a `CardAction` in the top-right corner. */
export const CardHeader = cardPart(
  "card-header",
  "grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-1.5 px-6 [&>:not([data-slot=card-action])]:col-start-1",
  "CardHeader",
);

/** A `div` by default; pass `render={<h2 />}` (or any level) to fit the page's outline. */
export const CardTitle = cardPart(
  "card-title",
  "font-semibold text-lg leading-snug tracking-tight",
  "CardTitle",
);

export const CardDescription = cardPart(
  "card-description",
  "text-muted-foreground text-sm",
  "CardDescription",
);

export const CardAction = cardPart(
  "card-action",
  "col-start-2 row-span-2 row-start-1 self-start",
  "CardAction",
);

export const CardContent = cardPart("card-content", "px-6", "CardContent");

export const CardFooter = cardPart("card-footer", "flex items-center gap-3 px-6", "CardFooter");
