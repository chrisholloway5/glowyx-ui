"use client";

import { cn } from "cn";
import { ArrowUpIcon } from "lucide-react";
import {
  forwardRef,
  type MouseEvent,
  type RefObject,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useScrollState } from "../../hooks/use-scroll-state.js";
import { type Space, spaceSteps } from "../../lib/layout-props.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { scrollerOf, scrollToStart } from "../../lib/scroll-to-start.js";
import { focusTarget as moveFocus } from "../../lib/skip-link-target.js";

export interface BackToTopOwnProps {
  /** How far down it may appear, in screens. Default 1.5. */
  showAfter?: number | undefined;
  /**
   * "scroll-up" waits until people turn round, so that it isn't over what they read. "always" is there
   * as soon as they are far enough down. Default "scroll-up".
   */
  showOn?: "scroll-up" | "always" | undefined;
  /** The area that scrolls, when it isn't the page. Put the button last in it. */
  target?: RefObject<HTMLElement | null> | undefined;
  /** What gets the focus after a press. Default: the page's `main`, else its first heading, or the area. */
  focusTarget?: RefObject<HTMLElement | null> | undefined;
  /**
   * "icon" is an arrow, "label" an arrow with words, "progress" an arrow in a ring that fills up on
   * the way down. Default "icon".
   */
  variant?: "icon" | "label" | "progress" | undefined;
  /** Its height: 32, 40 or 44px, and 44px under a finger. Default "md". */
  size?: "sm" | "md" | "lg" | undefined;
  /** At which side it stands. Default "end". */
  align?: "start" | "center" | "end" | undefined;
  /** How far it is from the edges. A number counts quarter rems. Default 4. */
  offset?: Space | undefined;
  /** Its name, and its words with the variant "label". Default "Back to top". */
  label?: string | undefined;
}
export type BackToTopProps = BackToTopOwnProps & Omit<PartProps<"button">, "children">;

const aligns = { start: "justify-start", center: "justify-center", end: "justify-end" };

const squares = {
  sm: "size-(--glowyx-control-sm,--spacing(8)) [&_svg]:size-4",
  md: "size-(--glowyx-control-md,--spacing(10)) [&_svg]:size-4.5",
  lg: "size-(--glowyx-control-lg,--spacing(11)) [&_svg]:size-5",
};
const pills = {
  sm: "min-h-(--glowyx-control-sm,--spacing(8)) px-3 text-[0.8125rem] [&_svg]:size-4",
  md: "min-h-(--glowyx-control-md,--spacing(10)) px-4 text-sm [&_svg]:size-4",
  lg: "min-h-(--glowyx-control-lg,--spacing(11)) px-5 text-base [&_svg]:size-4.5",
};

/** Where the focus goes when nobody says so. */
function startOf(target: BackToTopOwnProps["target"]): (HTMLElement | null)[] {
  if (target) return [target.current];
  return [document.querySelector<HTMLElement>("main, [role=main]"), document.querySelector("h1")];
}

/**
 * A button that shows up far down a page and brings people back to its start. Put it last in `main`: it
 * stands at the bottom of the screen and never lies on the footer below.
 */
export const BackToTop = forwardRef<HTMLElement, BackToTopProps>(function BackToTop(
  {
    showAfter = 1.5,
    showOn = "scroll-up",
    target,
    focusTarget,
    variant = "icon",
    size = "md",
    align = "end",
    offset = 4,
    label = "Back to top",
    onClick,
    style,
    ...props
  },
  forwardedRef,
) {
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(forwardedRef, () => root.current as HTMLElement, []);
  const { direction, subscribe } = useScrollState({ target });
  const still = useReducedMotion();
  const [far, setFar] = useState(false);
  useEffect(
    () =>
      subscribe((progress) => {
        const scroller = scrollerOf(target);
        // Straight to the element: nothing renders while people scroll.
        root.current?.style.setProperty("--glowyx-back-to-top-progress", `${progress}`);
        setFar(!!scroller && scroller.scrollTop > scroller.clientHeight * showAfter);
      }),
    [subscribe, target, showAfter],
  );
  const open = far && (showOn === "always" || direction === "back");
  const room = spaceSteps(offset).base ?? "0px";

  const button = usePart(
    "button",
    "back-to-top",
    cn(
      "pointer-events-auto relative box-border inline-flex cursor-(--glowyx-cursor-action,pointer) items-center justify-center gap-2 rounded-(--glowyx-back-to-top-radius,var(--glowyx-radius-control,calc(var(--radius)*4))) border border-border bg-popover font-medium text-muted-foreground no-underline",
      popupClasses.shadow,
      variant === "label"
        ? cn("min-w-0 py-1 wrap-anywhere", pills[size], "pointer-coarse:min-h-11")
        : cn(squares[size], "pointer-coarse:size-11"),
      // Hidden, it is out of the Tab order too. With the focus on it, it stays.
      "invisible translate-y-2 opacity-0 transition-[opacity,translate,visibility,color,box-shadow] duration-150 data-open:visible data-open:translate-y-0 data-open:opacity-100 focus-visible:visible focus-visible:translate-y-0 focus-visible:opacity-100 motion-reduce:transition-none",
      "hover:text-primary hover:inset-shadow-[0_-0.5rem_0.75rem_-0.5rem_color-mix(in_oklab,var(--glow-1,transparent)_35%,transparent)]",
      "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background",
      "print:hidden [&_svg]:pointer-events-none [&_svg]:shrink-0",
    ),
    {
      ...props,
      onClick: (event: MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        // As a link to #top it would jump, and change the address.
        event.preventDefault();
        const scroller = scrollerOf(target);
        if (!scroller) return;
        // First the focus: else the next Tab would jump back down to where it was.
        const places = focusTarget?.current ? [focusTarget.current] : startOf(target);
        places.some((place) => place && moveFocus(place));
        scrollToStart(scroller, !still);
      },
      children: (
        <>
          {variant === "progress" && (
            <svg
              aria-hidden="true"
              data-slot="back-to-top-ring"
              viewBox="0 0 40 40"
              fill="none"
              className="absolute -inset-px size-[calc(100%+2px)]! -rotate-90"
            >
              <circle
                cx="20"
                cy="20"
                r="19"
                strokeWidth="2"
                pathLength="1"
                strokeDasharray="1 1"
                data-slot="back-to-top-progress"
                className="stroke-(color:--glowyx-back-to-top-fill,--theme(--color-primary)) [stroke-dashoffset:calc(1-var(--glowyx-back-to-top-progress,0))] forced-colors:stroke-[Highlight]"
              />
            </svg>
          )}
          <ArrowUpIcon aria-hidden="true" />
          {variant === "label" && <span data-slot="back-to-top-label">{label}</span>}
        </>
      ),
    },
    root,
    {
      type: "button",
      "aria-label": variant === "label" ? undefined : label,
      "data-variant": variant,
      "data-size": size,
      "data-open": open ? "" : undefined,
      style: { marginBottom: room, marginInline: room, ...style },
    },
  );
  return (
    // As the last thing in what scrolls, it is held at the bottom of the screen and ends where that
    // ends. It takes no room: the button stands above its line.
    <div
      data-slot="back-to-top-place"
      className={cn(
        "pointer-events-none z-30 flex h-0 w-full items-end [position:sticky] bottom-[max(var(--glowyx-inset-bottom,0px),env(safe-area-inset-bottom,0px))] transition-[bottom] duration-150 motion-reduce:transition-none",
        aligns[align],
      )}
    >
      {button}
    </div>
  );
});
