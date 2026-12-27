"use client";

import { cn } from "cn";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import {
  type CSSProperties,
  createContext,
  type FocusEvent,
  forwardRef,
  type MouseEvent,
  type ReactElement,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAttach } from "../../hooks/use-attach.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useScrollState } from "../../hooks/use-scroll-state.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { buttonVariants } from "../../lib/button-variants.js";
import {
  layoutWriter,
  type RespondTo,
  type Responsive,
  type Space,
  spaceSteps,
  stepsOf,
} from "../../lib/layout-props.js";
import { observeSize } from "../../lib/observe-size.js";
import { tabbableIn } from "../../lib/tabbable.js";

export interface ScrollRowOwnProps {
  /** What is in the row, such as "New arrivals". It names the region and its arrows. */
  label: string;
  /** The room between the items. A number counts quarter rems. Default 4. */
  gap?: Responsive<Space> | undefined;
  /** How wide each item is, at most as wide as the row. "auto" is as wide as its content. Default "auto". */
  itemWidth?: Responsive<Space | "auto"> | undefined;
  /** How many items the row shows, in place of `itemWidth`. With 2.2 a piece of the third one peeps in. */
  perView?: Responsive<number> | undefined;
  /** What the widths in the other props are widths of. Default "screen". */
  respondTo?: RespondTo | undefined;
  /** Where an item comes to rest after a swipe. Default "none", wherever it stops. */
  snap?: "none" | "start" | "center" | undefined;
  /**
   * "sides" shows them over both ends to people with a mouse, "header" in a line above, beside `label`
   * as a heading, and "none" leaves them out, or to you. Default "sides".
   */
  arrows?: "none" | "sides" | "header" | undefined;
  /** The level of the heading with the arrows "header". Default 2. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
  /** Fades an item that is cut at the edge. Default true. */
  fade?: boolean | undefined;
  /** Shows the browser's scrollbar. Default false. */
  scrollbar?: boolean | undefined;
  /** How large the arrows are: 32 or 40px. Default "md". */
  size?: "sm" | "md" | undefined;
  /**
   * How far the row runs over the room at both sides, while the first and the last item line up with
   * the text. On a phone, give it the page's margin. Default 1.5, the room for a focus ring.
   */
  bleed?: Space | undefined;
  /** Called when the last item is in sight, and again when another one is the last. */
  onEndReached?: (() => void) | undefined;
  /** The name of the arrow back, before that of the row. Default "Previous". */
  previousLabel?: string | undefined;
  /** The name of the arrow on, before that of the row. Default "Next". */
  nextLabel?: string | undefined;
}
export type ScrollRowProps = ScrollRowOwnProps & PartProps<"section">;

type Way = "previous" | "next";

interface Row {
  viewport: RefObject<HTMLElement | null>;
  move: (way: Way) => void;
  look: () => void;
  reveal: (item: Element) => void;
  can: Record<Way, boolean>;
  overflowing: boolean;
  /** The id of what names the row. */
  nameId: string;
  names: Record<Way, string>;
  size: "sm" | "md";
  snap: "none" | "start" | "center";
  hasSides: boolean;
  fade: boolean;
  scrollbar: boolean;
}
const RowContext = createContext<Row | null>(null);

function useRow(part: string): Row {
  const row = useContext(RowContext);
  if (!row) throw new Error(`${part} goes inside a <ScrollRow>.`);
  return row;
}

/** An item, in px from where the first one stands at the start, along the way the text runs. */
interface Spot {
  item: Element;
  start: number;
  end: number;
}

interface Reading {
  spots: Spot[];
  /** The room between both margins: what is in it is wholly in sight. */
  room: number;
  /** How much of the row can be seen before and after that. */
  before: number;
  after: number;
  at: number;
  max: number;
  rtl: boolean;
}

/** Where all items are now. Counted from the row's margin, so it holds from right to left too. */
function read(viewport: HTMLElement): Reading {
  const css = getComputedStyle(viewport);
  const rtl = css.direction === "rtl";
  const box = viewport.getBoundingClientRect();
  const left = Number.parseFloat(css.paddingLeft) || 0;
  const right = Number.parseFloat(css.paddingRight) || 0;
  const room = viewport.clientWidth - left - right;
  const spots = [...viewport.children].flatMap((item) => {
    const { left: from, right: to, width } = item.getBoundingClientRect();
    if (width === 0) return [];
    const start = rtl ? box.right - right - to : from - box.left - left;
    return [{ item, start, end: start + width }];
  });
  return {
    spots,
    room,
    before: rtl ? right : left,
    after: rtl ? left : right,
    at: Math.abs(viewport.scrollLeft),
    max: viewport.scrollWidth - viewport.clientWidth,
    rtl,
  };
}

