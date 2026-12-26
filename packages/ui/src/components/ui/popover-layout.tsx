"use client";

import { useDirection } from "@base-ui/react/direction-provider";
import { Popover as BasePopover } from "@base-ui/react/popover";
import { cn } from "cn";
import { XIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useOverlayBody } from "../../hooks/use-overlay-body.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { buttonVariants } from "../../lib/button-variants.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { PopoverLayoutContext } from "../../lib/popover-layout-context.js";
import { tabbableIn } from "../../lib/tabbable.js";
import { PopoverClose } from "./popover.js";

/** The popover around a part, also one with a name of its own, such as Confirm Popover's. */
const CONTENT = "[data-slot$=popover-content]";

/** The corner of the default theme, for a browser without styles. */
const CORNER = 16;

/** Where the arrow stands, by the side of the trigger that the popover is on. It is drawn pointing down. */
const arrowSides = {
  top: "[bottom:-6px]",
  bottom: "[top:-6px] rotate-180",
  left: "[right:-9px] -rotate-90",
  right: "[left:-9px] rotate-90",
};

export type PopoverArrowProps = Omit<BasePopover.Arrow.Props, "children">;

/**
 * Points at the trigger, on whichever side the popover has found room. It goes anywhere in a
 * PopoverContent, which moves away from the trigger by the arrow's height.
 */
export const PopoverArrow = forwardRef<HTMLDivElement, PopoverArrowProps>(function PopoverArrow(
  { className, ...props },
  ref,
) {
  const layout = useContext(PopoverLayoutContext);
  if (!layout) throw new Error("Glowyx UI: PopoverArrow must be inside a PopoverContent.");
  const { setArrowPadding } = layout;
  // Base UI places the popover by this direction, not by the one of the page's CSS.
  const direction = useDirection();
  const mark = useRef<HTMLSpanElement>(null);
  /** The box that is placed. The popover itself scrolls, and would cut the arrow off. */
  const [box, setBox] = useState<Element | null>(null);

  useIsomorphicLayoutEffect(() => {
    const popup = mark.current?.closest(CONTENT);
    if (!popup) return;
    setBox(popup.parentElement);
    const corner = Number.parseFloat(getComputedStyle(popup).borderStartStartRadius);
    setArrowPadding(Number.isNaN(corner) ? CORNER : corner);
  }, [setArrowPadding]);
  useIsomorphicLayoutEffect(() => () => setArrowPadding(null), [setArrowPadding]);

  if (!box) return <span ref={mark} hidden data-slot="popover-arrow-mark" />;
  return createPortal(
    <BasePopover.Arrow
      ref={ref}
      data-slot="popover-arrow"
      className={(state) => {
        const { side } = state;
        const place =
          side === "inline-start" || side === "inline-end"
            ? (side === "inline-start") === (direction === "ltr")
              ? "left"
              : "right"
            : side;
        return mergeClassName(
          [
            "pointer-events-none h-[6px] w-[12px]",
            arrowSides[place],
            // It fades with the popover, which stands before it.
            "transition-opacity duration-150 ease-out motion-reduce:transition-none",
            "[:is([data-starting-style],[data-ending-style])~&]:opacity-0",
            // Nothing is left to point at once the trigger is scrolled out of sight.
            "in-data-anchor-hidden:opacity-0",
          ],
          className,
        )(state);
      }}
      {...props}
    >
      {/* The first pixel lies over the popover's own line, and takes it away between the two edges. */}
      <svg
        aria-hidden="true"
        viewBox="0 0 12 6"
        data-slot="popover-arrow-shape"
        className="block size-full overflow-visible fill-popover forced-colors:fill-[Canvas]"
      >
        <path d="M.6-1.1H11.4V-.4L6.9 4.9a1.2 1.2 0 0 1-1.8 0L.6-.4Z" />
        <path
          d="M0-.5H.5L5.1 4.9a1.2 1.2 0 0 0 1.8 0L11.5-.5H12"
          data-slot="popover-arrow-edge"
          className="fill-none stroke-border forced-colors:stroke-[CanvasText]"
        />
      </svg>
    </BasePopover.Arrow>,
    box,
  );
});

export interface PopoverHeaderOwnProps {
  /** Shows an icon button that closes the popover, named by `closeLabel`. Default `false`. */
  showCloseButton?: boolean | undefined;
  /** The name of the close button. Default `"Close"`. */
  closeLabel?: string | undefined;
}

export type PopoverHeaderProps = PopoverHeaderOwnProps & PartProps<"div">;

