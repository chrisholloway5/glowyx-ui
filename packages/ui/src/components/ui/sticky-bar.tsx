"use client";

import { cn } from "cn";
import {
  type CSSProperties,
  type FocusEvent,
  forwardRef,
  type RefObject,
  useCallback,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAttach } from "../../hooks/use-attach.js";
import { useEdgeInset } from "../../hooks/use-edge-inset.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useScrollState } from "../../hooks/use-scroll-state.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { barFocusBottom, barFocusTop } from "../../lib/bar-focus.js";
import { type Space, spaceSteps } from "../../lib/layout-props.js";
import { observeSize } from "../../lib/observe-size.js";
import { popupClasses } from "../../lib/popup-styles.js";

export interface StickyBarOwnProps {
  /** The edge it sticks to. Default "top". */
  edge?: "top" | "bottom" | undefined;
  /**
   * How far from the edge it sticks. "auto" is next to the bars that stick there already. With a length
   * it stands exactly there, and tells the other bars and the page nothing of itself: for a bar in one
   * section of several. A number counts quarter rems. Default "auto".
   */
  offset?: "auto" | Space | undefined;
  /**
   * Its place among the bars at one edge: a lower number is nearer to it, and those with the same one
   * stand as they do in the document. Default 0, and 1 with `stuckOnly`.
   */
  order?: number | undefined;
  /**
   * "plain" has no look, "surface" gets the page's background and a hairline once it sticks, and
   * "floating" is a rounded card that keeps clear of the edge. Default "plain".
   */
  variant?: "plain" | "surface" | "floating" | undefined;
  /** Leaves while people scroll towards the end, and comes back when they turn round. Default false. */
  hideOnScroll?: boolean | undefined;
  /** Shows it only while it sticks. It takes no room in the page. Default false. */
  stuckOnly?: boolean | undefined;
  /** Called when it begins to stick, and when it stops. */
  onStuckChange?: ((stuck: boolean) => void) | undefined;
}
export type StickyBarProps = StickyBarOwnProps & PartProps<"div">;

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

/** Says in development which element keeps a bar from sticking: the browser never does. */
function warnOfClipping(cause: Element) {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    return;
  }
  const { id, className } = cause;
  const name = `<${cause.localName}${id && ` id="${id}"`}${
    typeof className === "string" && className ? ` class="${className}"` : ""
  }>`;
  console.warn(
    `StickyBar: it can't stick, because ${name} around it cuts off what overflows, and so is what it would stick to. Give that element \`overflow: clip\` in place of \`hidden\` or \`auto\`, or move the bar out of it.`,
  );
}

/** Where a bar sticks. */
interface Place {
  /** The element that scrolls, or `null` for the page. */
  scroller: HTMLElement | null;
  /** What keeps it from sticking: an element that cuts off, but doesn't scroll. */
  cause: HTMLElement | null;
}

const isOpen = (overflow: string) => /^(visible|clip|)$/.test(overflow);

const isScroller = ({ overflowX, overflowY }: CSSStyleDeclaration) =>
  !isOpen(overflowX) || !isOpen(overflowY);

/** The element round this one, out of a shadow root too. */
const above = (element: HTMLElement) =>
  element.parentElement ??
  ((element.getRootNode() as Partial<ShadowRoot>).host as HTMLElement | undefined) ??
  null;

/** Sticky holds on to the nearest element that may scroll, whether it does or not. */
function placeOf(bar: HTMLElement): Place {
  const { body, documentElement: page, defaultView: view } = bar.ownerDocument;
  for (let at = above(bar); at && at !== page; at = above(at)) {
    const style = getComputedStyle(at);
    // What the body says about overflow holds for the window, as long as html says nothing.
    if (!isScroller(style) || (at === body && !isScroller(getComputedStyle(page)))) continue;
    const clips =
      style.overflowY === "hidden" ||
      // `overflow-x` alone makes it a scroller too, one as high as its content.
      (at.scrollHeight <= at.clientHeight + 1 && at.offsetHeight > (view?.innerHeight ?? 0));
    return { scroller: at, cause: clips ? at : null };
  }
  return { scroller: null, cause: null };
}