/** The browser rounds what it scrolls to. */
const SLACK = 1;
/** The deepest fade, in px. */
const FADE = 32;
/** How long a press may still be on its way when the next one comes, in ms. */
const RIDE = 700;

/** How deep the row fades at an edge: no deeper than an item is cut there, so a whole one never fades. */
function fadeAt(spots: readonly Spot[], edge: number): number {
  const cut = spots.find(({ start, end }) => start < edge - SLACK && end > edge + SLACK);
  return cut ? Math.min(FADE, edge - cut.start, cut.end - edge) : 0;
}

const isNumber = (value: number) => Number.isFinite(value) && value > 0;

/**
 * A row that scrolls sideways: cards, filters, pictures. Put a `ScrollRowViewport` with
 * `ScrollRowItem`s in it. Fingers, trackpads and keys scroll it as the browser does, and a plain wheel
 * goes on moving the page.
 */
export const ScrollRow = forwardRef<HTMLElement, ScrollRowProps>(function ScrollRow(
  {
    label,
    gap,
    itemWidth,
    perView,
    respondTo,
    snap = "none",
    arrows = "sides",
    headingLevel = 2,
    fade = true,
    scrollbar = false,
    size = "md",
    bleed = 1.5,
    onEndReached,
    previousLabel = "Previous",
    nextLabel = "Next",
    id: ownId,
    style: ownStyle,
    children,
    ...props
  },
  ref,
) {
  const newId = useId();
  const id = ownId ?? newId;
  const headingId = `${newId}-heading`;
  const hasHeader = arrows === "header";
  const viewport = useRef<HTMLElement>(null);
  const still = useReducedMotion();
  const { atStart, atEnd, overflowing, subscribe } = useScrollState({
    target: viewport,
    axis: "x",
  });

  /** Where the last press leads, while the row is on its way there. */
  const ride = useRef({ to: 0, until: 0 });
  /** The first item in sight, and its place among how many. */
  const anchor = useRef<(Spot & { index: number; count: number }) | undefined>(undefined);
  /** The item that was last when the end was told. */
  const told = useRef<Element | undefined>(undefined);

  const look = useStableCallback(() => {
    const element = viewport.current;
    if (!element) return;
    let now = read(element);
    // What is in sight stays there when others come or go before it. The browser does this only for
    // what comes in above.
    const held = anchor.current;
    if (held && held.count !== now.spots.length) {
      const index = now.spots.findIndex(({ item }) => item === held.item);
      const moved = (now.spots[index]?.start ?? held.start) - held.start;
      if (index !== held.index && Math.abs(moved) > SLACK) {
        element.scrollLeft += now.rtl ? -moved : moved;
        now = read(element);
      }
    }
    const { spots, room, before, after, at, max, rtl } = now;
    const fades = [fadeAt(spots, -before), fadeAt(spots, room + after)];
    const [left, right] = rtl ? fades.reverse() : fades;
    element.style.setProperty("--glowyx-scroll-row-fade-l", `${left}px`);
    element.style.setProperty("--glowyx-scroll-row-fade-r", `${right}px`);
    const index = at > SLACK ? spots.findIndex(({ end }) => end > SLACK) : -1;
    const first = spots[index];
    anchor.current = first && { ...first, index, count: spots.length };
    // By the item and not by their number: another list may be as long as the one before.
    const last = spots.at(-1)?.item;
    if (max - at > SLACK || !last || last === told.current) return;
    told.current = last;
    onEndReached?.();
  });

  const go = (to: number, { max, rtl }: Reading) => {
    const goal = Math.min(max, Math.max(0, to));
    ride.current = { to: goal, until: performance.now() + RIDE };
    viewport.current?.scrollTo?.({
      left: rtl ? -goal : goal,
      behavior: still ? "instant" : "smooth",
    });
  };

  const move = useStableCallback((way: Way) => {
    const element = viewport.current;
    if (!element) return;
    const now = read(element);
    const { room } = now;
    // A second press goes on from where the first one leads.
    const at = performance.now() < ride.current.until ? ride.current.to : now.at;
    const spots = now.spots.map(({ item, start, end }) => ({
      item,
      start: start - (at - now.at),
      end: end - (at - now.at),
    }));
    // One that is wider than the row is gone through piece by piece.
    const piece = room * 0.9;
    const rest = ({ start, end }: Spot) =>
      snap === "center" ? start - (room - (end - start)) / 2 : start;
    if (way === "next") {
      const cut = spots.find(({ end }) => end > room + SLACK);
      if (cut) go(at + (cut.start > SLACK ? Math.max(rest(cut), SLACK) : piece), now);
      return;
    }
    const passed = spots.filter(({ start }) => start < -SLACK);
    const last = passed.at(-1);
    if (!last) return;
    // As many as fit, so that this and "next" take the same steps.
    const first = passed.find(({ start }) => last.end - start <= room + SLACK);
    go(at + (first ? rest(first) : Math.max(last.start, -piece)), now);
  });

  const reveal = useStableCallback((item: Element) => {
    if (!viewport.current) return;
    const now = read(viewport.current);
    const spot = now.spots.find((each) => each.item === item);
    if (!spot) return;
    if (spot.start < -SLACK) go(now.at + spot.start, now);
    else if (spot.end > now.room + SLACK) {
      go(now.at + Math.min(spot.start, spot.end - now.room), now);
    }
  });

  // The items change with a render, and their sizes with the row's.
  useIsomorphicLayoutEffect(look);
  const watch = useCallback(
    (element: HTMLElement) => {
      const ends = [observeSize(element, look, { box: "content-box" }), subscribe(look)];
      // The items may change without a render of this one.
      const items = new MutationObserver(look);
      items.observe(element, { childList: true });
      return () => {
        items.disconnect();
        for (const end of ends) end();
      };
    },
    [look, subscribe],
  );
  useAttach(viewport, watch);

  const { classes, style, write } = layoutWriter(respondTo);
  const spaced = write("scroll-row-gap", "", spaceSteps(gap), "1rem");
  const shown = stepsOf(perView, (count) =>
    isNumber(count)
      ? // As many gaps are in sight as there are items after the first, a cut one too.
        `calc((100% - var(--glowyx-scroll-row-gap) * ${Math.max(0, Math.ceil(count) - 1)}) / ${count})`
      : undefined,
  );
  const sized =
    write("scroll-row-item", "", shown, "auto") ||
    write("scroll-row-item", "", spaceSteps(itemWidth), "auto");

  const nameId = hasHeader ? headingId : id;
  const row = useMemo<Row>(
    () => ({
      viewport,
      move,
      look,
      reveal,
      can: { previous: !atStart, next: !atEnd },
      overflowing,
      nameId,
      names: { previous: previousLabel, next: nextLabel },
      size,
      snap,
      hasSides: arrows === "sides",
      fade,
      scrollbar,
    }),
    [
      move,
      look,
      reveal,
      atStart,
      atEnd,
      overflowing,
      nameId,
      previousLabel,
      nextLabel,
      size,
      snap,
      arrows,
      fade,
      scrollbar,
    ],
  );
  const Heading = `h${headingLevel}` as "h2";

  return usePart(
    "section",
    "scroll-row",
    cn(
      "group/scroll-row relative min-w-0",
      !spaced && "[--glowyx-scroll-row-gap:1rem]",
      // In an item of another row, that one's width isn't for this one.
      !sized && "[--glowyx-scroll-row-item:auto]",
      classes,
    ),
    {
      ...props,
      id,
      style: {
        ...style,
        "--glowyx-scroll-row-bleed": spaceSteps(bleed).base ?? "0px",
        ...ownStyle,
      } as CSSProperties,
      children: (
        <RowContext.Provider value={row}>
          {hasHeader && (
            <div
              data-slot="scroll-row-header"
              // As high as with the arrows, which come only when they are needed.
              className={cn("mb-3 flex items-center gap-1", size === "sm" ? "min-h-8" : "min-h-10")}
            >
              <Heading
                id={headingId}
                data-slot="scroll-row-heading"
                className="m-0 me-auto min-w-0 font-semibold text-lg/7 wrap-anywhere"
              >
                {label}
              </Heading>
              <ScrollRowPrevious />
              <ScrollRowNext />
            </div>
          )}
          {children}
        </RowContext.Provider>
      ),
    },
    ref,
    {
      ...(hasHeader ? { "aria-labelledby": headingId } : { "aria-label": label }),
      "data-arrows": arrows,
      "data-snap": snap,
      "data-size": size,
    },
  );
});

