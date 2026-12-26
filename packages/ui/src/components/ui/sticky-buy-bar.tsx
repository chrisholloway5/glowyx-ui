"use client";

import { cn } from "cn";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type ReactNode,
  type RefObject,
  useEffect,
  useRef,
  useState,
  version,
} from "react";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useEdgeInset } from "../../hooks/use-edge-inset.js";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMediaQuery } from "../../hooks/use-media-query.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { isEditable } from "../../lib/hotkey.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { isFocusable, tabbableIn } from "../../lib/tabbable.js";
import { Image } from "./image.js";

export interface StickyBuyBarProduct {
  name: string;
  /** The address of its picture, or a picture of your own. It goes where there is little room. */
  image?: ReactNode | undefined;
  /** What is chosen, such as "Blue, M". */
  detail?: ReactNode | undefined;
  /** What it costs, usually a `Price`. */
  price?: ReactNode | undefined;
}

export interface StickyBuyBarOwnProps {
  /** The place with the main button. The bar comes once that has gone out of sight at the top. */
  target?: RefObject<Element | null> | undefined;
  /** Hides the bar from where this comes into view, such as the page's footer. */
  endRef?: RefObject<Element | null> | undefined;
  /** What can be bought. */
  product?: StickyBuyBarProduct | undefined;
  /** The button at the end, usually an `AddToCartButton`. */
  action?: ReactNode | undefined;
  /** The edge it keeps to. Default `"bottom"`. */
  side?: "bottom" | "top" | undefined;
  /** `"phone"` is for windows under 48rem wide only. Default `"phone"`. */
  from?: "phone" | "always" | undefined;
  /** Default `false`: from edge to edge. `true` makes it a card a little way off the edges. */
  inset?: boolean | undefined;
  /** The height in pixels of a header of yours that stays at the top. Default `0`. */
  offset?: number | undefined;
  /**
   * `fixed` in the window, or `absolute` at the edge of a positioned box whose content scrolls. Default
   * `"fixed"`.
   */
  strategy?: "fixed" | "absolute" | undefined;
  /** Whether it is there, when you decide that. */
  open?: boolean | undefined;
  /** Whether it is there until `target` has been looked at. Default `false`. */
  defaultOpen?: boolean | undefined;
  /** Called when the page has been scrolled so far that it should come or go. */
  onOpenChange?: ((open: boolean) => void) | undefined;
  /** Names the bar for screen readers. Default "Buy Linen shirt". */
  label?: string | undefined;
  /** Something else instead of `product` and `action`. */
  children?: ReactNode | undefined;
}

export type StickyBuyBarProps = StickyBuyBarOwnProps &
  Omit<ComponentPropsWithoutRef<"section">, keyof StickyBuyBarOwnProps>;

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

let warned = false;
function warnOfTwo() {
  if (warned) return;
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  warned = true;
  console.warn(
    "Glowyx UI: two StickyBuyBars are open at once. Only the one that opened last is shown. Give each a `target` or an `open` of its own, so that one closes before the next opens.",
  );
}

/** The open bars of the window, the last one on top. Each is told whether that is itself. */
const openBars: ((isTop: boolean) => void)[] = [];
const tellBars = () => {
  openBars.forEach((tell, index) => {
    tell(index === openBars.length - 1);
  });
};

/** Further than any page is long. */
const FAR = "9999999px";

/** What scrolls the element: a box around it, or the page. */
function scrollerOf(element: Element): Element | Document {
  const { body, documentElement } = element.ownerDocument;
  for (let at = element.parentElement; at && at !== body; at = at.parentElement) {
    if (at === documentElement) break;
    const isScroller = /auto|scroll|overlay/.test(getComputedStyle(at).overflowY);
    if (isScroller && at.scrollHeight > at.clientHeight) return at;
  }
  return element.ownerDocument;
}

/**
 * Whether the element has gone out at the top, or for `end` whether it has come in at the bottom. The
 * room that is looked at has no end on the other side, so that a jump right past the element counts too.
 */
function watch(
  element: Element,
  kind: "gone" | "end",
  offset: number,
  tell: (is: boolean) => void,
): () => void {
  if (typeof IntersectionObserver === "undefined") return () => {};
  const observer = new IntersectionObserver(
    (entries) => {
      const isIn = entries[entries.length - 1]?.isIntersecting ?? false;
      // What isn't drawn is nowhere, and not above.
      const isDrawn = element.checkVisibility?.() !== false;
      tell(isDrawn && (kind === "end" ? isIn : !isIn));
    },
    {
      // The document and not the default, which leaves out the margins in a frame.
      root: scrollerOf(element),
      rootMargin: kind === "end" ? `${FAR} ${FAR} 0px ${FAR}` : `${-offset}px ${FAR} ${FAR} ${FAR}`,
    },
  );
  observer.observe(element);
  return () => observer.disconnect();
}