/** The bars at each edge, and how each stands to the others. */
const ranks = {
  top: new Map<RefObject<HTMLElement | null>, number>(),
  bottom: new Map<RefObject<HTMLElement | null>, number>(),
};

/**
 * A fraction that puts a bar where it stands in the document: useEdgeInset goes by who comes first, and
 * a bar that has left and comes back comes last. It is above 0, so that a header with the same order,
 * or a Bottom Nav, stays nearer to the edge. The numbers of the others stay as they are.
 */
function rankOf(bar: RefObject<HTMLElement | null>, edge: "top" | "bottom"): number {
  let nearer = 0;
  let further = Number.POSITIVE_INFINITY;
  for (const [{ current: other }, rank] of ranks[edge]) {
    if (!other || !bar.current) continue;
    const follows =
      (other.compareDocumentPosition(bar.current) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
    if (follows === (edge === "top")) nearer = Math.max(nearer, rank);
    else further = Math.min(further, rank);
  }
  return Number.isFinite(further) ? (nearer + further) / 2 : nearer + 2 ** -20;
}

const pageScroller = (element: HTMLElement) => {
  const { scrollingElement, documentElement } = element.ownerDocument;
  return scrollingElement ?? documentElement;
};

/** For a bar that doesn't follow the scrolling: nothing to listen to. */
const nowhere = { current: null };

/*
 * How it works. These variables stand on the bar:
 * - `--glowyx-sticky-bar-gap`: what it keeps clear of the edge beyond the other bars: its own gap, or
 *   the strip that a phone keeps for itself. It is a margin too, so that useEdgeInset counts it as room.
 * - `--glowyx-sticky-bar-rest`: how far from the edge it sticks. It is also the bar's scroll-margin,
 *   where the script reads it in px: `top` may be on its way while the bar leaves or comes back.
 * - `--glowyx-sticky-bar-height`: its height, from the script.
 */
const edges = {
  top: {
    bar: "[--glowyx-sticky-bar-rest:calc(var(--glowyx-inset-before,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px)))_+_var(--glowyx-sticky-bar-gap))] scroll-mt-(--glowyx-sticky-bar-rest) mt-(--glowyx-sticky-bar-gap)",
    gap: "[--glowyx-sticky-bar-gap:max(var(--glowyx-sticky-bar-clear,0px),calc(env(safe-area-inset-top,0px)_-_var(--glowyx-inset-before,0px)))]",
    held: "top-(--glowyx-sticky-bar-rest)",
    away: "top-[calc(-1*var(--glowyx-sticky-bar-height,8rem)-2rem)]",
    line: "top-(--glowyx-sticky-bar-line,0px)",
    inPlace: "absolute inset-x-0 top-[calc(-1*var(--glowyx-sticky-bar-gap))]",
    surface: "before:top-[calc(-1*var(--glowyx-sticky-bar-gap))] before:bottom-0 before:border-b",
    hidden: "-translate-y-1",
  },
  bottom: {
    bar: "[--glowyx-sticky-bar-rest:calc(var(--glowyx-inset-before,var(--glowyx-inset-bottom,0px))_+_var(--glowyx-sticky-bar-gap)_+_env(keyboard-inset-height,0px))] scroll-mb-(--glowyx-sticky-bar-rest) mb-(--glowyx-sticky-bar-gap)",
    gap: "[--glowyx-sticky-bar-gap:max(var(--glowyx-sticky-bar-clear,0px),calc(env(safe-area-inset-bottom,0px)_-_var(--glowyx-inset-before,0px)))]",
    held: "bottom-(--glowyx-sticky-bar-rest)",
    away: "bottom-[calc(-1*var(--glowyx-sticky-bar-height,8rem)-2rem)]",
    line: "bottom-(--glowyx-sticky-bar-line,0px)",
    inPlace: "absolute inset-x-0 bottom-[calc(-1*var(--glowyx-sticky-bar-gap))]",
    surface: "before:bottom-[calc(-1*var(--glowyx-sticky-bar-gap))] before:top-0 before:border-t",
    hidden: "translate-y-1",
  },
};

const variants = {
  plain: "",
  // A layer of its own, so that it can fade in, and so that it can reach the edge under the gap.
  surface:
    "before:pointer-events-none before:absolute before:inset-x-0 before:-z-1 before:border-border before:bg-background/92 before:opacity-0 before:backdrop-blur-md before:transition-opacity before:duration-150 data-stuck:before:opacity-100 motion-reduce:before:transition-none forced-colors:before:bg-[Canvas]",
  floating: cn(
    "rounded-(--glowyx-sticky-bar-radius,calc(var(--radius)*1.5)) border border-border bg-popover text-popover-foreground [--glowyx-sticky-bar-clear:0.75rem]",
    popupClasses.shadow,
  ),
};

const moves = "transition-[top,bottom] duration-200 motion-reduce:transition-none";

/**
 * A bar that stays in sight while people scroll past its place: filters over a list, a buy button on a
 * phone, jump links. It sticks as long as the element it stands in is in sight, so put it straight into
 * the one that holds what it belongs to. While it sticks it has `data-stuck`, and what is in it can use
 * classes such as `group-data-stuck/sticky-bar:shadow-sm`.
 */
export const StickyBar = forwardRef<HTMLElement, StickyBarProps>(function StickyBar(
  {
    edge = "top",
    offset = "auto",
    stuckOnly = false,
    order = stuckOnly ? 1 : 0,
    variant = "plain",
    hideOnScroll = false,
    onStuckChange,
    onFocus,
    onBlur,
    style,
    ...props
  },
  forwardedRef,
) {
  const bar = useRef<HTMLElement>(null);
  const line = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<Place | null>(null);
  const [rank, setRank] = useState(0);
  const [tall, setTall] = useState(false);
  const [stuck, setStuck] = useState(false);
  const isAuto = offset === "auto";
  const holds = !tall && !place?.cause;

  useIsomorphicLayoutEffect(() => {
    if (!bar.current) return;
    const found = placeOf(bar.current);
    if (found.cause) warnOfClipping(found.cause);
    setPlace(found);
  }, []);
  useIsomorphicLayoutEffect(() => {
    const own = rankOf(bar, edge);
    ranks[edge].set(bar, own);
    setRank(own);
    return () => {
      ranks[edge].delete(bar);
    };
  }, [edge]);
  const scroller = place?.scroller;
  const target = useMemo<RefObject<HTMLElement | null> | undefined>(
    () => (scroller === undefined ? nowhere : scroller ? { current: scroller } : undefined),
    [scroller],
  );

  /** Where it would stand in what scrolls if it didn't stick, in px from the start of that. */
  const natural = useRef({ top: 0, bottom: 0 });
  const known = useRef(false);
  const look = useStableCallback(() => {
    const element = bar.current;
    if (!element || !place) return;
    const box = scroller ?? pageScroller(element);
    const css = getComputedStyle(element);
    const rest = Number.parseFloat(edge === "top" ? css.scrollMarginTop : css.scrollMarginBottom);
    line.current?.style.setProperty("--glowyx-sticky-bar-line", `${rest || 0}px`);
    const past =
      edge === "top"
        ? box.scrollTop + (rest || 0) - natural.current.top
        : natural.current.bottom - (box.scrollTop + box.clientHeight - (rest || 0));
    // Half a pixel: zoomed pages stop between two.
    const now = holds && past > 0.5;
    if (now === known.current) return;
    known.current = now;
    setStuck(now);
    onStuckChange?.(now);
  });

  const measure = useStableCallback(() => {
    const element = bar.current;
    const held = line.current ?? element;
    if (!element || !held || !place) return;
    // At another width another element may scroll, and a panel cuts off only while it opens.
    const found = placeOf(element);
    if (found.scroller !== place.scroller || found.cause !== place.cause) {
      if (found.cause && found.cause !== place.cause) warnOfClipping(found.cause);
      setPlace(found);
      return;
    }
    const box = scroller ?? pageScroller(element);
    // Nothing is painted in between, and it takes the same room either way.
    const { position } = held.style;
    held.style.position = "static";
    const rect = held.getBoundingClientRect();
    held.style.position = position;
    const from = scroller ? scroller.getBoundingClientRect().top + scroller.clientTop : 0;
    const top = rect.top - from + box.scrollTop;
    natural.current = { top, bottom: top + rect.height };
    held.style.setProperty("--glowyx-sticky-bar-height", `${element.offsetHeight}px`);
    // On a phone on its side, or at 400% zoom, it would leave no room to read.
    setTall(box.clientHeight > 0 && element.offsetHeight > box.clientHeight / 2);
    look();
  });

  const { direction, atEnd, subscribe } = useScrollState({ target });
  const watch = useCallback(
    (element: HTMLElement) => {
      if (scroller === undefined) return;
      measure();
      const ends = [observeSize(element, measure), subscribe(look)];
      // What grows above the bar makes one of the elements around both grow.
      for (let at = above(element); at; at = above(at)) {
        ends.push(observeSize(at, measure));
        if (at === scroller) break;
      }
      // A bar before it that leaves, or comes back, moves this one with nobody scrolling: useEdgeInset
      // writes that into the style.
      const moved = new MutationObserver(look);
      moved.observe(element, { attributeFilter: ["style"] });
      ends.push(() => moved.disconnect());
      const view = element.ownerDocument.defaultView;
      view?.addEventListener("resize", measure);
      return () => {
        view?.removeEventListener("resize", measure);
        for (const end of ends) end();
      };
    },
    [scroller, measure, look, subscribe],
  );
  useAttach(bar, watch);
  // A new edge, offset or height limit, with nobody scrolling.
  useIsomorphicLayoutEffect(() => measure(), [measure, edge, offset, variant, holds, place]);

  // Somebody goes through it with the keys. A tap leaves the focus behind too, and doesn't count.
  const [focused, setFocused] = useState(false);
  const away =
    hideOnScroll && stuck && direction === "forward" && !focused && !(edge === "bottom" && atEnd);

  const inset = useEdgeInset(edge, {
    active: isAuto && holds && place !== null && !away,
    order: order + rank,
    container: target,
  });
  const ref = useMergedRefs<HTMLElement>(bar, inset, forwardedRef);

  const at = edges[edge];
  const sticks = cn(
    holds ? "sticky print:static" : "relative",
    holds && moves,
    // One that leaves goes behind those that stay.
    hideOnScroll ? "z-20" : "z-30",
  );
  const element = usePart(
    "div",
    "sticky-bar",
    cn(
      "group/sticky-bar box-border w-full min-w-0 wrap-break-word",
      at.gap,
      at.bar,
      holds && (edge === "top" ? barFocusTop : barFocusBottom),
      stuckOnly
        ? cn(
            at.inPlace,
            "transition-[opacity,visibility,translate] duration-150 motion-reduce:transition-none",
            // Hidden, it is out of the Tab order too. With the focus in it, it waits: that would be nowhere.
            stuck
              ? "visible opacity-100"
              : cn(
                  "invisible opacity-0 has-focus-visible:visible has-focus-visible:translate-y-0 has-focus-visible:opacity-100",
                  at.hidden,
                ),
          )
        : cn(sticks, holds && (away ? at.away : at.held)),
      variants[variant],
      variant === "surface" && at.surface,
      // Else the layer of the surface would be behind the page.
      "isolate",
    ),
    {
      ...props,
      style: {
        ...(isAuto
          ? undefined
          : {
              "--glowyx-sticky-bar-gap": "0px",
              "--glowyx-sticky-bar-rest": spaceSteps(offset, true).base ?? "0px",
            }),
        ...style,
      } as CSSProperties,
      onFocus: (event: FocusEvent<HTMLDivElement>) => {
        setFocused(event.target.matches(":focus-visible"));
        onFocus?.(event);
      },
      onBlur: (event: FocusEvent<HTMLDivElement>) => {
        setFocused(false);
        onBlur?.(event);
      },
    },
    ref,
    {
      "data-edge": edge,
      "data-variant": variant,
      "data-stuck": stuck ? "" : undefined,
      "data-away": away ? "" : undefined,
    },
  );
  if (!stuckOnly) return element;
  return (
    // It is what sticks, and takes no room: the bar hangs from it.
    <div
      ref={line}
      data-slot="sticky-bar-line"
      className={cn(sticks, "h-0 w-full print:hidden", holds && (away ? at.away : at.line))}
    >
      {element}
    </div>
  );
});