export type ScrollRowViewportProps = PartProps<"ul">;

const fadeClasses =
  "data-overflowing:[mask-image:linear-gradient(to_right,transparent,#000_var(--glowyx-scroll-row-fade-l,0px),#000_calc(100%_-_var(--glowyx-scroll-row-fade-r,0px)),transparent)] data-overflowing:focus-visible:mask-none contrast-more:data-overflowing:mask-none forced-colors:data-overflowing:mask-none print:data-overflowing:mask-none";

/** The part that scrolls: a list of `ScrollRowItem`s. */
export const ScrollRowViewport = forwardRef<HTMLElement, ScrollRowViewportProps>(
  function ScrollRowViewport({ onFocus, onLoad, ...props }, ref) {
    const row = useRow("A ScrollRowViewport");
    const { viewport, overflowing, reveal, look, hasSides, snap, fade, scrollbar, nameId } = row;
    // Without a link or a button in it, the row itself is where the arrow keys scroll.
    const [isStop, setIsStop] = useState(false);
    // eslint-disable-next-line -- what is in the items may change with any render
    useEffect(() => {
      const element = viewport.current;
      // eslint-disable-next-line -- only the page knows, once it is drawn
      setIsStop(overflowing && !!element && tabbableIn(element).length === 0);
    });

    const list = usePart(
      "ul",
      "scroll-row-viewport",
      cn(
        // Both paddings are taken back by a margin: they are there for focus rings and shadows, which a
        // box that scrolls cuts off.
        "relative -my-2 flex min-w-0 list-none gap-(--glowyx-scroll-row-gap) overflow-x-auto overflow-y-hidden overscroll-x-contain px-(--glowyx-scroll-row-bleed) py-2 scroll-px-(--glowyx-scroll-row-bleed)",
        snap !== "none" && "snap-x snap-proximity",
        snap === "start" && "*:snap-start",
        snap === "center" && "*:snap-center",
        scrollbar
          ? "pb-3 [scrollbar-color:var(--input)_transparent] [scrollbar-width:thin]"
          : "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        fade && fadeClasses,
        // An outline and not a ring: a ring inside the edge lies below what the box holds.
        "outline-ring focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:-outline-offset-[3px]",
        "print:flex-wrap print:overflow-visible",
      ),
      {
        ...props,
        onFocus: (event: FocusEvent<HTMLUListElement>) => {
          onFocus?.(event);
          // Not after a press: the item would move away from under the pointer.
          if (!event.target.matches(":focus-visible")) return;
          const item = [...event.currentTarget.children].find((each) =>
            each.contains(event.target),
          );
          // A frame later: Safari scrolls by itself after this, and would stop the row where it is.
          if (item) requestAnimationFrame(() => item.matches(":focus-within") && reveal(item));
        },
        onLoad: (event) => {
          onLoad?.(event);
          // A picture that has come may have made its item wider.
          look();
        },
      },
      useMergedRefs<HTMLElement>(viewport as RefObject<HTMLElement>, ref),
      {
        // Safari takes a list without marks for no list.
        role: "list",
        "aria-labelledby": isStop ? nameId : undefined,
        tabIndex: isStop ? 0 : undefined,
        "data-overflowing": overflowing ? "" : undefined,
      },
    );
    return (
      <div
        data-slot="scroll-row-frame"
        className="relative mx-[calc(-1*var(--glowyx-scroll-row-bleed))]"
      >
        {hasSides && (
          <>
            <Arrow way="previous" isSide />
            <Arrow way="next" isSide />
          </>
        )}
        {list}
      </div>
    );
  },
);