/** The element of a ref, also when it comes later than this component. */
function useElementOf(ref: RefObject<Element | null> | undefined): Element | null {
  const [element, setElement] = useState<Element | null>(null);
  // eslint-disable-next-line -- after every render: nothing tells of another element in a ref
  useEffect(() => setElement(ref?.current ?? null));
  return element;
}

/** Whether somebody types outside `bar` with a keyboard on the screen, which leaves no room for a bar. */
function useTyping(bar: RefObject<HTMLElement | null>, enabled: boolean): boolean {
  const [isTyping, setIsTyping] = useState(false);
  const isTouch = useMediaQuery("(pointer: coarse)");
  const isOn = isTouch && enabled;
  useEffect(() => {
    if (!isOn) return;
    const look = (target: EventTarget | null) =>
      setIsTyping(isEditable(target) && !bar.current?.contains(target as Node));
    const onFocusIn = (event: FocusEvent) => look(event.composedPath()[0] ?? null);
    const onFocusOut = () => setIsTyping(false);
    look(document.activeElement);
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    return () => {
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
    };
  }, [isOn, bar]);
  return isOn && isTyping;
}

const inert = { inert: Number.parseInt(version, 10) < 19 ? "" : true } as object;

const places = {
  fixed: {
    bottom: "fixed bottom-[var(--glowyx-inset-before,0px)]",
    top: "fixed",
  },
  absolute: { bottom: "absolute bottom-0", top: "absolute" },
};
const away = { bottom: "translate-y-full", top: "-translate-y-full" };

/** The bar's room, and that of the phone's own bar where no other bar stands between the two. */
const safe = {
  bottom: "pb-[max(0px,env(safe-area-inset-bottom)-var(--glowyx-inset-before,0px))]",
  top: "pt-[max(0px,env(safe-area-inset-top)-var(--glowyx-inset-before,0px))]",
};

const safeInset = {
  bottom: "pb-[calc(0.75rem+max(0px,env(safe-area-inset-bottom)-var(--glowyx-inset-before,0px)))]",
  top: "pt-[calc(0.75rem+max(0px,env(safe-area-inset-top)-var(--glowyx-inset-before,0px)))]",
};

/**
 * Keeps the way to buy at hand once the main button has been scrolled out of sight. It comes when that
 * has gone at the top, not while it is still to come, and it goes when the button is back. A server
 * draws nothing, unless it is open from the start at every width: the main button is there.
 */
