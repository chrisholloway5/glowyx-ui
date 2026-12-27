"use client";

import { cn } from "cn";
import { ChevronDownIcon } from "lucide-react";
import {
  createContext,
  forwardRef,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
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
import { useEdgeInset } from "../../hooks/use-edge-inset.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useScrollProgress } from "../../hooks/use-scroll-progress.js";
import { useScrollSpy } from "../../hooks/use-scroll-spy.js";
import { barFocusTop } from "../../lib/bar-focus.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { findScroller, placeInView } from "../../lib/scroll-range.js";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip.js";

export interface TableOfContentsItem {
  /** The id of the heading on the page. */
  id: string;
  label: string;
  /** The heading's level, 2 for an h2. Only the order counts: a jump from 2 to 4 is one step in. Default `2`. */
  level?: number | undefined;
}

/** Where the headings are: a ref to the text, or a selector for it. */
type HeadingsSource = RefObject<HTMLElement | null> | string;

export interface UseHeadingsOptions {
  /** The levels to collect. Default `[2, 3]`. */
  levels?: readonly number[] | undefined;
}

type Variant = "line" | "dots" | "plain";
type WideFrom = "always" | "md" | "lg" | "xl" | "never";

export interface TableOfContentsOwnProps {
  /** The headings, when they are known: the list is then in the server's HTML. */
  items?: readonly TableOfContentsItem[] | undefined;
  /** Where to collect them from, when they aren't: a ref to the text or a selector. Default `"main"`. */
  from?: HeadingsSource | undefined;
  /** The levels that are collected. Default `[2, 3]`. */
  levels?: readonly number[] | undefined;
  /** Its heading, and the name of the landmark. Default `"On this page"`. */
  label?: string | undefined;
  /**
   * How the section one reads is marked: `line` moves a light along a line, `plain` sets it in heavier
   * text, and `dots` shows a small mark for each heading, with its name in a tooltip. Default `"line"`.
   */
  variant?: Variant | undefined;
  /** Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** What it is on a narrow screen: a bar that unfolds, or nothing. Default `"disclosure"`. */
  phone?: "disclosure" | "hidden" | undefined;
  /**
   * From which width of the screen the list stands beside the text. `never` makes it a bar everywhere,
   * and `always` a list, for a place of your own such as a Drawer. Default `"lg"`.
   */
  wideFrom?: WideFrom | undefined;
  /** With fewer headings than this, nothing is drawn. Default `2`. */
  min?: number | undefined;
  /** Keeps the address on the section one reads, without filling the history. Default `false`. */
  trackHash?: boolean | undefined;
  /** The element that scrolls, when it isn't the page. */
  target?: RefObject<HTMLElement | null> | undefined;
}
export type TableOfContentsProps = TableOfContentsOwnProps & PartProps<"nav">;

const LEVELS = [2, 3] as const;
const NONE: readonly TableOfContentsItem[] = [];

/** What isn't part of a heading's words: an icon, a "#" beside it, a button that copies its address. */
const NOT_WORDS = "[aria-hidden=true],[hidden],[data-toc=off],svg,button,style,script,template";

/** The words of an element, a line break as a space, without what `skip` says. */
function wordsOf(element: Element, skip: (child: Element) => boolean): string {
  let words = "";
  for (const node of element.childNodes) {
    if (node.nodeType === 3) words += node.nodeValue;
    else if (node instanceof Element && !skip(node)) {
      words += node.tagName === "BR" ? " " : wordsOf(node, skip);
    }
  }
  return words;
}

function labelOf(heading: Element): string {
  const clean = (words: string) => words.replaceAll("\u00ad", "").replace(/\s+/g, " ").trim();
  const extra = (child: Element) => child.matches(NOT_WORDS);
  // A link to the heading itself is a mark beside it, unless the whole heading is in it.
  const words = clean(wordsOf(heading, (child) => extra(child) || child.matches("a[href^='#']")));
  return words || clean(wordsOf(heading, extra));
}

/** An address out of words, in any script. */
const slugOf = (words: string) =>
  words
    .normalize("NFKC")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^\p{L}\p{N}\p{M}]+/gu, "-")
    .replace(/^-+|-+$/g, "") || "section";

