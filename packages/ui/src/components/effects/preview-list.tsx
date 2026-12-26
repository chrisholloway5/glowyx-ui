"use client";

import { cn } from "cn";
import {
  Children,
  type CSSProperties,
  createContext,
  type FocusEvent,
  forwardRef,
  isValidElement,
  type PointerEvent,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { useAttach } from "../../hooks/use-attach.js";
import { useInView } from "../../hooks/use-in-view.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { type PointerFrame, usePointerFollow } from "../../hooks/use-pointer-follow.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { within } from "../../lib/effect-numbers.js";

const root = "[data-glowyx-preview-list]";
const part = (name: string) => `[data-preview-list-${name}]`;
const own = (name: string) => `var(--glowyx-preview-list-${name})`;
const height = `calc(${own("width")}/${own("ratio")})`;

/** On a narrow list and on touch: the small pictures, and nothing that waits for a pointer. */
const narrow = [
  `${root} :is(${part("stand")},${part("side")},${part("open")}){display:none}`,
  `${root} ${part("row")}{margin-inline-end:0}`,
  `${root} ${part("thumb")}{display:block}`,
].join("");

const styles = [
  `${root}{container-type:inline-size;position:relative;list-style:none;margin:0;padding:0}`,
  `${part("thumb")}{display:none}`,
  `${part("box")}{box-sizing:border-box;position:relative;isolation:isolate;overflow:hidden;`,
  `width:${own("width")};max-width:100%;aspect-ratio:${own("ratio")}}`,
  `${part("picture")} :is(img,video,[data-slot=image]){position:absolute;inset:0;display:block;`,
  "width:100%;height:100%;max-width:none;aspect-ratio:auto;border-radius:0;object-fit:cover}",
  // The rows' pictures lie above and below the one that shows, as on a strip of film.
  `${part("slot")}{position:absolute;inset:0;overflow:hidden;visibility:hidden;transform:translateY(100%)}`,
  `${part("slot")}[data-at=before]{transform:translateY(-100%)}`,
  `${part("slot")}[data-at=active]{transform:none;visibility:visible;z-index:1}`,
  // A point at the pointer, over everything: what would cut a box off has no say in the top layer.
  `${part("frame")}{position:fixed;z-index:50;inset:0 auto auto 0;width:0;height:0;margin:0;border:0;padding:0;`,
  "overflow:visible;background:none;color:inherit;pointer-events:none}",
  `${part("frame")} ${part("box")}{position:absolute;inset:0 auto auto 0;max-width:none;opacity:0;visibility:hidden;translate:1.25rem -50%}`,
  `${part("frame")}[data-side=left] ${part("box")}{translate:calc(-100% - 1.25rem) -50%}`,
  `${part("frame")}[data-stands] ${part("box")}{translate:0 -50%}`,
  `${part("frame")}[data-stands][data-side=left] ${part("box")}{translate:-100% -50%}`,
  `${part("frame")}[data-on] ${part("box")}{opacity:1;visibility:visible}`,
  // As high as the list, so that the picture can stay in the window's middle on its way down.
  `${part("side")}{position:absolute;inset-block:0;inset-inline-end:0;width:${own("width")};pointer-events:none}`,
  `${part("side")} ${part("box")}{position:sticky;top:max(1rem,50vh - ${height}/2)}`,
  // The empty frame lies under them all, and somebody may rest the pointer on it to look.
  `${part("row")} ${part("side")}{z-index:1}`,
  `${part("stand")} ${part("side")}{pointer-events:auto}`,
  // `:where` weighs nothing, so that a narrow list can take the room back.
  `${root}:where([data-place=side]) ${part("row")}{margin-inline-end:calc(${own("width")} + 2.5rem)}`,
  `${root}[data-bare] ${part("side")}{opacity:0}`,
  `${part("open")}{display:grid;grid-template-rows:0fr}`,
  `${part("open")}[data-on]{grid-template-rows:1fr}`,
  `${part("inner")}{min-height:0;overflow:hidden}`,
  `@media (hover:hover) and (min-width:40rem){${root}[data-place=side]{min-height:${height}}}`,
  `@container (max-width:39.99rem){${narrow}}`,
  `@media (hover:none){${narrow}}`,
  `@media print{${narrow}${root} ${part("thumb")}{display:none}}`,
  "@media screen{",
  `${part("frame")} ${part("box")}{transition:opacity .2s,visibility .2s}`,
  `${part("side")}{transition:opacity .2s}}`,
  "@media screen and (prefers-reduced-motion:reduce){",
  // They change with a fade, each in its place.
  `${root} ${part("slot")},${part("frame")} ${part("slot")}{transform:none;opacity:0;transition:opacity .2s,visibility .2s}`,
  `${root} ${part("slot")}[data-at=active],${part("frame")} ${part("slot")}[data-at=active]{opacity:1}}`,
  "@media screen and (prefers-reduced-motion:no-preference){",
  `${part("frame")}:not([data-stands]) ${part("box")}{transition:opacity .2s,visibility .2s,translate .35s cubic-bezier(.3,.7,.2,1)}`,
  // The one that leaves is seen until it is out. What was hidden goes to its other side unseen.
  `${part("slides")} ${part("slot")}{transition:transform .45s cubic-bezier(.3,.7,.2,1),visibility 0s .45s}`,
  `${part("slides")} ${part("slot")}[data-at=active]{transition-delay:0s}`,
  // The one that closes and the one that opens take the same time, so what is below them stands still.
  `${part("open")}{transition:grid-template-rows .4s cubic-bezier(.3,.7,.2,1)}}`,
].join("");

/** How long a pointer rests on a row before its picture comes, in ms. Quick over twenty, only the last does. */
const REST = 50;
/** Between the pointer and the frame, and between the frame and the window's edge, in px. */
const GAP = 20;
const EDGE = 8;
/** The furthest that the frame leans, in degrees, and how fast the pointer goes then, in px a second. */
const LEAN = 2;
const FAST = 900;

interface Shown {
  /** The row in question, which the pointer or the keyboard is at. */
  row: number | null;
  /** The row whose picture is in the frame, also while nobody sees it. */
  held: number;
  /** The one whose picture comes next. For one commit it waits beside the frame, to slide in from there. */
  next: number;
  /** The row in question has no picture. */
  bare: boolean;
  /** The frame was there already, so the pictures slide. */
  slide: boolean;
  /** It stands at the row's end instead of following the pointer. */
  stands: boolean;
}

interface List extends Shown {
  place: "pointer" | "side" | "row";
  size: "md" | "lg";
  hasThumbs: boolean;
  /** Whether the small pictures show instead of the frame. `null` until the page has been measured. */
  small: boolean | null;
  /** The frame at the pointer, once the list is near the window. */
  frame: HTMLElement | null;
  enter: (row: number, element: HTMLElement, hasPreview: boolean, by: "pointer" | "focus") => void;
}

const ListContext = createContext<List | null>(null);
const RowContext = createContext(0);

export interface PreviewListOwnProps {
  /**
   * Where the pictures show: in a frame beside the pointer, in one that stands beside the list and
   * stays in the window with it, or in the row itself, which opens for it. Default `"pointer"`.
   */
  place?: "pointer" | "side" | "row" | undefined;
  /** Width divided by height of the frame. The pictures fill it. Default `4 / 3`. */
  ratio?: number | undefined;
  /** How wide the frame is, in px, from 80 to 960. Default `280`. */
  width?: number | undefined;
  /** How high the rows are and how large their words. Default `"md"`. */
  size?: "md" | "lg" | undefined;
  /**
   * What a list narrower than 40rem has instead of the frame, and every list on a touch screen: a small
   * picture at the end of each row, or none. Default `"thumbnail"`.
   */
  narrow?: "thumbnail" | "none" | undefined;
  /** The rows, each a PreviewListItem. */
  children?: ReactNode | undefined;
}

export type PreviewListProps = PreviewListOwnProps &
  Omit<PartProps<"ul">, keyof PreviewListOwnProps>;

/**
 * A list of links that shows a picture of the one that the pointer or the keyboard is at. All rows
 * share one frame, in which the pictures slide past each other the way that people go.
 */
export const PreviewList = forwardRef<HTMLElement, PreviewListProps>(function PreviewList(
  {
    place = "pointer",
    ratio = 4 / 3,
    width = 280,
    size = "md",
    narrow = "thumbnail",
    style,
    children,
    onPointerLeave,
    onBlur,
    ...props
  },
  forwardedRef,
) {
  const list = useRef<HTMLElement>(null);
  const nowhere = useRef<HTMLElement>(null);
  const [frame, setFrame] = useState<HTMLElement | null>(null);
  const [small, setSmall] = useState<boolean | null>(null);
  const isNear = useInView(list, { rootMargin: "50% 0px" });
  const isReduced = useReducedMotion();
  const [shown, setShown] = useState<Shown>({
    row: null,
    held: 0,
    next: 0,
    bare: false,
    slide: false,
    stands: false,
  });

  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  /** The row at whose end the frame stands. `null` while it follows the pointer. */
  const post = useRef<HTMLElement | null>(null);
  const leave = useCallback(() => {
    clearTimeout(timer.current);
    setShown((last) => (last.row === null ? last : { ...last, row: null, bare: false }));
  }, []);

  /** Puts the point at which the frame hangs, and the frame on the side of it where there is room. */
  const put = (x: number, y: number, first: "left" | "right", gap: number) => {
    const box = frame?.firstElementChild as HTMLElement | null | undefined;
    if (!frame || !box) return;
    const page = frame.ownerDocument.documentElement;
    const { offsetWidth: w, offsetHeight: h } = box;
    const fits = (side: string) =>
      side === "left" ? x - gap - w >= EDGE : x + gap + w <= page.clientWidth - EDGE;
    const other = first === "left" ? "right" : "left";
    const side = !fits(first) && fits(other) ? other : first;
    // Where neither side has the room it lies over the pointer, but whole.
    const start = side === "left" ? x - gap - w : x + gap;
    const kept = Math.max(EDGE, Math.min(start, page.clientWidth - EDGE - w));
    const middle = Math.max(h / 2 + EDGE, Math.min(y, page.clientHeight - EDGE - h / 2));
    frame.setAttribute("data-side", side);
    frame.style.translate = `${Math.round((x + kept - start) * 10) / 10}px ${Math.round(middle * 10) / 10}px`;
  };
  const endOf = (element: Element) =>
    getComputedStyle(element).direction === "rtl" ? "left" : "right";

  const stand = useStableCallback(() => {
    const row = post.current;
    const box = frame?.firstElementChild as HTMLElement | null | undefined;
    if (!row || !frame || !box) return;
    const at = row.getBoundingClientRect();
    const room = frame.ownerDocument.documentElement.clientHeight;
    if (at.bottom < 0 || at.top > room) {
      leave();
      return;
    }
    // Under the row, or above it: the words that it belongs to are never covered.
    const half = box.offsetHeight / 2 + EDGE;
    const isUnder = at.bottom + 2 * half <= room || at.top < 2 * half;
    const end = endOf(row);
    box.style.rotate = "";
    put(at[end], isUnder ? at.bottom + half : at.top - half, end === "left" ? "right" : "left", 0);
  });

  const past = useRef({ y: 0, time: 0 });
  const follow = useStableCallback(({ x, y, presence, box: at }: PointerFrame) => {
    if (post.current || !frame) return;
    // The list has been scrolled away from under a pointer that lies still.
    if (presence === 0) leave();
    const time = performance.now();
    const speed = ((at.top + y - past.current.y) / Math.max(1, time - past.current.time)) * 1000;
    past.current = { y: at.top + y, time };
    const lean = Math.max(-1, Math.min(1, speed / FAST)) * LEAN * Math.min(1, presence);
    const box = frame.firstElementChild as HTMLElement | null;
    if (box) box.style.rotate = Math.abs(lean) < 0.05 ? "" : `${Math.round(lean * 100) / 100}deg`;
    // It stays on its side as long as it fits there, or it would flicker at the edge of the room.
    const side = shown.row === null ? null : frame.getAttribute("data-side");
    const first = side === "left" || side === "right" ? side : endOf(frame);
    put(at.left + x, at.top + y, first, GAP);
  });
  usePointerFollow(place === "pointer" ? list : nowhere, follow);

  const enter = useStableCallback(
    (...[row, element, hasPreview, by]: Parameters<List["enter"]>) => {
      clearTimeout(timer.current);
      const go = () => {
        const stands = by === "focus" || isReduced;
        post.current = stands ? element : null;
        setShown((last) => ({
          ...last,
          row,
          next: hasPreview ? row : last.held,
          bare: !hasPreview,
          slide: last.row !== null && !last.bare,
          stands,
        }));
      };
      if (by === "focus") go();
      else timer.current = setTimeout(go, REST);
    },
  );

  const { row, held, next, stands } = shown;
  const isOn = row !== null && !shown.bare;
  useIsomorphicLayoutEffect(() => {
    if (next === held) return;
    // Read, so that the browser knows where the new picture has waited and can slide it from there.
    list.current?.getBoundingClientRect();
    setShown((last) => ({ ...last, held: last.next }));
  }, [next, held]);
  useIsomorphicLayoutEffect(() => {
    if (!isOn || !stands || !frame) return undefined;
    stand();
    let asked = 0;
    const again = () => {
      cancelAnimationFrame(asked);
      asked = requestAnimationFrame(() => stand());
    };
    addEventListener("scroll", again, { passive: true, capture: true });
    addEventListener("resize", again);
    return () => {
      cancelAnimationFrame(asked);
      removeEventListener("scroll", again, { capture: true });
      removeEventListener("resize", again);
    };
  }, [isOn, stands, frame, row, stand]);
  // It lies over other things, so there has to be a way to put it away without moving the pointer.
  useEffect(() => {
    if (!isOn || !frame) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") leave();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOn, frame, leave]);
  // Before anybody points at a row: a picture that is told to load late does so once it has a place.
  useEffect(() => {
    if (!frame || !isNear || typeof frame.showPopover !== "function") return undefined;
    frame.showPopover();
    // The focus can be there before it, and until now it had no height to be placed by.
    stand();
    return () => {
      if (frame.isConnected) frame.hidePopover();
    };
  }, [frame, isNear, stand]);

  // The styles decide what is narrow, and this asks them.
  const watch = useCallback((element: HTMLElement) => {
    const look = () => {
      const stand = element.querySelector(part("stand"));
      if (stand) setSmall(getComputedStyle(stand).display === "none");
    };
    look();
    if (typeof ResizeObserver === "undefined") return undefined;
    const sizes = new ResizeObserver(look);
    sizes.observe(element);
    return () => sizes.disconnect();
  }, []);
  useAttach(list, watch);

  const hasThumbs = narrow === "thumbnail";
  const near = isNear ? frame : null;
  const context = useMemo<List>(
    () => ({ ...shown, place, size, hasThumbs, small, frame: near, enter }),
    [shown, place, size, hasThumbs, small, near, enter],
  );

  const surface =
    "glowyx border border-border bg-muted rounded-(--glowyx-radius-media,--theme(--radius-xl))";
  return usePart(
    "ul",
    "preview-list",
    "w-full",
    {
      ...props,
      style: {
        "--glowyx-preview-list-width": `${within(width, 80, 960, 280)}px`,
        "--glowyx-preview-list-ratio": within(ratio, 0.2, 5, 4 / 3),
        ...style,
      } as CSSProperties,
      onPointerLeave: (event: PointerEvent<HTMLUListElement>) => {
        onPointerLeave?.(event);
        if (event.pointerType !== "touch") leave();
      },
      onBlur: (event: FocusEvent<HTMLUListElement>) => {
        onBlur?.(event);
        if (!event.currentTarget.contains(event.relatedTarget)) leave();
      },
      children: (
        <>
          <ListContext.Provider value={context}>
            {Children.toArray(children).map((child, index) => (
              <RowContext.Provider
                key={(isValidElement(child) && child.key) || index}
                value={index}
              >
                {child}
              </RowContext.Provider>
            ))}
          </ListContext.Provider>
          <li data-preview-list-stand="" aria-hidden="true">
            {place === "pointer" && (
              // Spread, because @types/react 18 lacks popover.
              <div
                ref={setFrame}
                data-preview-list-frame=""
                data-on={isOn ? "" : undefined}
                data-preview-list-slides={shown.slide ? "" : undefined}
                data-stands={stands ? "" : undefined}
                {...{ popover: "manual" }}
              >
                <div data-preview-list-box="" className={cn(surface, "shadow-xl")} />
              </div>
            )}
            {place === "side" && (
              <div data-preview-list-side="">
                <div data-preview-list-box="" className={surface} />
              </div>
            )}
            {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
            <style {...{ href: "glowyx-preview-list", precedence: "default" }}>{styles}</style>
          </li>
        </>
      ),
    },
    useMergedRefs(forwardedRef, list),
    {
      "data-glowyx-preview-list": "",
      "data-place": place,
      "data-bare": shown.bare ? "" : undefined,
      // Safari takes a list without bullets for no list.
      role: "list",
    },
  );
});

export interface PreviewListItemOwnProps {
  /**
   * The picture, mostly an `img` or an Image. It fills the frame, and is hidden from screen readers: say
   * in the row what matters about it. No links or buttons in it.
   */
  preview?: ReactNode | undefined;
  /** The words of the row. The first stands at its start, what follows at its end. */
  children?: ReactNode | undefined;
}

export type PreviewListItemProps = PreviewListItemOwnProps &
  Omit<PartProps<"a">, keyof PreviewListItemOwnProps>;

const rowSizes = {
  md: "gap-x-6 py-(--glowyx-preview-list-pad,--spacing(4)) text-lg",
  lg: "gap-x-8 py-(--glowyx-preview-list-pad,--spacing(6)) text-2xl font-medium tracking-tight",
} as const;

/** One row, a link over its whole width. Its props go to the link. */
export const PreviewListItem = forwardRef<HTMLElement, PreviewListItemProps>(
  function PreviewListItem({ preview, children, ...props }, ref) {
    const list = useContext(ListContext);
    const index = useContext(RowContext);
    if (!list) throw new Error("Glowyx UI: a PreviewListItem goes into a PreviewList.");
    const { place, size, small, frame, held, next, row, enter } = list;
    const hasPreview = preview !== undefined && preview !== null && typeof preview !== "boolean";

    // A few at a time, in the order in which people come to them, and then for good.
    const isClose =
      Math.abs(index - held) <= 2 && !small && (place !== "pointer" || frame !== null);
    const [isKept, setKept] = useState(isClose);
    if (isClose && !isKept) setKept(true);
    const isDrawn = hasPreview && !small && (isKept || isClose || index === next);

    const at = index === held ? "active" : index < held ? "before" : "after";
    const slot = isDrawn && (
      <div
        data-preview-list-slot=""
        data-preview-list-picture=""
        data-at={at}
        className="glowyx bg-muted"
      >
        {preview}
      </div>
    );
    const isActive = row === index;

    const link = usePart(
      "a",
      "preview-list-item",
      cn(
        "block rounded-sm text-foreground no-underline transition-colors focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background",
        row !== null && !isActive && "text-muted-foreground",
      ),
      {
        ...props,
        children: (
          <>
            <div
              className={cn("glowyx box-border flex items-center", rowSizes[size] ?? rowSizes.md)}
            >
              <div className="glowyx flex min-w-0 grow flex-wrap items-baseline justify-between gap-x-6 gap-y-0.5 wrap-anywhere">
                {children}
              </div>
              {list.hasThumbs && hasPreview && (
                <div
                  data-preview-list-thumb=""
                  data-preview-list-picture=""
                  aria-hidden="true"
                  className="glowyx relative w-(--glowyx-preview-list-thumbnail-width,--spacing(18)) flex-none overflow-hidden rounded-md bg-muted"
                  style={{ aspectRatio: "var(--glowyx-preview-list-ratio)" }}
                >
                  {small !== false && preview}
                </div>
              )}
            </div>
            {place === "row" && hasPreview && (
              <div
                data-preview-list-open=""
                data-on={index === held ? "" : undefined}
                aria-hidden="true"
              >
                <div data-preview-list-inner="">
                  <div className="glowyx box-border pb-5">
                    <div
                      data-preview-list-box=""
                      className="glowyx rounded-(--glowyx-radius-media,--theme(--radius-xl)) border border-border bg-muted"
                    >
                      {isDrawn && (
                        <div
                          data-preview-list-slot=""
                          data-preview-list-picture=""
                          data-at="active"
                        >
                          {preview}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        ),
      },
      ref,
    );

    const ask = (element: HTMLElement, by: "pointer" | "focus") =>
      enter(index, element, hasPreview, by);
    return (
      <li
        data-preview-list-row=""
        data-active={isActive ? "" : undefined}
        className="glowyx box-border border-border border-b"
        onPointerEnter={(event) => {
          if (event.pointerType !== "touch") ask(event.currentTarget, "pointer");
        }}
        onFocus={(event) => {
          if (event.target.matches(":focus-visible")) ask(event.currentTarget, "focus");
        }}
      >
        {link}
        {place === "pointer" && frame && slot
          ? createPortal(slot, frame.firstElementChild ?? frame)
          : null}
        {place === "side" && slot && (
          <div data-preview-list-side="" data-preview-list-slides="" aria-hidden="true">
            <div
              data-preview-list-box=""
              className="glowyx rounded-(--glowyx-radius-media,--theme(--radius-xl)) border border-transparent"
            >
              {slot}
            </div>
          </div>
        )}
      </li>
    );
  },
);