export const StickyBuyBar = forwardRef<HTMLElement, StickyBuyBarProps>(function StickyBuyBar(
  {
    target,
    endRef,
    product,
    action,
    side = "bottom",
    from = "phone",
    inset = false,
    offset = 0,
    strategy = "fixed",
    open: givenOpen,
    defaultOpen = false,
    onOpenChange,
    label = product ? `Buy ${product.name}` : "Buy",
    className,
    style,
    children,
    ...props
  },
  forwardedRef,
) {
  const [open, setOpen] = useControllableState({
    value: givenOpen,
    defaultValue: defaultOpen,
    onValueChange: onOpenChange,
    name: "open",
  });
  const isHydrated = useHydrated();
  const isWide = useMediaQuery("(min-width: 48rem)");
  // A server doesn't know the window, so it draws only what is open at every width.
  const isDrawn = from === "always" ? isHydrated || open : isHydrated && !isWide;

  const main = useElementOf(target);
  const end = useElementOf(endRef);
  const scroller = useRef<HTMLElement | null>(null);
  const [hasScroller, setHasScroller] = useState(false);
  const seen = useRef({ gone: false, end: false });
  useEffect(() => {
    if (!main) return;
    const tell = (part: "gone" | "end") => (is: boolean) => {
      seen.current[part] = is;
      setOpen(seen.current.gone && !seen.current.end);
    };
    const box = scrollerOf(main);
    scroller.current = box === main.ownerDocument ? null : (box as HTMLElement);
    setHasScroller(scroller.current !== null);
    seen.current = { gone: false, end: false };
    const stops = [watch(main, "gone", offset, tell("gone"))];
    if (end) stops.push(watch(end, "end", 0, tell("end")));
    return () => {
      for (const stop of stops) stop();
    };
  }, [main, end, offset, setOpen]);

  const bar = useRef<HTMLElement>(null);
  const isFixed = strategy === "fixed";
  const [isTop, setIsTop] = useState(true);
  const isStacked = open && isDrawn && isFixed;
  useEffect(() => {
    if (!isStacked) return;
    openBars.push(setIsTop);
    if (openBars.length > 1) warnOfTwo();
    tellBars();
    return () => {
      openBars.splice(openBars.indexOf(setIsTop), 1);
      tellBars();
    };
  }, [isStacked]);
  const isTyping = useTyping(bar, isStacked && side === "bottom");
  const isShown = open && isDrawn && !isTyping && (isTop || !isStacked);

  // What gets the focus scrolls clear of the bar, in the page or in the box that scrolls.
  const setInset = useEdgeInset(side, {
    active: isShown && (isFixed || hasScroller),
    order: 1,
    container: isFixed ? undefined : scroller,
  });
  const setBar = useMergedRefs(forwardedRef, bar, setInset);

  // Before the browser takes the focus out of what is inert, and leaves it nowhere.
  useIsomorphicLayoutEffect(() => {
    const element = bar.current;
    const root = element?.getRootNode() as Document | ShadowRoot | undefined;
    if (isShown || !element?.contains(root?.activeElement ?? null)) return;
    const place = target?.current;
    if (!place) return;
    const next = isFocusable(place) ? (place as HTMLElement) : tabbableIn(place)[0];
    next?.focus({ preventScroll: true });
  }, [isShown, target]);

  if (!isDrawn) return null;
  return (
    <section
      ref={setBar}
      aria-label={label}
      data-slot="sticky-buy-bar"
      data-side={side}
      data-open={isShown ? "" : undefined}
      data-inset={inset ? "" : undefined}
      {...(!isShown && inert)}
      className={cn(
        "inset-x-0 z-30 box-border transition-[translate,opacity,visibility] duration-200 ease-out motion-reduce:transition-none print:hidden",
        places[strategy][side],
        inset && "pointer-events-none p-3",
        inset && isFixed && !offset && safeInset[side],
        !isShown && ["invisible opacity-0", away[side]],
        className,
      )}
      style={
        side === "top"
          ? {
              top: isFixed ? `calc(var(--glowyx-inset-before, 0px) + ${offset}px)` : offset,
              ...style,
            }
          : style
      }
      {...props}
    >
      <div
        data-slot="sticky-buy-bar-surface"
        className={cn(
          "@container pointer-events-auto border-border bg-popover/92 text-popover-foreground backdrop-blur-md",
          inset
            ? [
                "rounded-(--glowyx-sticky-buy-bar-radius,--theme(--radius-xl)) border",
                popupClasses.shadow,
              ]
            : [
                isFixed && !offset && safe[side],
                side === "bottom"
                  ? "border-t shadow-[0_-0.5rem_1.5rem_-1rem_oklch(0.18_0.02_265_/_0.35)]"
                  : "border-b shadow-[0_0.5rem_1.5rem_-1rem_oklch(0.18_0.02_265_/_0.35)]",
              ],
        )}
      >
        <div
          data-slot="sticky-buy-bar-row"
          className={cn(
            "mx-auto flex min-h-(--glowyx-sticky-buy-bar-height,--spacing(16)) w-full max-w-(--glowyx-sticky-buy-bar-width,--theme(--container-7xl)) items-center gap-3 py-2.5",
            inset ? "px-3" : "px-4",
          )}
        >
          {children ?? (
            <>
              {product && <Product {...product} />}
              {action && (
                <div data-slot="sticky-buy-bar-action" className="ms-auto max-w-[60%] shrink-0">
                  {action}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
});

function Product({ name, image, detail, price }: StickyBuyBarProduct) {
  // Decoration, as the name stands beside it.
  const picture =
    typeof image === "string" ? (
      <Image src={image} alt="" ratio={1} frame="line" className="size-full rounded-md" />
    ) : (
      image
    );
  return (
    <>
      {picture && (
        <span
          aria-hidden="true"
          data-slot="sticky-buy-bar-picture"
          className="block size-(--glowyx-sticky-buy-bar-picture-size,--spacing(10)) shrink-0 overflow-hidden rounded-md *:size-full @max-[22rem]:hidden"
        >
          {picture}
        </span>
      )}
      {/* The price stands at the end, and below the name where there is less room. */}
      <div
        data-slot="sticky-buy-bar-product"
        className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 @max-lg:grid-cols-[auto_minmax(0,1fr)] @max-lg:gap-x-2"
      >
        <span
          data-slot="sticky-buy-bar-name"
          className={cn(
            "truncate font-medium text-sm leading-5 @max-lg:col-span-2",
            // Alone it stands in the middle, beside the price.
            detail == null && "row-span-2 @max-lg:row-span-1",
          )}
        >
          {name}
        </span>
        {price != null && (
          <span
            data-slot="sticky-buy-bar-price"
            className="col-start-2 row-span-2 row-start-1 font-semibold leading-5 @max-lg:col-start-1 @max-lg:row-span-1 @max-lg:row-start-2 @max-lg:text-sm @max-lg:**:text-sm"
          >
            {price}
          </span>
        )}
        {detail != null && (
          <span
            data-slot="sticky-buy-bar-detail"
            className="col-start-1 row-start-2 truncate text-muted-foreground text-xs leading-5 @max-lg:col-start-2"
          >
            {detail}
          </span>
        )}
      </div>
    </>
  );
}
