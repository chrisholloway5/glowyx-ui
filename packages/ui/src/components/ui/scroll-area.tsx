"use client";

import { ScrollArea as BaseScrollArea } from "@base-ui/react/scroll-area";
import { forwardRef } from "react";
import { holdHiddenInputs } from "../../lib/hold-hidden-inputs.js";
import { mergeClassName } from "../../lib/merge-class-name.js";

export interface ScrollAreaProps extends BaseScrollArea.Root.Props {
  /** A ref to the scrolling element, for scrolling it from code. */
  viewportRef?: React.Ref<HTMLDivElement> | undefined;
  /** Called as the content scrolls. Its `currentTarget` is the scrolling element. */
  onScroll?: React.UIEventHandler<HTMLDivElement> | undefined;
}

const scrollbarClasses =
  "flex touch-none select-none p-0.5 data-[orientation=horizontal]:h-2.5 data-[orientation=vertical]:w-2.5";
const thumbClasses =
  "rounded-full bg-input forced-colors:bg-[ButtonText] data-[orientation=horizontal]:h-full data-[orientation=vertical]:w-full";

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
    "aria-label": label,
    "aria-labelledby": labelledBy,
    ...props
  },
  ref,
) {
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
        role={label || labelledBy ? "region" : undefined}
        aria-label={label}
        aria-labelledby={labelledBy}
        className="min-h-0 flex-auto rounded-[inherit] focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
      >
        <BaseScrollArea.Content data-slot="scroll-area-content" className={holdHiddenInputs}>
          {children}
        </BaseScrollArea.Content>
      </BaseScrollArea.Viewport>
      <BaseScrollArea.Scrollbar
        orientation="vertical"
        data-slot="scroll-area-scrollbar"
        // A finger that drags the thumb scrolls, and doesn't move a drawer around the area.
        data-base-ui-swipe-ignore="y"
        className={scrollbarClasses}
      >
        <BaseScrollArea.Thumb data-slot="scroll-area-thumb" className={thumbClasses} />
      </BaseScrollArea.Scrollbar>
      <BaseScrollArea.Scrollbar
        orientation="horizontal"
        data-slot="scroll-area-scrollbar"
        data-base-ui-swipe-ignore="x"
        className={scrollbarClasses}
      >
        <BaseScrollArea.Thumb data-slot="scroll-area-thumb" className={thumbClasses} />
      </BaseScrollArea.Scrollbar>
      <BaseScrollArea.Corner data-slot="scroll-area-corner" />
    </BaseScrollArea.Root>
  );
});