/** Not in a closed details, a hidden tab or the like. */
function isShown(heading: Element): boolean {
  if (heading.closest("[data-toc=off],[data-slot=table-of-contents],[hidden]")) return false;
  const details = heading.closest("details:not([open])");
  if (details && !heading.closest("summary")) return false;
  return typeof heading.checkVisibility === "function" ? heading.checkVisibility() : true;
}

/** The headings in the text. One without an id gets one; `made` hears of it. */
function collect(
  text: Element,
  levels: readonly number[],
  made: (heading: Element) => void,
): TableOfContentsItem[] {
  const root = text.getRootNode() as Document | ShadowRoot;
  const selector = levels.map((level) => `h${level}`).join();
  if (!selector) return [];
  return Array.from(text.querySelectorAll(selector)).flatMap((heading) => {
    const label = isShown(heading) ? labelOf(heading) : "";
    if (!label) return [];
    // An id that something else has too leads there and not here.
    if (!heading.id || root.getElementById(heading.id) !== heading) {
      const slug = slugOf(label);
      let id = slug;
      for (let n = 2; root.getElementById(id); n++) id = `${slug}-${n}`;
      heading.id = id;
      made(heading);
    }
    return [{ id: heading.id, label, level: Number(heading.tagName.slice(1)) }];
  });
}

const idIn = (hash: string) => {
  try {
    return decodeURIComponent(hash.slice(1));
  } catch {
    return hash.slice(1);
  }
};

/**
 * The headings in a text, in their order, and again whenever they change. Those without an id get one,
 * made of their words. Empty on a server and in the first render. Without `from` it stays empty.
 */
export function useHeadings(
  from: RefObject<HTMLElement | null> | string | undefined,
  { levels = LEVELS }: UseHeadingsOptions = {},
): readonly TableOfContentsItem[] {
  const [items, setItems] = useState(NONE);
  const [text, setText] = useState<Element | null>(null);
  const selector = typeof from === "string" ? from : undefined;
  const key = levels.join();

  const look = () => {
    setText(typeof from === "string" ? document.querySelector(from) : (from?.current ?? null));
  };
  // After every render, since only that finds an element that came later or was replaced. And once more
  // in an effect: the ref of an element around this component is still empty in the first.
  useIsomorphicLayoutEffect(look);
  // eslint-disable-next-line -- only an effect knows it
  useEffect(look);

  // What a selector finds may come without a render of ours.
  useEffect(() => {
    if (selector === undefined || text?.isConnected) return;
    const changes = new MutationObserver(() => setText(document.querySelector(selector)));
    changes.observe(document, { childList: true, subtree: true });
    return () => changes.disconnect();
  }, [selector, text]);

  // Before the first paint, or the list would be seen to come.
  useIsomorphicLayoutEffect(() => {
    if (!text) {
      setItems(NONE);
      return;
    }
    const wanted = key.split(",").map(Number).filter(Boolean);
    let frame = 0;
    let last = "";
    let first = true;
    const read = () => {
      frame = 0;
      if (!text.isConnected) {
        // Replaced: the search above finds the new one, or for a ref the render this brings.
        setText(null);
        return;
      }
      const next = collect(text, wanted, (heading) => {
        // The browser looked for this address before the heading had it.
        if (first && heading.id === idIn(location.hash)) heading.scrollIntoView();
      });
      first = false;
      const now = JSON.stringify(next);
      if (now !== last) setItems(next);
      last = now;
    };
    read();
    const changes = new MutationObserver(() => {
      frame ||= requestAnimationFrame(read);
    });
    changes.observe(text, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["id", "open", "hidden", "data-toc"],
    });
    return () => {
      cancelAnimationFrame(frame);
      changes.disconnect();
    };
  }, [text, key]);

  return items;
}

/**
 * The classes that depend on whether the list stands beside the text. Below that width there is a bar
 * whose list is closed until it is pressed.
 */
const wide: Record<
  WideFrom,
  Record<"nav" | "hides" | "shows" | "gone" | "rests" | "progress" | "words" | "level", string>