export type ScrollRowItemProps = PartProps<"li">;

/** One item of the row. */
export const ScrollRowItem = forwardRef<HTMLElement, ScrollRowItemProps>(
  function ScrollRowItem(props, ref) {
    return usePart(
      "li",
      "scroll-row-item",
      "box-border w-(--glowyx-scroll-row-item) max-w-full shrink-0 wrap-break-word",
      props,
      ref,
    );
  },
);

const sideClasses = {
  base: "absolute top-1/2 z-1 inline-flex -translate-y-1/2 cursor-(--glowyx-cursor-action,pointer) items-center justify-center rounded-(--glowyx-radius-control,calc(var(--radius)*4)) border border-border bg-popover text-popover-foreground shadow-md focus-visible:outline-hidden transition-[opacity,background-color] duration-150 hover:bg-muted focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring motion-reduce:transition-none [@media(hover:none)]:hidden",
  size: {
    sm: "size-(--glowyx-scroll-row-button-size,--spacing(8)) [&_svg]:size-4",
    md: "size-(--glowyx-scroll-row-button-size,--spacing(10)) [&_svg]:size-4.5",
  },
  // A little over the edge of the content, and still inside the margin of a phone's page.
  place: {
    previous: "start-[calc(var(--glowyx-scroll-row-bleed)_-_0.75rem)]",
    next: "end-[calc(var(--glowyx-scroll-row-bleed)_-_0.75rem)]",
  },
};

