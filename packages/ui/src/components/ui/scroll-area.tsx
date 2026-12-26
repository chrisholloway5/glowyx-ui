"use client";

import { ScrollArea as BaseScrollArea } from "@base-ui/react/scroll-area";
import { cn } from "cn";
import { forwardRef } from "react";
import { holdHiddenInputs } from "../../lib/hold-hidden-inputs.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { ScrollFade } from "./scroll-fade.js";

export interface ScrollAreaProps extends BaseScrollArea.Root.Props {
  /**
   * Fades the edges with more behind them: `"mask"` lets the content melt away, `"shadow"` lays a soft
   * shade over it, `"line"` draws a hairline. Default: none, or `"mask"` with `scrollbar="hidden"`.
   */
  fade?: "mask" | "shadow" | "line" | undefined;
  /**
   * When the scrollbar shows: `"always"` while there is overflow, `"hover"` under the pointer and
   * during scrolling, `"hidden"` never. Default `"always"`.
   */
  scrollbar?: "always" | "hover" | "hidden" | undefined;
  /** How thick the scrollbar is: `"sm"` 4px, `"md"` 6px. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** A ref to the scrolling element, for scrolling it from code. */
  viewportRef?: React.Ref<HTMLDivElement> | undefined;
  /** Called as the content scrolls. Its `currentTarget` is the scrolling element. */
  onScroll?: React.UIEventHandler<HTMLDivElement> | undefined;
}

const scrollbarClasses = "flex touch-none select-none p-0.5";
const scrollbarSizes = {
  sm: "data-[orientation=horizontal]:h-(--glowyx-scroll-area-bar-size,--spacing(2)) data-[orientation=vertical]:w-(--glowyx-scroll-area-bar-size,--spacing(2))",
  md: "data-[orientation=horizontal]:h-(--glowyx-scroll-area-bar-size,--spacing(2.5)) data-[orientation=vertical]:w-(--glowyx-scroll-area-bar-size,--spacing(2.5))",
};
// Out of sight it lets the pointer through to what it covers.
const onHover =
  "pointer-events-none opacity-0 transition-opacity duration-150 data-hovering:pointer-events-auto data-hovering:opacity-100 data-scrolling:pointer-events-auto data-scrolling:opacity-100 motion-reduce:transition-none";
const thumbClasses =
  "rounded-(--glowyx-scroll-area-thumb-radius,calc(infinity*1px)) bg-input forced-colors:bg-[ButtonText] data-[orientation=horizontal]:h-full data-[orientation=vertical]:w-full";

/**
 * A scrolling region with a slim scrollbar drawn in the theme. The caller sets its size, as in
 * `className="h-72"` or `max-h-72`. Its scrollbar shows whenever there is overflow. It cuts off what
 * reaches past its edge, focus rings included, so pad content that holds controls.
 *
 * `aria-label` and `aria-labelledby` name the scrolling element, which takes the focus, and make it a
 * region. Every other prop goes to the root.
 */
export const ScrollArea = forwardRef<HTMLDivElement, ScrollAreaProps>(function ScrollArea(
  {
    className,
    children,
    viewportRef,
    onScroll,
    scrollbar = "always",
    fade = scrollbar === "hidden" ? "mask" : undefined,
    size = "md",
    "aria-label": label,
    "aria-labelledby": labelledBy,
    ...props
  },
  ref,
) {
  const barClasses = cn(scrollbarClasses, scrollbarSizes[size], scrollbar === "hover" && onHover);
  return (
    <BaseScrollArea.Root
      ref={ref}
      data-slot="scroll-area"
      className={mergeClassName(["relative flex min-h-0 flex-col"], className)}
      {...props}
    >
      <BaseScrollArea.Viewport
        ref={viewportRef}
        // The viewport scrolls, not the root, and React's scroll event doesn't bubble.
        onScroll={onScroll}
        data-slot="scroll-area-viewport"
        render={fade && <ScrollFade axis="both" variant={fade} />}
        role={label || labelledBy ? "region" : undefined}
        aria-label={label}
        aria-labelledby={labelledBy}
        className="peer/viewport min-h-0 flex-auto rounded-[inherit] focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring forced-colors:focus-visible:-outline-offset-2"
      >
        <BaseScrollArea.Content data-slot="scroll-area-content" className={holdHiddenInputs}>
          {children}
        </BaseScrollArea.Content>
      </BaseScrollArea.Viewport>
      {/* Content that is placed and has a ground of its own covers the viewport's outline, which is the ring there. */}
      <span
        aria-hidden="true"
        className="glowyx pointer-events-none absolute inset-0 z-10 hidden rounded-[inherit] border-2 border-[Highlight] forced-colors:peer-focus-visible/viewport:block"
      />
      {scrollbar !== "hidden" && (
        <>
          <BaseScrollArea.Scrollbar
            orientation="vertical"
            data-slot="scroll-area-scrollbar"
            // A finger that drags the thumb scrolls, and doesn't move a drawer around the area.
            data-base-ui-swipe-ignore="y"
            className={barClasses}
          >
            <BaseScrollArea.Thumb data-slot="scroll-area-thumb" className={thumbClasses} />
          </BaseScrollArea.Scrollbar>
          <BaseScrollArea.Scrollbar
            orientation="horizontal"
            data-slot="scroll-area-scrollbar"
            data-base-ui-swipe-ignore="x"
            className={barClasses}
          >
            <BaseScrollArea.Thumb data-slot="scroll-area-thumb" className={thumbClasses} />
          </BaseScrollArea.Scrollbar>
        </>
      )}
      <BaseScrollArea.Corner data-slot="scroll-area-corner" />
    </BaseScrollArea.Root>
  );
});