> = {
  always: {
    nav: "top-[calc(var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))+1.5rem)] max-h-[calc(100dvh-var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-3rem)]",
    hides: "",
    shows: "block",
    gone: "",
    rests: "",
    progress: "relative mb-3 h-1 rounded-full",
    words: "sr-only",
    level: "ps-0",
  },
  md: {
    nav: "md:top-[calc(var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))+1.5rem)] md:max-h-[calc(100dvh-var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-3rem)]",
    hides: "md:hidden",
    shows: "block max-md:hidden",
    gone: "max-md:hidden",
    rests: "max-md:noscript:[position:static]",
    progress: "md:relative md:mb-3 md:h-1 md:rounded-full",
    words: "md:sr-only",
    level: "md:ps-0",
  },
  lg: {
    nav: "lg:top-[calc(var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))+1.5rem)] lg:max-h-[calc(100dvh-var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-3rem)]",
    hides: "lg:hidden",
    shows: "block max-lg:hidden",
    gone: "max-lg:hidden",
    rests: "max-lg:noscript:[position:static]",
    progress: "lg:relative lg:mb-3 lg:h-1 lg:rounded-full",
    words: "lg:sr-only",
    level: "lg:ps-0",
  },
  xl: {
    nav: "xl:top-[calc(var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))+1.5rem)] xl:max-h-[calc(100dvh-var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-3rem)]",
    hides: "xl:hidden",
    shows: "block max-xl:hidden",
    gone: "max-xl:hidden",
    rests: "max-xl:noscript:[position:static]",
    progress: "xl:relative xl:mb-3 xl:h-1 xl:rounded-full",
    words: "xl:sr-only",
    level: "xl:ps-0",
  },
  // Not "hidden", nor "sticky" below: styles.css leaves out both words.
  never: {
    nav: "",
    hides: "",
    shows: "[display:none]",
    gone: "",
    rests: "noscript:[position:static]",
    progress: "",
    words: "",
    level: "",
  },
};

interface Contents {
  items: readonly TableOfContentsItem[];
  active: string | null;
  goTo: (id: string) => void;
  variant: Variant;
  size: "sm" | "md";
  wide: (typeof wide)[WideFrom];
  /** Whether it is a bar now. `false` until the page has started. */
  isBar: boolean;
  open: boolean;
  close: () => void;
  listId: string;
}
const ContentsContext = createContext<Contents | null>(null);

function useContents(): Contents {
  const contents = useContext(ContentsContext);
  if (!contents) throw new Error("The parts of a TableOfContents go inside a <TableOfContents>.");
  return contents;
}

/** Whether an element is drawn, which a media query decides. */
function useIsDrawn(ref: RefObject<HTMLElement | null>): boolean {
  const [drawn, setDrawn] = useState(false);
  const attach = useCallback((element: HTMLElement) => {
    const look = () => setDrawn(element.getClientRects().length > 0);
    look();
    if (typeof ResizeObserver === "undefined") return () => setDrawn(false);
    const sizes = new ResizeObserver(look);
    sizes.observe(element);
    return () => {
      sizes.disconnect();
      setDrawn(false);
    };
  }, []);
  useAttach(ref, attach);
  return drawn;
}

