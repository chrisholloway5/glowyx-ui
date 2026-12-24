"use client";

import { cn } from "cn";
import { type CSSProperties, type ForwardedRef, forwardRef } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import {
  isGiven,
  type Responsive,
  type Space,
  type Steps,
  spaceSteps,
} from "../../lib/layout-props.js";
import { ScrollFade } from "./scroll-fade.js";

export interface SplitLayoutOwnProps {
  /** Where the narrow part stands while both are side by side. Default "end". */
  side?: "start" | "end" | undefined;
  /**
   * How wide the narrow part is, and never more than half. A number counts quarter rems. Default
   * "20rem".
   */
  asideWidth?: Space | undefined;
  /**
   * The width of the layout itself, not of the screen, below which the parts stand one below the other:
   * "sm" 36rem, "md" 44rem, "lg" 56rem. Default "md".
   */
  stackBelow?: "sm" | "md" | "lg" | "never" | undefined;
  /**
   * The room between the parts. Its widths are those of the layout too. Default 8, and 12 from 64rem
   * on.
   */
  gap?: Responsive<Space> | undefined;
  /** Makes two halves, whatever is in them. Default false. */
  equal?: boolean | undefined;
  /** Where the lower part stands up and down beside the higher one. Default "start". */
  align?: "start" | "center" | "stretch" | undefined;
  /** Draws a line between the parts. Default false. */
  divided?: boolean | undefined;
}
export type SplitLayoutProps = SplitLayoutOwnProps & PartProps<"div">;

/*
 * How it works. A box can't ask for its own width, so there are two: the outer one is measured, the
 * inner one laid out. The inner one has `--glowyx-split-layout-on`, which is empty while the parts stand
 * side by side, and invalid while they don't. A value that begins with it holds only in the first case,
 * and its fallback in the other. So one class for each width decides all that changes there.
 */
const folds = {
  sm: "@min-[36rem]:has-[>[data-slot=split-layout-aside]]:[--glowyx-split-layout-on:var(--glowyx-none,)]",
  md: "@min-[44rem]:has-[>[data-slot=split-layout-aside]]:[--glowyx-split-layout-on:var(--glowyx-none,)]",
  lg: "@min-[56rem]:has-[>[data-slot=split-layout-aside]]:[--glowyx-split-layout-on:var(--glowyx-none,)]",
  never: "has-[>[data-slot=split-layout-aside]]:[--glowyx-split-layout-on:var(--glowyx-none,)]",
};

const innerClasses = cn(
  "relative grid min-w-0 [--glowyx-split-layout-on:initial] print:[--glowyx-split-layout-on:initial]!",
  "[grid-template-columns:var(--glowyx-split-layout-columns,minmax(0,1fr))] gap-(--glowyx-split-layout-gap)",
);

const sides = {
  end: "[--glowyx-split-layout-columns:var(--glowyx-split-layout-on)_minmax(0,1fr)_min(var(--glowyx-split-layout-aside),50%)] [--glowyx-split-layout-first:1] [--glowyx-split-layout-second:2]",
  start:
    "[--glowyx-split-layout-columns:var(--glowyx-split-layout-on)_min(var(--glowyx-split-layout-aside),50%)_minmax(0,1fr)] [--glowyx-split-layout-first:2] [--glowyx-split-layout-second:1]",
};
const halves =
  "[--glowyx-split-layout-columns:var(--glowyx-split-layout-on)_minmax(0,1fr)_minmax(0,1fr)]";

/** Out of the flow, but in the place of the second column, or of the second row, half a gap before it. */
const divider = [
  "before:pointer-events-none before:absolute before:hidden before:bg-border before:[print-color-adjust:exact] has-[>[data-slot=split-layout-aside]]:before:block forced-colors:before:bg-[CanvasText]",
  "before:[grid-column-start:var(--glowyx-split-layout-line-column,1)] before:[grid-row-start:var(--glowyx-split-layout-line-row,2)]",
  "[--glowyx-split-layout-line-column:var(--glowyx-split-layout-on)_2] [--glowyx-split-layout-line-row:var(--glowyx-split-layout-on)_1]",
  "[--glowyx-split-layout-line-width:var(--glowyx-split-layout-on)_1px] before:w-(--glowyx-split-layout-line-width,100%)",
  "[--glowyx-split-layout-line-height:var(--glowyx-split-layout-on)_100%] before:h-(--glowyx-split-layout-line-height,1px)",
  "[--glowyx-split-layout-line-start:var(--glowyx-split-layout-on)_calc(var(--glowyx-split-layout-gap)/-2)] before:start-(--glowyx-split-layout-line-start,0px)",
  "[--glowyx-split-layout-line-top:var(--glowyx-split-layout-on)_0px] before:top-(--glowyx-split-layout-line-top,calc(var(--glowyx-split-layout-gap)/-2))",
];

/** One class for each width that has a gap of its own, and a variable that holds it. */
const gapsAt: Record<keyof Steps<string>, string> = {
  base: "[--glowyx-split-layout-gap:var(--glowyx-split-layout-gap-base)]",
  sm: "@min-[40rem]:[--glowyx-split-layout-gap:var(--glowyx-split-layout-gap-sm)]",
  md: "@min-[48rem]:[--glowyx-split-layout-gap:var(--glowyx-split-layout-gap-md)]",
  lg: "@min-[64rem]:[--glowyx-split-layout-gap:var(--glowyx-split-layout-gap-lg)]",
  xl: "@min-[80rem]:[--glowyx-split-layout-gap:var(--glowyx-split-layout-gap-xl)]",
};

