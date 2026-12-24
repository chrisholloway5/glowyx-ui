"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { cn } from "cn";
import {
  type CSSProperties,
  cloneElement,
  forwardRef,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { observeSize } from "../../lib/observe-size.js";
import { tabbableIn } from "../../lib/tabbable.js";
import { unwrapElement } from "../../lib/unwrap-element.js";
import { ChevronToggleIcon } from "../icons/chevron-toggle-icon.js";
import { Button, type ButtonProps } from "./button.js";

export interface ShowMoreChangeDetails {
  /**
   * `"trigger-press"`: the button. `"focus"`: something in the hidden part took the focus.
   * `"scroll"`: the browser's search, a link to a place in it or a selection went to the hidden part.
   */
  reason: "trigger-press" | "focus" | "scroll";
  /** The browser's own event. */
  event: Event;
}

export interface ShowMoreOwnProps {
  /** The text or the block. */
  children?: ReactNode | undefined;
  /** How many lines of text stay in sight. Default 4. */
  lines?: number | undefined;
  /** For anything but text: how much stays in sight, in px or as a CSS length. Takes the place of `lines`. */
  height?: number | string | undefined;
  /** Whether all of it shows, when you hold that yourself. */
  open?: boolean | undefined;
  /** Whether it begins open. Default `false`. */
  defaultOpen?: boolean | undefined;
  /** Called when it opens or folds. */
  onOpenChange?: ((open: boolean, details: ShowMoreChangeDetails) => void) | undefined;
  /** The button's words while it is folded. Default "Show more". */
  moreLabel?: string | undefined;
  /** The button's words while it is open. With `false` it can't be folded again. Default "Show less". */
  lessLabel?: string | false | undefined;
  /**
   * Words that only screen readers add to the button's own, such as "about Ana Silva", so that one
   * button can be told from the next.
   */
  hiddenLabel?: string | undefined;
  /** Lets the last lines in sight fade out. Default: `true` with `height`, `false` with `lines`. */
  fade?: boolean | undefined;
  /** Where the button stands. In the centre it has an outline, and lies on the fade. Default `"start"`. */
  align?: "start" | "center" | "end" | undefined;
  /** The size of the button. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** So many lines too many are simply shown: they aren't worth a button. Default 1. */
  tolerance?: number | undefined;
  /** A button of your own, such as `<Button variant="secondary" />`. Without children it gets the words. */
  button?: ReactElement | undefined;
}

export type ShowMoreProps = ShowMoreOwnProps & Omit<PartProps<"div">, keyof ShowMoreOwnProps>;

/** Whether the content needs a button. A server can't know: `null`. */
type Need = boolean | null;

/** Scrolls whatever scrolls around an element until its top is where it was. */
function holdAt(element: Element, top: number): void {
  const page = element.ownerDocument.scrollingElement;
  const offBy = () => element.getBoundingClientRect().top - top;
  for (let at = element.parentElement; at; at = at.parentElement) {
    if (Math.abs(offBy()) < 1) return;
    if (at !== page && /auto|scroll/.test(getComputedStyle(at).overflowY)) {
      at.scrollTop += offBy();
    }
  }
  // "instant", or a page with smooth scrolling would show the way there.
  if (Math.abs(offBy()) >= 1) page?.scrollBy({ top: offBy(), behavior: "instant" });
}

/**
 * What is cut off by no more than this, in px, counts as in sight: a link in the last line may stick
 * out below it. Tab stops there, and the browser's little scroll to it opens nothing.
 */
const SLIVER = 12;

const contentClasses = [
  // Folded, it cuts off what sticks out. The margin leaves room for a focus ring at its edges.
  "-mx-1 -mt-1 box-border px-1 pt-1 not-data-folded:flow-root focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring rounded-sm",
  "data-by-lines:data-folded:line-clamp-(--glowyx-show-more-lines) data-by-height:data-folded:max-h-(--glowyx-show-more-height) data-by-height:data-folded:overflow-hidden",
  // Nobody could open it on paper, or without a script.
  "noscript:line-clamp-none! noscript:max-h-none! print:line-clamp-none! print:max-h-none! print:overflow-visible! print:[mask-image:none]!",
];

const fadeClasses =
  "data-folded:[mask-image:linear-gradient(to_top,transparent,#000_3rem)] forced-colors:[mask-image:none]!";

const looks = {
  start: "self-start",
  center: "self-center",
  end: "self-end",
};
const plainSizes = { sm: "h-6 px-0 text-[0.8125rem]", md: "h-8 px-0 text-sm" };
const outlineSizes = { sm: "h-7 px-3 text-xs", md: "h-8 px-4 text-[0.8125rem]" };

/** Folds a long text or block after some lines, and opens it with a button. */
export const ShowMore = forwardRef<HTMLElement, ShowMoreProps>(function ShowMore(
  {
    children,
    lines = 4,
    height,
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    moreLabel = "Show more",
    lessLabel = "Show less",
    hiddenLabel,
    fade = height !== undefined,
    align = "start",
    size = "md",
    tolerance = 1,
    button,
    ...props
  },
  ref,
) {
  const [open, setOpen] = useControllableState<boolean, [ShowMoreChangeDetails]>({
    value: openProp,
    defaultValue: defaultOpen,
    onValueChange: onOpenChange,
    name: "open",
  });
  const [need, setNeed] = useState<Need>(null);
  const folded = !open && need !== false;
  const byLines = height === undefined;

  const id = useId();
  const content = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const opening = useRef<Animation | undefined>(undefined);

  // ---- What Tab must not reach while it can't be seen. `null` stands for no tabindex of its own.

  const held = useRef(new Map<Element, string | null>());
  const letGo = () => {
    for (const [element, before] of held.current) {
      // Somebody else may have set another one meanwhile.
      if (element.getAttribute("tabindex") !== "-1") continue;
      if (before === null) element.removeAttribute("tabindex");
      else element.setAttribute("tabindex", before);
    }
    held.current.clear();
  };

  /** Measures how tall it is folded and open, and holds what is out of sight. */
  const update = useStableCallback(() => {
    const element = content.current;
    if (!element || !body.current || opening.current || !element.getClientRects().length) return;
    const was = element.hasAttribute("data-folded");
    element.removeAttribute("data-folded");
    const all = element.offsetHeight;
    element.setAttribute("data-folded", "");
    const some = element.offsetHeight;
    if (!was) element.removeAttribute("data-folded");

    const style = getComputedStyle(element);
    const fontSize = Number.parseFloat(style.fontSize) || 16;
    // The lines may be taller than the box's own: those of a heading, or of a class on the text.
    const line = byLines
      ? (some - (Number.parseFloat(style.paddingTop) || 0)) / lines
      : Number.parseFloat(style.lineHeight) || fontSize * 1.5;
    const next = all - some > tolerance * line + 1;
    setNeed(next);

    letGo();
    if (!next || !was) return;
    const end = element.getBoundingClientRect().bottom;
    for (const stop of tabbableIn(body.current)) {
      if (stop.getBoundingClientRect().bottom - end <= SLIVER) continue;
      held.current.set(stop, stop.getAttribute("tabindex"));
      stop.setAttribute("tabindex", "-1");
    }
  });

  // After every render, since any may have brought another text.
  useIsomorphicLayoutEffect(() => {
    // Folded while it still opens: the animation would hold it open to its end, and measuring waits for it.
    const running = opening.current;
    if (folded && running) {
      opening.current = undefined;
      running.cancel();
    }
    update();
  });
  useEffect(() => {
    const element = content.current;
    if (!element || !body.current) return;
    // The one for the width, the other for what grows inside: a picture, a font, more text.
    const stops = [observeSize(element, update), observeSize(body.current, update)];
    // Folded, neither may change its size.
    element.addEventListener("load", update, true);
    const { fonts } = element.ownerDocument;
    fonts?.addEventListener("loadingdone", update);
    return () => {
      for (const stop of stops) stop();
      element.removeEventListener("load", update, true);
      fonts?.removeEventListener("loadingdone", update);
      opening.current?.cancel();
    };
  }, [update]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: it reads refs only, at the very end.
  useEffect(() => letGo, []);

  // ---- Opening and folding.

  const press = (event: MouseEvent<HTMLElement>) => {
    const element = content.current;
    if (!element || event.defaultPrevented) return;
    const { currentTarget } = event;
    const from = element.offsetHeight;
    const { top } = currentTarget.getBoundingClientRect();
    const hadFocus = currentTarget === currentTarget.ownerDocument.activeElement;
    flushSync(() => setOpen(!open, { reason: "trigger-press", event: event.nativeEvent }));
    if (element.offsetHeight < from) {
      holdAt(currentTarget, top);
      return;
    }
    // The button has gone for good. The text it stood under is the best place to go on from.
    if (hadFocus && !currentTarget.isConnected) {
      element.tabIndex = -1;
      element.focus({ preventScroll: true });
      element.addEventListener("blur", () => element.removeAttribute("tabindex"), { once: true });
    }
    if (reduced || element.offsetHeight === from) return;
    const animation = element.animate?.(
      [from, element.offsetHeight].map((height) => ({ height: `${height}px`, overflow: "clip" })),
      { duration: 200, easing: "cubic-bezier(0, 0, 0.2, 1)" },
    );
    if (!animation) return;
    opening.current = animation;
    animation.onfinish = animation.oncancel = () => {
      // The next one may be on its way already.
      if (opening.current !== animation) return;
      opening.current = undefined;
      update();
    };
  };

  /** Something out of sight is wanted, so all of it is shown, and the page goes there. */
  const reveal = (details: ShowMoreChangeDetails) => {
    const element = content.current;
    if (!element || !folded || !need) return;
    // A browser scrolls to it inside the folded box. Once that is open, the page has to.
    const by = element.scrollTop;
    const { top } = element.getBoundingClientRect();
    element.scrollTop = 0;
    flushSync(() => setOpen(true, details));
    if (by > 0) holdAt(element, top - by);
  };

  // ---- Drawing.

  const canFold = lessLabel !== false;
  const shown = need === true ? !open || canFold : need === null && (!open || canFold);
  const label = open && lessLabel ? lessLabel : moreLabel;
  const own = unwrapElement(button) ?? (
    <Button
      variant={align === "center" ? "outline" : "link"}
      size="sm"
      className={cn(
        "mt-1",
        looks[align],
        (align === "center" ? outlineSizes : plainSizes)[size],
        align === "center" && (folded && fade && need ? "-mt-4" : "mt-3"),
      )}
    />
  );
  const { children: words, ...ownProps } = own.props as ButtonProps;
  const control = shown && (
    <div
      data-slot="show-more-action"
      className={cn(
        "relative flex flex-col print:hidden",
        // Its place is kept until it is known whether it is needed.
        need === null && "invisible noscript:hidden",
      )}
    >
      {cloneElement(
        own as ReactElement<ButtonProps>,
        mergeProps<"button">(
          {
            "aria-expanded": open,
            "aria-controls": id,
            onClick: press,
            ...{ "data-slot": "show-more-button" },
          },
          ownProps as object,
        ) as ButtonProps,
        words ?? (
          <>
            <span data-slot="show-more-label">{label}</span>
            {hiddenLabel && (
              <>
                {" "}
                <span data-slot="show-more-hidden-label" className="sr-only">
                  {hiddenLabel}
                </span>
              </>
            )}
            <ChevronToggleIcon on={open} motion="turn" />
          </>
        ),
      )}
    </div>
  );

  return usePart(
    "div",
    "show-more",
    "flex min-w-0 flex-col",
    {
      ...props,
      children: (
        <>
          {/* biome-ignore lint/a11y/noStaticElementInteractions: it hears what happens to things inside. */}
          <div
            ref={content}
            id={id}
            data-slot="show-more-content"
            data-by-lines={byLines ? "" : undefined}
            data-by-height={byLines ? undefined : ""}
            data-folded={folded ? "" : undefined}
            className={cn(contentClasses, fade && need && fadeClasses)}
            style={
              {
                "--glowyx-show-more-lines": byLines ? lines : undefined,
                "--glowyx-show-more-height": typeof height === "number" ? `${height}px` : height,
              } as CSSProperties
            }
            onFocus={({ target, nativeEvent }) => {
              if (held.current.has(target)) reveal({ reason: "focus", event: nativeEvent });
            }}
            onScroll={({ target, currentTarget, nativeEvent }) => {
              // Not that of something inside that scrolls by itself.
              if (target !== currentTarget || !folded) return;
              if (currentTarget.scrollTop > SLIVER)
                reveal({ reason: "scroll", event: nativeEvent });
              else currentTarget.scrollTop = 0;
            }}
          >
            <div ref={body} data-slot="show-more-body" className="w-full min-w-0">
              {children}
            </div>
          </div>
          {control}
        </>
      ),
    },
    ref,
    {
      "data-open": need && open ? "" : undefined,
      "data-closed": need && !open ? "" : undefined,
    },
  );
});