/** Writes the section into the address once the reader has scrolled on to it. */
function useTrackedHash(
  track: boolean,
  active: string | null,
  target: TableOfContentsProps["target"],
) {
  // Until then the address people came with is theirs, whatever the page finds at its top.
  const scrolled = useRef(false);
  useEffect(() => {
    if (!track) return;
    const scroller = target?.current ?? document;
    const note = () => {
      scrolled.current = true;
    };
    scroller.addEventListener("scroll", note, { passive: true, once: true });
    return () => scroller.removeEventListener("scroll", note);
  }, [track, target]);

  useEffect(() => {
    if (!track || !scrolled.current || (active ?? "") === idIn(location.hash)) return;
    // Safari allows only so many in half a minute.
    const timer = setTimeout(() => {
      const hash = active === null ? "" : `#${encodeURIComponent(active)}`;
      try {
        history.replaceState(history.state, "", `${location.pathname}${location.search}${hash}`);
      } catch {
        // A sandboxed frame has no history of its own.
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [track, active]);
}

/**
 * The headings of a page as links, with the one being read marked. It sticks beside the text, or on a
 * narrow screen above it as a bar that unfolds. Without children it draws a `TableOfContentsList`.
 */
export const TableOfContents = forwardRef<HTMLElement, TableOfContentsProps>(
  function TableOfContents(
    {
      items: given,
      from = "main",
      levels,
      label = "On this page",
      variant = "line",
      size = "md",
      phone = "disclosure",
      wideFrom = "lg",
      min = 2,
      trackHash = false,
      target,
      children,
      onKeyDown,
      ...props
    },
    ref,
  ) {
    const id = useId();
    const collected = useHeadings(given ? undefined : from, { levels });
    const items = given ?? collected;
    const ids = useMemo(() => items.map((item) => item.id), [items]);
    const { active, goTo } = useScrollSpy({ ids, target });
    useTrackedHash(trackHash, active, target);

    const nav = useRef<HTMLElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const isBar = useIsDrawn(trigger);
    const [asked, setAsked] = useState(false);
    const hasBar = wideFrom === "never" || (phone === "disclosure" && wideFrom !== "always");
    const open = asked && hasBar;
    const close = useCallback(() => setAsked(false), []);

    // The bar covers what a link leads to, unless the page knows how high it is.
    const inset = useEdgeInset("top", { active: isBar, order: 100, container: target });
    const merged = useMergedRefs<HTMLElement>(ref, nav, inset);

    // A window that has become wide shows the list anyway.
    const wasBar = useRef(false);
    useEffect(() => {
      if (wasBar.current && !isBar) close();
      wasBar.current = isBar;
    }, [isBar, close]);

    useEffect(() => {
      const element = nav.current;
      if (!open || !element) return;
      const root = element.getRootNode() as Document | ShadowRoot;
      const leave = (event: Event) => {
        if (!event.composedPath().includes(element)) close();
      };
      root.addEventListener("pointerdown", leave);
      root.addEventListener("focusin", leave);
      return () => {
        root.removeEventListener("pointerdown", leave);
        root.removeEventListener("focusin", leave);
      };
    }, [open, close]);

    const contents = useMemo<Contents>(
      () => ({
        items,
        active,
        goTo,
        variant,
        size,
        wide: wide[wideFrom],
        isBar,
        open,
        close,
        listId: `${id}-list`,
      }),
      [items, active, goTo, variant, size, wideFrom, isBar, open, close, id],
    );

    const current = items.find((item) => item.id === active)?.label;
    const element = usePart(
      "nav",
      "table-of-contents",
      cn(
        // Also in a grid or a row, where a child as high as the text would have no way to stick.
        "[position:sticky] top-[var(--glowyx-inset-before,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px)))] z-10 flex w-full min-w-0 flex-col self-start",
        barFocusTop,
        wide[wideFrom].nav,
        // Where no script could unfold the bar, the whole list stands at its place, and none of the text goes under it.
        hasBar ? wide[wideFrom].rests : wide[wideFrom].gone,
      ),
      {
        ...props,
        onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
          onKeyDown?.(event);
          if (event.key !== "Escape" || !open || event.defaultPrevented) return;
          event.preventDefault();
          event.stopPropagation();
          close();
          trigger.current?.focus();
        },
        children: (
          <ContentsContext.Provider value={contents}>
            <p
              id={`${id}-label`}
              data-slot="table-of-contents-label"
              className={cn(
                "mb-2 font-medium text-foreground text-sm",
                variant === "dots"
                  ? "sr-only"
                  : [wide[wideFrom].shows, hasBar && "noscript:block!"],
              )}
            >
              {label}
            </p>
            {hasBar && (
              <button
                ref={trigger}
                type="button"
                data-slot="table-of-contents-trigger"
                aria-expanded={open}
                aria-controls={contents.listId}
                onClick={() => setAsked(!open)}
                className={cn(
                  "flex min-h-11 w-full cursor-(--glowyx-cursor-action,pointer) items-center gap-2 border-border border-b bg-background px-3 py-2 text-start text-sm focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-inset focus-visible:ring-ring",
                  wide[wideFrom].hides,
                  "noscript:hidden",
                )}
              >
                <span data-slot="table-of-contents-trigger-label" className="font-medium">
                  {label}
                </span>
                {/* Always there, so that a page translator's own elements stay in it. */}
                <span
                  data-slot="table-of-contents-current"
                  className="min-w-0 flex-1 truncate text-muted-foreground"
                >
                  {current}
                </span>
                <ChevronDownIcon
                  aria-hidden="true"
                  data-slot="table-of-contents-chevron"
                  className={cn(
                    "size-4 shrink-0 text-muted-foreground transition-[rotate] duration-150 motion-reduce:transition-none",
                    open && "rotate-180",
                  )}
                />
              </button>
            )}
            {children ?? <TableOfContentsList />}
          </ContentsContext.Provider>
        ),
      },
      merged,
      { "aria-labelledby": `${id}-label`, "data-variant": variant, "data-size": size },
    );
    return items.length < min ? null : element;
  },
);

interface Entry {
  item: TableOfContentsItem;
  inside: Entry[];
}

/** Entries in entries. A level that is left out makes no step of its own. */
function nest(items: readonly TableOfContentsItem[]): Entry[] {
  const top: Entry[] = [];
  const trail: Entry[] = [];
  for (const item of items) {
    const level = item.level ?? 2;
    while (trail.length > 0 && (trail[trail.length - 1]?.item.level ?? 2) >= level) trail.pop();
    const entry: Entry = { item, inside: [] };
    (trail[trail.length - 1]?.inside ?? top).push(entry);
    trail.push(entry);
  }
  return top;
}

/** How deep a link is in the list, from 0. */
const DepthContext = createContext(0);

function Entries({ entries }: { entries: readonly Entry[] }): ReactElement {
  const depth = useContext(DepthContext);
  const { variant, wide } = useContents();
  return (
    <ul
      data-slot="table-of-contents-items"
      className={cn(
        "m-0 list-none p-0",
        depth > 0 && "ps-3.5",
        depth > 0 && variant === "dots" && wide.level,
      )}
    >
      {entries.map(({ item, inside }) => (
        <li key={item.id}>
          <TableOfContentsLink href={`#${encodeURIComponent(item.id)}`}>
            {item.label}
          </TableOfContentsLink>
          {inside.length > 0 && (
            <DepthContext.Provider value={depth + 1}>
              <Entries entries={inside} />
            </DepthContext.Provider>
          )}
        </li>
      ))}
    </ul>
  );
}

export interface TableOfContentsListOwnProps {
  /** `li` elements with a `TableOfContentsLink` in each. Default: all items, nested by level. */
  children?: ReactNode | undefined;
}
export type TableOfContentsListProps = TableOfContentsListOwnProps & PartProps<"div">;

/** Between the current entry and the edge of a list that scrolls, in px. */
const ROOM = 40;

/**
 * The list of links. It scrolls by itself when it is higher than the window, and keeps the current entry
 * in view. In a bar it is what unfolds.
 */
export const TableOfContentsList = forwardRef<HTMLElement, TableOfContentsListProps>(
  function TableOfContentsList({ children, ...props }, ref) {
    const { items, active, variant, wide, open, listId } = useContents();
    const reduced = useReducedMotion();
    const box = useRef<HTMLElement>(null);
    const content = useRef<HTMLDivElement>(null);
    const light = useRef<HTMLSpanElement>(null);
    const merged = useMergedRefs<HTMLElement>(ref, box);

    /** The light lies beside the current entry. */
    const place = useCallback(() => {
      const mark = light.current;
      if (!mark) return;
      const link = content.current?.querySelector("[aria-current=location]");
      const { height = 0, top = 0 } = link?.getBoundingClientRect() ?? {};
      if (!height) {
        delete mark.dataset.placed;
        return;
      }
      const from = content.current?.getBoundingClientRect().top ?? 0;
      const appears = mark.dataset.placed === undefined;
      // It glides from entry to entry, and not from wherever it was when it went out.
      if (appears) mark.style.transition = "none";
      mark.style.translate = `0 ${top - from}px`;
      mark.style.height = `${height}px`;
      if (!appears) return;
      mark.getBoundingClientRect();
      mark.style.transition = "";
      mark.dataset.placed = "";
    }, []);

    // All of these move the current entry.
    useIsomorphicLayoutEffect(place, [active, items, open, children, variant, place]);
    const attach = useCallback(
      (element: HTMLElement) => {
        if (typeof ResizeObserver === "undefined") return;
        const sizes = new ResizeObserver(place);
        sizes.observe(element);
        return () => sizes.disconnect();
      },
      [place],
    );
    useAttach(content, attach);

    // By the list's own scrolling. scrollIntoView would move the page as well.
    const wasOpen = useRef(open);
    useEffect(() => {
      const list = box.current;
      const opens = open && !wasOpen.current;
      wasOpen.current = open;
      const link = active === null ? null : list?.querySelector("[aria-current=location]");
      if (!list || !link || list.scrollHeight <= list.clientHeight + 1) return;
      const { top, bottom } = link.getBoundingClientRect();
      const from = list.getBoundingClientRect().top;
      const above = top - from - ROOM;
      const below = bottom - from + ROOM - list.clientHeight;
      if (above >= 0 && below <= 0) return;
      list.scrollTo({
        top: list.scrollTop + (above < 0 ? above : below),
        behavior: reduced || opens ? "instant" : "smooth",
      });
    }, [active, open, reduced]);

    return usePart(
      "div",
      "table-of-contents-list",
      cn(
        "min-h-0 overflow-y-auto overscroll-contain [scrollbar-width:thin]",
        open
          ? [
              "absolute inset-x-0 top-full max-h-[min(24rem,60dvh)] rounded-b-lg border border-border border-t-0 bg-popover p-3 text-popover-foreground",
              popupClasses.shadow,
              "transition-opacity duration-150 motion-reduce:transition-none starting:opacity-0",
            ]
          : [
              wide.shows,
              "noscript:block!",
              // The names stand below the heading, and the ring of a link has its room.
              variant === "plain" && "-ms-2",
            ],
      ),
      {
        ...props,
        children: (
          <TooltipProvider>
            <div
              ref={content}
              data-slot="table-of-contents-content"
              className={cn("relative", variant === "line" && "border-border border-s")}
            >
              {variant === "line" && (
                <span
                  ref={light}
                  aria-hidden="true"
                  data-slot="table-of-contents-light"
                  className="pointer-events-none absolute -start-px top-0 z-1 w-0.5 rounded-full bg-(--glowyx-table-of-contents-fill,--theme(--color-primary)) opacity-0 shadow-[0_0_8px_color-mix(in_oklab,var(--glow-1,transparent)_calc(var(--glow-dark,0)*80%),transparent)] transition-[translate,opacity] duration-150 data-placed:opacity-100 motion-reduce:transition-none forced-colors:bg-[Highlight]"
                />
              )}
              {children ? (
                <ul data-slot="table-of-contents-items" className="m-0 list-none p-0">
                  {children}
                </ul>
              ) : (
                <Entries entries={nest(items)} />
              )}
            </div>
          </TooltipProvider>
        ),
      },
      merged,
      { id: listId },
    );
  },
);

export interface TableOfContentsLinkOwnProps {
  /** The address of the heading on this page, such as `"#install"`. */
  href: string;
}
export type TableOfContentsLinkProps = TableOfContentsLinkOwnProps & PartProps<"a">;

const linkSizes = {
  sm: "min-h-7 py-1 text-[0.8125rem]/5",
  md: "min-h-8 py-1.5 text-sm/5",
};

const linkClasses = cn(
  "group/toc-link relative flex min-w-0 items-center rounded-sm pe-2 text-start text-muted-foreground no-underline wrap-anywhere pointer-coarse:min-h-11",
  "transition-colors duration-150 hover:text-foreground motion-reduce:transition-none",
  // Inside the row: a list that scrolls would cut off a ring outside it.
  "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-inset focus-visible:ring-ring",
  "aria-[current=location]:text-foreground",
);

/**
 * Heavier, but as wide as before: with another weight a name would wrap elsewhere while one scrolls, and
 * the list would jump.
 */
const heavier =
  "aria-[current=location]:[-webkit-text-stroke:0.03em_currentColor] forced-colors:aria-[current=location]:bg-[Highlight] forced-colors:aria-[current=location]:text-[HighlightText] forced-colors:aria-[current=location]:forced-color-adjust-none";

/** A link to a heading. It knows by itself whether that is the one being read. */
export const TableOfContentsLink = forwardRef<HTMLElement, TableOfContentsLinkProps>(
  function TableOfContentsLink({ href, onClick, children, ...props }, ref) {
    const { active, goTo, variant, size, wide, isBar, close } = useContents();
    const depth = useContext(DepthContext);
    const id = idIn(href);
    const dots = variant === "dots";
    const link = usePart(
      "a",
      "table-of-contents-link",
      cn(
        linkClasses,
        linkSizes[size],
        variant === "line" ? "ps-4" : "ps-2",
        variant !== "line" && heavier,
      ),
      {
        ...props,
        href,
        onClick: (event: MouseEvent<HTMLAnchorElement>) => {
          onClick?.(event);
          const { button, metaKey, ctrlKey, shiftKey, altKey } = event;
          if (event.defaultPrevented || button !== 0) return;
          if (metaKey || ctrlKey || shiftKey || altKey) return;
          close();
          const root = event.currentTarget.getRootNode() as Document | ShadowRoot;
          // Without the heading it stays an ordinary link.
          if (!root.getElementById(id)) return;
          event.preventDefault();
          goTo(id);
        },
        children: dots ? (
          <>
            <span data-slot="table-of-contents-name" className={wide.words}>
              {children}
            </span>
            <span
              aria-hidden="true"
              data-slot="table-of-contents-dot"
              className={cn(
                wide.shows,
                "ms-auto h-0.5 rounded-full bg-muted-foreground/60 transition-colors duration-150 group-hover/toc-link:bg-foreground group-aria-[current=location]/toc-link:w-7 group-aria-[current=location]/toc-link:bg-(--glowyx-table-of-contents-fill,--theme(--color-primary)) motion-reduce:transition-none forced-colors:bg-[CanvasText] forced-colors:group-hover/toc-link:bg-[CanvasText] forced-colors:group-aria-[current=location]/toc-link:bg-[HighlightText]",
                depth === 0 ? "w-5" : "w-3",
              )}
            />
          </>
        ) : (
          children
        ),
      },
      ref,
      { "aria-current": active !== null && active === id ? "location" : undefined },
    );
    if (!dots) return link;
    return (
      <Tooltip disabled={isBar}>
        <TooltipTrigger render={link} data-slot={undefined} />
        <TooltipContent side="inline-start">{children}</TooltipContent>
      </Tooltip>
    );
  },
);

export interface TableOfContentsProgressOwnProps {
  /** The text that is read. Default: the nearest element around all headings. */
  of?: RefObject<HTMLElement | null> | undefined;
}
export type TableOfContentsProgressProps = TableOfContentsProgressOwnProps &
  Omit<PartProps<"div">, "children">;

/** The nearest element that holds both the first and the last heading. */
function around(root: Document | ShadowRoot, ids: readonly string[]): Element | null {
  const last = root.getElementById(ids[ids.length - 1] ?? "");
  let text = root.getElementById(ids[0] ?? "")?.parentElement ?? null;
  while (text && last && !text.contains(last)) text = text.parentElement;
  return text;
}

/** A line that fills up as the text is read: along the lower edge of the bar, or above the list. */
export const TableOfContentsProgress = forwardRef<HTMLElement, TableOfContentsProgressProps>(
  function TableOfContentsProgress({ of, ...props }, ref) {
    const { items, wide } = useContents();
    const line = useRef<HTMLSpanElement>(null);
    const text = useRef<Element | null>(null);

    // Before the hook below looks, after every render.
    useEffect(() => {
      const root = line.current?.getRootNode() as Document | ShadowRoot | undefined;
      const ids = items.map((item) => item.id);
      text.current = of ? of.current : root ? around(root, ids) : null;
    });

    useScrollProgress(text, () => {
      const element = text.current;
      const at = element && placeInView(element, findScroller(element, "y"), "y");
      if (!at) return;
      const { box, view } = at;
      // Read when its end is on the screen. A text that fits there whole is read at once.
      const way = box.size - view.size;
      const seen = view.start + view.size - box.start - box.size > -1;
      const share = way > 0 ? Math.min(1, Math.max(0, (view.start - box.start) / way)) : 0;
      const read = seen ? 1 : share;
      line.current?.style.setProperty("--glowyx-toc-read", read.toFixed(4));
    });

    return usePart(
      "div",
      "table-of-contents-progress",
      cn(
        "absolute inset-x-0 bottom-0 z-1 h-0.5 shrink-0 overflow-hidden bg-muted forced-colors:bg-[Canvas]",
        wide.progress,
      ),
      {
        ...props,
        children: (
          <span
            ref={line}
            data-slot="table-of-contents-read"
            className="block h-full origin-[0_0] scale-x-(--glowyx-toc-read,0) rounded-[inherit] bg-(--glowyx-table-of-contents-fill,--theme(--color-primary)) rtl:origin-[100%_0] forced-colors:bg-[Highlight]"
          />
        ),
      },
      ref,
      // What it says a screen reader knows by itself, and would beep at each step.
      { "aria-hidden": true },
    );
  },
);