/** Title and description. Over a PopoverBody it stays while that scrolls. */
export const PopoverHeader = forwardRef<HTMLElement, PopoverHeaderProps>(function PopoverHeader(
  { showCloseButton = false, closeLabel = "Close", children, ...props },
  ref,
) {
  const firstFocus = useContext(PopoverLayoutContext)?.firstFocus;
  const close = useRef<HTMLButtonElement>(null);
  useIsomorphicLayoutEffect(() => {
    if (!firstFocus || !showCloseButton) return;
    firstFocus.current = (popup) => tabbableIn(popup).find((element) => element !== close.current);
    return () => {
      firstFocus.current = null;
    };
  }, [firstFocus, showCloseButton]);

  return usePart(
    "div",
    "popover-header",
    cn(
      "relative flex min-w-0 flex-col gap-1 in-data-[padding=none]:px-4 in-data-[padding=none]:pt-4 in-data-[padding=none]:pb-3",
      showCloseButton && "pe-8 in-data-[padding=none]:pe-12",
    ),
    {
      ...props,
      children: (
        <>
          {children}
          {showCloseButton && (
            <PopoverClose
              ref={close}
              data-slot="popover-header-close"
              aria-label={closeLabel}
              className={cn(
                buttonVariants({ variant: "ghost", size: "icon-sm" }),
                // Level with the first line of the title.
                "absolute -end-1.5 -top-1.5 text-muted-foreground hover:text-foreground in-data-[padding=none]:end-2.5 in-data-[padding=none]:top-2.5",
              )}
            >
              <XIcon aria-hidden="true" />
            </PopoverClose>
          )}
        </>
      ),
    },
    ref,
  );
});

const bodyClasses = [
  // It shrinks before anything else does, and never makes the popover higher than the free space.
  "min-h-0 flex-auto shrink overflow-y-auto overscroll-contain [scrollbar-color:var(--input)_transparent]",
  // Holds hidden text and inputs, which would otherwise make the page longer.
  "relative",
  // It reaches to the popover's edge, so that its lines do too, and nothing in it loses its focus ring.
  "-mx-(--glowyx-popover-padding,1rem) px-(--glowyx-popover-padding,1rem)",
  "-my-[5px] py-1 in-data-[padding=none]:my-0 in-data-[padding=none]:py-0",
  // With nothing over or under it, it takes the popover's own padding. A Form has a hidden line first.
  "[:is([data-slot$=popover-content],[data-slot$=popover-content]>form:first-child)>&:is(:first-child,[data-slot=form-live-error]:first-child+:where(&))]:-mt-(--glowyx-popover-padding,1rem) [:is([data-slot$=popover-content],[data-slot$=popover-content]>form:first-child)>&:is(:first-child,[data-slot=form-live-error]:first-child+:where(&))]:pt-(--glowyx-popover-padding,1rem)",
  "[:is([data-slot$=popover-content],[data-slot$=popover-content]>form:last-child)>&:last-child]:-mb-(--glowyx-popover-padding,1rem) [:is([data-slot$=popover-content],[data-slot$=popover-content]>form:last-child)>&:last-child]:pb-(--glowyx-popover-padding,1rem)",
  // A field that takes focus stops clear of the edges, with room above it for its label.
  "scroll-pt-8 scroll-pb-4",
  // Always there, so that nothing moves when they show.
  "border-y border-transparent transition-[border-color] duration-150 ease-out motion-reduce:transition-none",
  "data-more-above:border-t-border data-more-below:border-b-border",
  // It is a Tab stop while it scrolls with nothing focusable in it. Drawn inside, or it would be cut off.
  "focus-visible:outline-hidden focus-visible:inset-ring-(length:--glowyx-ring-width,3px) focus-visible:inset-ring-ring",
  // As on a phone on its side: head and foot would leave nothing between them, so all of it scrolls.
  "[@media(max-height:24rem)]:shrink-0 [@media(max-height:24rem)]:overflow-visible",
].join(" ");

export type PopoverBodyProps = ComponentPropsWithoutRef<"div">;

/**
 * What scrolls when the popover is higher than the free space, between a PopoverHeader and a
 * PopoverFooter that stay. A form may stand around all three.
 */
export const PopoverBody = forwardRef<HTMLDivElement, PopoverBodyProps>(function PopoverBody(
  { className, ...props },
  ref,
) {
  const [name, setName] = useState<string | undefined>();
  const { ref: body, bodyProps } = useOverlayBody({ labelledBy: name });
  const setBody = useMergedRefs(ref, body);

  // Its title names the body too. The title may come or go, so this looks after every render.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- it ends by itself: the same name is no update
  useEffect(() => {
    const popup = body.current?.closest(CONTENT);
    setName(
      popup?.getAttribute("aria-labelledby") ??
        (popup?.hasAttribute("aria-label") ? popup.id : undefined),
    );
  });

  return (
    <div
      ref={setBody}
      data-slot="popover-body"
      {...bodyProps}
      className={cn(bodyClasses, className)}
      {...props}
    />
  );
});

export type PopoverFooterProps = PartProps<"div">;

/** The buttons, at the end of the line. Under a PopoverBody it stays while that scrolls. */
export const PopoverFooter = forwardRef<HTMLElement, PopoverFooterProps>(
  function PopoverFooter(props, ref) {
    return usePart(
      "div",
      "popover-footer",
      "flex flex-wrap items-center justify-end gap-2 in-data-[padding=none]:px-4 in-data-[padding=none]:pt-3 in-data-[padding=none]:pb-4",
      props,
      ref,
    );
  },
);