const aligns = { start: "items-start", center: "items-center", stretch: "items-stretch" };

/**
 * A main part with a narrower one beside it, which goes below it when the layout itself gets too narrow
 * for both. Write the parts in the order in which they are to be read: that is how they stack.
 */
export const SplitLayout = forwardRef<HTMLElement, SplitLayoutProps>(function SplitLayout(
  {
    side = "end",
    asideWidth = "20rem",
    stackBelow = "md",
    gap,
    equal = false,
    align = "start",
    divided = false,
    children,
    ...props
  },
  ref,
) {
  const given = spaceSteps(gap);
  const gaps = Object.entries({
    base: "2rem",
    ...(isGiven(given) ? given : { lg: "3rem" }),
  }) as [keyof typeof gapsAt, string][];
  return usePart(
    "div",
    "split-layout",
    "@container w-full min-w-0",
    {
      ...props,
      children: (
        <div
          data-slot="split-layout-parts"
          className={cn(
            innerClasses,
            folds[stackBelow],
            gaps.map(([width]) => gapsAt[width]),
            sides[side],
            equal && halves,
            aligns[align],
            divided && divider,
          )}
          style={
            {
              ...Object.fromEntries(
                gaps.map(([width, room]) => [`--glowyx-split-layout-gap-${width}`, room]),
              ),
              "--glowyx-split-layout-aside": spaceSteps(asideWidth).base ?? "20rem",
            } as CSSProperties
          }
        >
          {children}
        </div>
      ),
    },
    ref,
    { "data-side": side, "data-equal": equal ? "" : undefined },
  );
});

export type SplitLayoutMainProps = PartProps<"div">;

/** The wide part. It may get narrower than what is in it, so let a wide table in it scroll by itself. */
export const SplitLayoutMain = forwardRef<HTMLElement, SplitLayoutMainProps>(
  function SplitLayoutMain(props, ref) {
    return usePart(
      "div",
      "split-layout-main",
      "min-w-0 wrap-break-word [--glowyx-split-layout-column:var(--glowyx-split-layout-on)_var(--glowyx-split-layout-first)] [--glowyx-split-layout-row:var(--glowyx-split-layout-on)_1] [grid-column-start:var(--glowyx-split-layout-column,auto)] [grid-row-start:var(--glowyx-split-layout-row,auto)]",
      props,
      ref,
    );
  },
);

export interface SplitLayoutAsideOwnProps {
  /**
   * Keeps it in sight while the main part scrolls past, below the bars at the top. What is higher than
   * the window scrolls by itself. Only while the parts stand side by side. Default false.
   */
  sticky?: boolean | undefined;
}
export type SplitLayoutAsideProps = SplitLayoutAsideOwnProps & PartProps<"aside">;

const stickyClasses =
  "[align-self:var(--glowyx-split-layout-self,auto)] [--glowyx-split-layout-self:var(--glowyx-split-layout-on)_start] [--glowyx-split-layout-position:var(--glowyx-split-layout-on)_sticky] [position:var(--glowyx-split-layout-position,static)] top-[calc(var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))_+_1rem)]";

/**
 * The room for a focus ring, which the box that scrolls would cut off. Stacked it scrolls nothing and
 * takes none: on a page without a margin that would make the page wider than a phone.
 */
const scrollClasses = cn(
  "[--glowyx-split-layout-bleed:var(--glowyx-split-layout-on)_0.375rem] m-[calc(-1*var(--glowyx-split-layout-bleed,0px))] p-(--glowyx-split-layout-bleed,0px) [overflow:var(--glowyx-split-layout-overflow,visible)]! max-h-(--glowyx-split-layout-height,none)",
  "[--glowyx-split-layout-overflow:var(--glowyx-split-layout-on)_auto] [--glowyx-split-layout-height:var(--glowyx-split-layout-on)_calc(100dvh_-_var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))_-_max(var(--glowyx-inset-bottom,0px),env(safe-area-inset-bottom,0px))_-_1.75rem)]",
);

/**
 * The narrow part, straight in the SplitLayout. Name it with `aria-label` or `aria-labelledby`. With
 * `render={<div />}` it is no landmark, for what belongs to the main part, such as the half of a page.
 */
export const SplitLayoutAside = forwardRef<HTMLElement, SplitLayoutAsideProps>(
  function SplitLayoutAside(
    { sticky = false, children, ...props },
    ref: ForwardedRef<HTMLElement>,
  ) {
    const { "aria-label": label, "aria-labelledby": labelledBy } = props;
    return usePart(
      "aside",
      "split-layout-aside",
      cn(
        "min-w-0 wrap-break-word [--glowyx-split-layout-column:var(--glowyx-split-layout-on)_var(--glowyx-split-layout-second)] [--glowyx-split-layout-row:var(--glowyx-split-layout-on)_1] [grid-column-start:var(--glowyx-split-layout-column,auto)] [grid-row-start:var(--glowyx-split-layout-row,auto)]",
        sticky && stickyClasses,
      ),
      {
        ...props,
        children: sticky ? (
          <ScrollFade
            data-slot="split-layout-scroll"
            // Its landmark is the aside. This is only where the arrow keys scroll.
            role={label || labelledBy ? "group" : undefined}
            aria-label={label}
            aria-labelledby={labelledBy}
            size={6}
            className={scrollClasses}
          >
            {children}
          </ScrollFade>
        ) : (
          children
        ),
      },
      ref,
      { "data-sticky": sticky ? "" : undefined },
    );
  },
);
