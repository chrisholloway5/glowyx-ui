import { cn } from "cn";
import { forwardRef } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { layoutWriter, type Responsive, type Space, spaceSteps } from "../../lib/layout-props.js";

export interface ContainerOwnProps {
  /**
   * The most room its content takes: "prose" 65 characters, "sm" 40rem, "md" 56rem, "lg" 72rem,
   * "xl" 90rem, "full" all there is. Default "lg".
   */
  size?: "prose" | "sm" | "md" | "lg" | "xl" | "full" | undefined;
  /**
   * The least room at both sides. A phone's notch is always kept clear. Default 4, 6 from sm and 8
   * from lg on.
   */
  gutter?: Responsive<Space> | undefined;
  /** Where it stands when there is more room than it takes. Default "center". */
  align?: "center" | "start" | undefined;
  /** Makes it the container that a Stack with `respondTo="container"` goes by. Default false. */
  measured?: boolean | undefined;
}
export type ContainerProps = ContainerOwnProps & PartProps<"div">;

/*
 * How it works. The room at the sides is padding, so any layout may stand inside. These variables come
 * down to the parts in it:
 * - `--glowyx-container-outer`: 0 for what is in a Container. One in another adds no room of its own.
 * - `--glowyx-container-side`: the room at each side of this one, so 0 in the inner one.
 * - `--glowyx-container-reach`: the room at each side of the outermost one, as far as a bleed goes.
 */
const containerClasses = cn(
  "box-border w-full min-w-0 wrap-break-word",
  // Both sides are as wide as the wider notch, or the content would be off the middle.
  "[--glowyx-container-side:calc(max(var(--glowyx-container-gutter),env(safe-area-inset-left,0px),env(safe-area-inset-right,0px))*var(--glowyx-container-outer,1))]",
  "[:where(&:not([data-slot=container]_*))]:[--glowyx-container-reach:var(--glowyx-container-side)]",
  "*:[--glowyx-container-outer:0]",
  "max-w-[calc(var(--glowyx-container-width)+2*var(--glowyx-container-side))] px-(--glowyx-container-side)",
  // For a bleed to the screen it becomes a grid, whose outer columns are the room at the sides. Not
  // 100vw, which counts the scrollbar in and makes the page scroll sideways.
  "has-[>[data-reach=screen]]:grid has-[>[data-reach=screen]]:max-w-none has-[>[data-reach=screen]]:gap-x-0 has-[>[data-reach=screen]]:px-0",
  // What stands beside such a bleed is told by its sibling and not by the Container, or the browser
  // would look at all of the page in it again whenever anything comes or goes.
  "[&>:where(&>*):is([data-reach=screen]~*,:has(~[data-reach=screen]))]:col-[content] [&>[data-reach=screen][data-reach]]:col-[screen]",
  // In an inner Container the room of the outer one is beyond the grid.
  "[&>[data-reach=screen][data-reach]]:mx-[calc(var(--glowyx-container-side)-var(--glowyx-container-reach,0px))]",
);

const sizes = {
  prose: "[--glowyx-container-width:var(--glowyx-width-prose,65ch)]",
  sm: "[--glowyx-container-width:40rem]",
  md: "[--glowyx-container-width:56rem]",
  lg: "[--glowyx-container-width:var(--glowyx-width-page,72rem)]",
  xl: "[--glowyx-container-width:var(--glowyx-width-wide,90rem)]",
  full: "[--glowyx-container-width:100%]",
};

/** With the padding of an inset bleed to the screen, which ends where the content column does. */
const aligns = {
  center:
    "mx-auto has-[>[data-reach=screen]]:grid-cols-[[screen-start]_minmax(var(--glowyx-container-side),1fr)_[content-start]_minmax(0,var(--glowyx-container-width))_[content-end]_minmax(var(--glowyx-container-side),1fr)_[screen-end]] *:data-[reach=screen]:[--glowyx-container-start:max(var(--glowyx-container-side),(100%-var(--glowyx-container-width))/2)] *:data-[reach=screen]:[--glowyx-container-end:var(--glowyx-container-start)]",
  start:
    "me-auto has-[>[data-reach=screen]]:grid-cols-[[screen-start]_var(--glowyx-container-side)_[content-start]_minmax(0,var(--glowyx-container-width))_[content-end]_minmax(var(--glowyx-container-side),1fr)_[screen-end]] *:data-[reach=screen]:[--glowyx-container-start:var(--glowyx-container-side)] *:data-[reach=screen]:[--glowyx-container-end:max(var(--glowyx-container-side),100%-var(--glowyx-container-width)-var(--glowyx-container-side))]",
};

/**
 * Keeps what is in it at a readable width, with room at the sides. Only the width is its business: the
 * space above and below comes from what is in it, or from a Stack. In another Container it adds no
 * second margin.
 */
export const Container = forwardRef<HTMLElement, ContainerProps>(function Container(
  { size = "lg", gutter, align = "center", measured = false, ...props },
  ref,
) {
  const { classes, style, write } = layoutWriter();
  const own = write("container-gutter", "", spaceSteps(gutter), "1rem");
  return usePart(
    "div",
    "container",
    cn(
      containerClasses,
      sizes[size],
      aligns[align],
      !own &&
        "[--glowyx-container-gutter:var(--glowyx-pad-page,1rem)] sm:[--glowyx-container-gutter:var(--glowyx-pad-page,1.5rem)] lg:[--glowyx-container-gutter:var(--glowyx-pad-page,2rem)]",
      measured && "@container",
      classes,
    ),
    props,
    ref,
    { "data-size": size, "data-align": align, ...(own ? { style } : {}) },
  );
});

export interface ContainerBleedOwnProps {
  /**
   * How far it goes: "gutter" over the room at the sides, so to the edges of a phone, "screen" over
   * the whole width of what the Container stands in. For "screen" it has to be a child of the
   * Container itself; further in it goes as far as "gutter". Default "gutter".
   */
  reach?: "gutter" | "screen" | undefined;
  /** Gives its content the room at the sides back: only the background goes further. Default false. */
  inset?: boolean | undefined;
}
export type ContainerBleedProps = ContainerBleedOwnProps & PartProps<"div">;

/** A part of a Container that goes over its margins: a picture, a band of colour, a row that scrolls. */
export const ContainerBleed = forwardRef<HTMLElement, ContainerBleedProps>(function ContainerBleed(
  { reach = "gutter", inset = false, ...props },
  ref,
) {
  return usePart(
    "div",
    "container-bleed",
    cn(
      "box-border min-w-0 mx-[calc(-1*var(--glowyx-container-reach,0px))]",
      // What the Container told this one isn't for a bleed further in.
      "*:[--glowyx-container-end:initial] *:[--glowyx-container-start:initial]",
      inset
        ? "ps-[calc(var(--glowyx-container-start,var(--glowyx-container-side,0px))+var(--glowyx-container-reach,0px)-var(--glowyx-container-side,0px))] pe-[calc(var(--glowyx-container-end,var(--glowyx-container-side,0px))+var(--glowyx-container-reach,0px)-var(--glowyx-container-side,0px))]"
        : // At the edge of the screen again, a Container in it needs its margin.
          "*:[--glowyx-container-outer:1]",
    ),
    props,
    ref,
    { "data-reach": reach, "data-inset": inset ? "" : undefined },
  );
});
