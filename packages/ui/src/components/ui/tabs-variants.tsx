"use client";

import { cn } from "cn";
import { type ForwardedRef, forwardRef } from "react";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useTabPlace, useTabsIndicator } from "../../lib/tabs-row.js";
import { Badge } from "./badge.js";

export type TabsIndicatorProps = Omit<PartProps<"span">, "children">;

/**
 * Lets the mark of the selected tab glide to the next one. Put it into the TabsList, after the tabs. It
 * takes the look of the list's `variant`.
 */
export const TabsIndicator = forwardRef<HTMLElement, TabsIndicatorProps>(
  function TabsIndicator(props, forwardedRef) {
    const list = useTabsIndicator();
    const ref = useMergedRefs<HTMLElement>(list.ref, forwardedRef);
    return usePart(
      "span",
      "tabs-indicator",
      cn(
        "pointer-events-none absolute -z-1 transition-[left,top,width,height] duration-200 ease-out motion-reduce:transition-none",
        list.classes,
        // There the selected tab is drawn as a selection, by itself.
        "forced-colors:hidden",
      ),
      props,
      ref as unknown as ForwardedRef<HTMLElement>,
      // Until it is placed, and on a server, the tab draws its mark itself.
      { "aria-hidden": true, hidden: true },
    );
  },
);

export interface TabsCountOwnProps {
  /** The count. 0 is shown, `null` isn't. */
  value: number | null | undefined;
  /** The highest number that is written out: above it stands "99+", read out in full. Default 99. */
  max?: number | undefined;
  /** What a screen reader reads for it, such as "12 open". Default: the count in full. */
  label?: string | undefined;
  /** The language of the number. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
}
export type TabsCountProps = TabsCountOwnProps & Omit<PartProps<"span">, "value" | "children">;

/** A count after the words of a `TabsTrigger`. It belongs to the tab's name. */
export const TabsCount = forwardRef<HTMLElement, TabsCountProps>(function TabsCount(
  { value, max = 99, label, locale: ownLocale, className, ...props },
  ref,
) {
  const locale = useFormatLocale(ownLocale);
  const { as } = useTabPlace();
  if (value === null || value === undefined) return null;
  const format = new Intl.NumberFormat(locale);
  return (
    <Badge
      ref={ref}
      data-slot="tabs-count"
      variant="secondary"
      className={cn(
        "min-w-5 justify-center bg-foreground/8 px-1.5 py-0 text-inherit tabular-nums [[data-active]>&]:bg-primary/8 [[data-active]>&]:text-[color-mix(in_oklab,--theme(--color-primary)_75%,--theme(--color-foreground))]",
        as === "menu" && "ms-auto",
        className,
      )}
      {...props}
    >
      <span aria-hidden="true" suppressHydrationWarning>
        {value > max ? `${format.format(max)}+` : format.format(value)}
      </span>
      <span data-slot="tabs-count-name" className="sr-only" suppressHydrationWarning>
        , {label ?? format.format(value)}
      </span>
    </Badge>
  );
});