interface ArrowProps extends PartProps<"button"> {
  way: Way;
  isSide?: boolean | undefined;
}

const Arrow = forwardRef<HTMLElement, ArrowProps>(function Arrow(
  { way, isSide = false, onClick, children, ...props },
  ref,
): ReactElement | null {
  const { move, can, overflowing, nameId, names, size } = useRow(
    way === "next" ? "A ScrollRowNext" : "A ScrollRowPrevious",
  );
  const newId = useId();
  const id = props.id ?? newId;
  const isOff = !can[way];
  const Icon = way === "next" ? ChevronRightIcon : ChevronLeftIcon;
  const button = usePart(
    "button",
    `scroll-row-${way}`,
    isSide
      ? cn(
          sideClasses.base,
          sideClasses.size[size],
          sideClasses.place[way],
          // At an end it goes, but not from under the pointer: the next press would hit the card below.
          // Once the pointer has left it, the card has its edge back.
          isOff
            ? "cursor-default opacity-0 hover:bg-popover hover:opacity-100 focus-visible:opacity-100 not-hover:pointer-events-none"
            : "opacity-0 focus-visible:opacity-100 group-hover/scroll-row:opacity-100 group-has-focus-visible/scroll-row:opacity-100",
        )
      : cn(
          buttonVariants({ variant: "ghost", size: size === "sm" ? "icon-sm" : "icon" }),
          "pointer-coarse:size-11",
          isOff && "cursor-default hover:bg-transparent",
        ),
    {
      ...props,
      onClick: (event: MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        if (!event.defaultPrevented) move(way);
      },
      children: (
        <span
          aria-hidden="true"
          data-slot="scroll-row-arrow"
          className={cn("inline-flex", isOff && "opacity-40")}
        >
          {children ?? <Icon data-slot={`scroll-row-${way}-icon`} className="rtl:rotate-180" />}
        </span>
      ),
    },
    ref,
    {
      type: "button",
      id,
      "aria-label": names[way],
      // "Next New arrivals": the button's own name, and then the row's.
      "aria-labelledby": `${id} ${nameId}`,
      // Not `disabled`, which would throw the focus back to the start of the page.
      "aria-disabled": isOff ? "true" : undefined,
    },
  );
  return overflowing ? button : null;
});

export type ScrollRowPreviousProps = PartProps<"button">;

/** The arrow back, for a place of your own in the ScrollRow. It is there only when the row scrolls. */
export const ScrollRowPrevious = forwardRef<HTMLElement, ScrollRowPreviousProps>(
  function ScrollRowPrevious(props, ref) {
    return <Arrow {...props} way="previous" ref={ref} />;
  },
);

export type ScrollRowNextProps = PartProps<"button">;

/** The arrow on, for a place of your own in the ScrollRow. It is there only when the row scrolls. */
export const ScrollRowNext = forwardRef<HTMLElement, ScrollRowNextProps>(
  function ScrollRowNext(props, ref) {
    return <Arrow {...props} way="next" ref={ref} />;
  },
);
