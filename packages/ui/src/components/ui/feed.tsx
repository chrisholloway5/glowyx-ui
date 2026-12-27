"use client";

import { cn } from "cn";
import { ArrowDownIcon, ArrowUpIcon } from "lucide-react";
import {
  Component,
  createContext,
  type ForwardedRef,
  Fragment,
  forwardRef,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { isEditable } from "../../lib/hotkey.js";
import { findScroller, pageOf } from "../../lib/scroll-range.js";
import { tabbableIn } from "../../lib/tabbable.js";
import { Button, type ButtonProps } from "./button.js";
import { LoadMore, type LoadMoreLabels, type LoadMoreOwnProps } from "./load-more.js";
import { Skeleton } from "./skeleton.js";

type Key = string | number;

export interface FeedLabels extends LoadMoreLabels {
  /** On the pill, and said to screen readers. Default `"4 new"`. */
  new: (count: number) => string;
  /** In a feed without items. Default `"Nothing here yet"`. */
  empty: string;
}

const newText = (count: number) => `${count} new`;

/** A new count is said at most this often, in ms. */
const QUIET = 60_000;
/** How long after `onShowNew` the new items may take to come, in ms. */
const PATIENCE = 1000;

const ITEM = "[data-slot=feed-item]";
/** Page Up and Page Down belong to these themselves. */
const PAGED =
  "input,video,audio,[role=slider],[role=spinbutton],[role=scrollbar],[role=listbox],[role=combobox],[role=menu],[role=tree],[role=grid],[role=treegrid]";

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function warnAboutDouble(key: Key): void {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  console.warn(`Glowyx UI: the Feed got two items with the key "${key}", and draws the first.`);
}

/** The articles of this feed, without those of a feed inside one of them. */
const itemsOf = (feed: Element) =>
  [...feed.querySelectorAll<HTMLElement>(ITEM)].filter(
    (item) => item.parentElement?.closest("[role=feed]") === feed,
  );

/** The upper edge of what people see of the page, or of the box that scrolls. */
const topOf = (scroller: Element | null) => scroller?.getBoundingClientRect().top ?? 0;

/** Brings an item in sight: whole if it fits, else its beginning. jsdom has no scrollIntoView. */
function reach(item: HTMLElement) {
  item.focus({ preventScroll: true });
  const { clientHeight } = findScroller(item, "y") ?? pageOf(item);
  const fits = item.getBoundingClientRect().height <= clientHeight;
  item.scrollIntoView?.({ block: fits ? "nearest" : "start", behavior: "instant" });
}

/** The value to put back, and the frame that does it, for each box that the browser may not move. */
const still = new WeakMap<HTMLElement, { value: string; frame: number }>();

/** Some browsers hold the place by themselves, and some don't: for the next two frames none does. */
function keepStill(box: HTMLElement) {
  const before = still.get(box);
  if (before) cancelAnimationFrame(before.frame);
  const value = before ? before.value : box.style.getPropertyValue("overflow-anchor");
  box.style.setProperty("overflow-anchor", "none");
  const wait = (frames: number) => {
    const frame = requestAnimationFrame(() => {
      if (frames > 1) return wait(frames - 1);
      still.delete(box);
      box.style.setProperty("overflow-anchor", value);
    });
    still.set(box, { value, frame });
  };
  wait(2);
}

interface BeforeProps {
  keys: readonly Key[];
  /** Called just before the items change. What it returns is called right after. */
  note: () => (() => void) | null;
}

/** Draws nothing. Only a class is told of the moment before React puts in other items. */
class Before extends Component<BeforeProps> {
  override getSnapshotBeforeUpdate({ keys }: BeforeProps): (() => void) | null {
    const { keys: next, note } = this.props;
    // What comes in behind the others moves nothing.
    return keys.some((key, at) => key !== next[at]) ? note() : null;
  }
  override componentDidUpdate(_: BeforeProps, __: unknown, hold: (() => void) | null): void {
    hold?.();
  }
  override render(): null {
    return null;
  }
}

/** What it scrolls to stands 16px below the upper edge, or below a bar that stays there. */
const below =
  "scroll-mt-[calc(max(0px,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-var(--glowyx-kept-top,0px))+1rem)]";

/** Where an item stands. A size of -1 says that nobody knows it. */
const PlaceContext = createContext<{ index: number; size: number } | null>(null);

export interface FeedOwnProps<Item>
  extends Pick<LoadMoreOwnProps, "error" | "resetKey" | "target" | "href"> {
  /** What is in it, for screen readers, such as "News". */
  label?: string | undefined;
  /** The id of a heading that names it, instead of `label`. */
  labelledBy?: string | undefined;
  /** What it shows, the newest or best first. */
  items: readonly Item[];
  /** What tells an item from the others for good, such as its id. */
  getKey: (item: Item) => Key;
  /** Draws an item, with a FeedItem around it. */
  children: (item: Item, index: number) => ReactNode;
  /** Whether there are more items below. Default `false`. */
  hasMore?: boolean | undefined;
  /**
   * Fetches the next items and puts them behind yours. The promise settles when that is done, and a
   * rejection shows the error with a button to try again.
   */
  onLoadMore?: LoadMoreOwnProps["onLoadMore"] | undefined;
  /**
   * How often it loads by itself as people come near the end. After that a button waits for a press, so
   * that what is below the feed can be reached. Default `3`.
   */
  auto?: boolean | number | undefined;
  /** Whether there are newer items above, in a feed that begins in the middle. Default `false`. */
  hasNewer?: boolean | undefined;
  /** Fetches the newer items and puts them before yours. What people read stays where it is. */
  onLoadNewer?: LoadMoreOwnProps["onLoadMore"] | undefined;
  /** How many items there are in all, if you know it. */
  total?: number | undefined;
  /** The first items are on their way. Default `false`. */
  loading?: boolean | undefined;
  /** How many new items wait to be shown. They are offered on a pill that stays in sight. Default `0`. */
  newCount?: number | undefined;
  /**
   * The pill was pressed: put the new items before yours. The feed goes to its beginning then, with the
   * focus on the first.
   */
  onShowNew?: (() => unknown) | undefined;
  /**
   * `"show"` calls `onShowNew` by itself while people are at the beginning of the feed and have the focus
   * elsewhere. Default `"offer"`.
   */
  fresh?: "offer" | "show" | undefined;
  /** The item to begin at, such as the one that people come back from. */
  initialKey?: Key | undefined;
  /** Room between the items, or a thin line. Default `"gap"`. */
  separation?: "gap" | "lines" | undefined;
  /** How many stand side by side at most. Each has at least 14rem. Default `1`. */
  columns?: 1 | 2 | 3 | undefined;
  /** What stands in for an item that is on its way, or `null` for nothing. */
  skeleton?: ReactNode | undefined;
  /** What an empty feed shows instead of `labels.empty`. */
  empty?: ReactNode | undefined;
  /** The words it writes itself, for another language. */
  labels?: Partial<FeedLabels> | undefined;
}

export type FeedProps<Item> = FeedOwnProps<Item> &
  Omit<PartProps<"div">, keyof FeedOwnProps<Item> | "aria-label" | "aria-labelledby">;

const defaultSkeleton = (
  <div data-slot="feed-skeleton" className="flex flex-col gap-3 py-1">
    <div data-slot="feed-skeleton-head" className="flex items-center gap-3">
      <Skeleton className="size-9 rounded-full" />
      <Skeleton className="h-4 w-32" />
    </div>
    <Skeleton className="h-4 w-full" />
    <Skeleton className="h-4 w-3/5" />
  </div>
);

const Stream = forwardRef(function Feed<Item>(
  {
    label,
    labelledBy,
    items,
    getKey,
    children: draw,
    hasMore = false,
    onLoadMore,
    auto = 3,
    hasNewer = false,
    onLoadNewer,
    total,
    loading = false,
    newCount = 0,
    onShowNew,
    fresh = "offer",
    initialKey,
    separation = "gap",
    columns = 1,
    skeleton = defaultSkeleton,
    empty,
    labels,
    error,
    resetKey,
    target,
    href,
    ...props
  }: FeedProps<Item>,
  ref: ForwardedRef<HTMLElement>,
) {
  const { new: newLabel = newText, empty: emptyLabel = "Nothing here yet", ...more } = labels ?? {};
  const root = useRef<HTMLElement>(null);
  const merged = useMergedRefs<HTMLElement>(ref, root);
  const list = useRef<HTMLDivElement>(null);
  const nothing = useRef<HTMLDivElement>(null);
  const { announce, region } = useAnnounce();
  const [isBusy, setBusy] = useState(false);

  // A server that sends pages while items are added sends some of them twice.
  const known = new Set<Key>();
  const doubles: Key[] = [];
  const shown = items.filter((item) => {
    const key = getKey(item);
    if (known.has(key)) doubles.push(key);
    return known.size < known.add(key).size;
  });
  const keys = [...known];
  const double = doubles[0];
  useEffect(() => {
    if (double !== undefined) warnAboutDouble(double);
  }, [double]);

  // ---- The place of the reader.

  /** The new items are asked for, and the feed goes to its beginning once they are there. */
  const wantsTop = useRef(false);
  /** Load More holds the place by itself then. */
  const isLoadingNewer = useRef(false);
  const scrollerOf = (element: Element) => target?.current ?? findScroller(element, "y");
  const note = () => {
    const feed = list.current;
    if (!feed || wantsTop.current || isLoadingNewer.current) return null;
    const scroller = scrollerOf(feed);
    const edge = topOf(scroller);
    const places = itemsOf(feed).map((item) => [item, item.getBoundingClientRect()] as const);
    const [first] = places;
    // Somebody at the beginning sees them come. For everybody else what they read stays in its place.
    if (!first || first[1].top >= edge - 1) return null;
    const read = places.filter(([, { bottom }]) => bottom > edge);
    // Below the feed, its end is what holds everything.
    if (read.length === 0) read.push(places[places.length - 1] ?? first);
    const box = (scroller ?? pageOf(feed)) as HTMLElement;
    keepStill(box);
    return () => {
      // What they read may be gone too, and then the next one stays.
      const left = read.find(([item]) => item.isConnected);
      if (!left) return;
      const [item, { top }] = left;
      const by = item.getBoundingClientRect().top - top;
      if (Math.abs(by) >= 1) box.scrollTo?.({ top: box.scrollTop + by, behavior: "instant" });
    };
  };

  const hasBegun = useRef(false);
  const firstKey = useRef<Key | undefined>(undefined);
  useIsomorphicLayoutEffect(() => {
    const before = firstKey.current;
    firstKey.current = keys[0];
    const start = root.current;
    const feed = list.current;
    if (!start || !feed || keys.length === 0 || before === keys[0]) return;
    const drawn = itemsOf(feed);

    const item = initialKey === undefined ? undefined : drawn[keys.indexOf(initialKey)];
    const isBeginning = !hasBegun.current;
    hasBegun.current = true;
    if (isBeginning && item) {
      const go = () => {
        const { activeElement, body } = item.ownerDocument;
        if (!activeElement || activeElement === body) item.focus({ preventScroll: true });
        item.scrollIntoView?.({ block: "start", behavior: "instant" });
      };
      go();
      // A router may send a page to its top right after it has come.
      requestAnimationFrame(() => item.isConnected && go());
      return;
    }

    if (!wantsTop.current) return;
    wantsTop.current = false;
    const scroller = scrollerOf(start);
    // The page's scroll padding may hold the room for the bars, and the margin the rest.
    const room =
      (Number.parseFloat(getComputedStyle(start).scrollMarginTop) || 0) +
      (Number.parseFloat(getComputedStyle(scroller ?? pageOf(start)).scrollPaddingTop) || 0);
    if (start.getBoundingClientRect().top < topOf(scroller) + room) {
      start.scrollIntoView?.({ block: "start", behavior: "instant" });
    }
    drawn[0]?.focus({ preventScroll: true });
  });

  const { run: showNew, pending: isShowing } = useAsyncAction<void, [isAsked: boolean]>(
    async (_, isAsked: boolean) => {
      wantsTop.current = isAsked;
      await onShowNew?.();
    },
    {
      onSuccess: () => void setTimeout(() => (wantsTop.current = false), PATIENCE),
      onError: () => (wantsTop.current = false),
    },
  );
  const showByItself = useStableCallback(() => {
    const element = root.current;
    if (!element || fresh !== "show") return false;
    const { activeElement, visibilityState } = element.ownerDocument;
    const isAtTop = element.getBoundingClientRect().top >= topOf(scrollerOf(element)) - 1;
    if (!isAtTop || element.contains(activeElement) || visibilityState === "hidden") return false;
    void showNew(false);
    return true;
  });
  const sayNew = useStableCallback(() => announce(newLabel(newCount)));
  const saidAt = useRef(Number.NEGATIVE_INFINITY);
  useEffect(() => {
    if (newCount <= 0 || showByItself()) return undefined;
    const timer = setTimeout(
      () => {
        saidAt.current = performance.now();
        sayNew();
      },
      Math.max(0, saidAt.current + QUIET - performance.now()),
    );
    return () => clearTimeout(timer);
  }, [newCount, sayNew, showByItself]);

  // ---- The focus.

  const focusedAt = useRef(0);
  // Whoever removes an item with a button in it goes on at the next one.
  useFocusHandover(root, keys, () => {
    const feed = list.current;
    const drawn = feed ? itemsOf(feed) : [];
    return drawn[Math.min(focusedAt.current, drawn.length - 1)] ?? nothing.current;
  });

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const feed = list.current;
    const { key, ctrlKey, altKey, shiftKey, metaKey } = event;
    const from = event.target as Element;
    // A menu of an item is elsewhere in the page, and its keys still come by here.
    if (!feed?.contains(from) || event.defaultPrevented || altKey || shiftKey || metaKey) return;
    const isBack = key === (ctrlKey ? "Home" : "PageUp");
    if (!isBack && key !== (ctrlKey ? "End" : "PageDown")) return;
    const paged = from.closest(PAGED);
    if (isEditable(from) || (paged && feed.contains(paged))) return;

    let next: HTMLElement | null | undefined;
    if (ctrlKey) {
      const start = root.current as HTMLElement;
      const page = start.closest("[role=dialog],[role=alertdialog]") ?? start.ownerDocument.body;
      const side = isBack ? Node.DOCUMENT_POSITION_PRECEDING : Node.DOCUMENT_POSITION_FOLLOWING;
      const outside = tabbableIn(page).filter(
        (stop) => !start.contains(stop) && start.compareDocumentPosition(stop) & side,
      );
      next = isBack
        ? (start.querySelector<HTMLElement>("[data-slot=feed-new]") ?? outside.pop())
        : outside[0];
      next?.focus();
    } else {
      const drawn = itemsOf(feed);
      next = drawn[drawn.findIndex((item) => item.contains(from)) + (isBack ? -1 : 1)];
      if (next) reach(next);
    }
    // At either end the page scrolls as ever.
    if (next) event.preventDefault();
  };

  // ---- Drawn.

  const isEmpty = shown.length === 0;
  const isFirst = isEmpty && (loading || (hasMore && auto !== false && auto !== 0 && !error));
  const size = hasMore || hasNewer ? (total ?? -1) : Math.max(total ?? 0, shown.length);
  const layout =
    columns > 1
      ? "grid items-start gap-(--glowyx-feed-gap,--spacing(4))"
      : separation === "lines"
        ? // The line stands between the items: as a border of theirs it would follow their round corners.
          "flex flex-col gap-(--glowyx-feed-gap,--spacing(10)) [&>:where(:not(:first-child))]:relative [&>:where(:not(:first-child))]:before:pointer-events-none [&>:where(:not(:first-child))]:before:absolute [&>:where(:not(:first-child))]:before:inset-x-0 [&>:where(:not(:first-child))]:before:top-[calc(var(--glowyx-feed-gap,--spacing(10))/-2)] [&>:where(:not(:first-child))]:before:border-border [&>:where(:not(:first-child))]:before:border-t"
        : "flex flex-col gap-(--glowyx-feed-gap,--spacing(4))";
  const load = async (options: { signal: AbortSignal }) => {
    setBusy(true);
    try {
      await onLoadMore?.(options);
    } finally {
      setBusy(false);
    }
  };

  return usePart(
    "div",
    "feed",
    `relative flex w-full flex-col ${below}`,
    {
      ...props,
      children: (
        <>
          <Before keys={keys} note={note} />
          {region}
          {newCount > 0 && onShowNew && (
            // Takes no room, so nothing moves when it comes.
            <div
              data-slot="feed-pill"
              className="pointer-events-none sticky top-[calc(var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))+1.5rem)] z-10 flex h-0 justify-center overflow-visible [overflow-anchor:none] print:hidden"
            >
              <FeedNew
                count={newCount}
                label={newLabel}
                loading={isShowing}
                onClick={() => void showNew(true)}
                className="pointer-events-auto -translate-y-1/2"
              />
            </div>
          )}
          {onLoadNewer && hasNewer && (
            <LoadMore
              at="start"
              hasMore
              list={list}
              target={target}
              resetKey={resetKey}
              labels={more}
              onLoadMore={async (options) => {
                isLoadingNewer.current = true;
                try {
                  await onLoadNewer(options);
                } finally {
                  // The items are drawn after the promise.
                  setTimeout(() => (isLoadingNewer.current = false), PATIENCE);
                }
              }}
            />
          )}
          {/* Not busy while more is on its way: some screen readers leave out all that is busy. */}
          <div
            ref={list}
            role="feed"
            data-slot="feed-items"
            aria-label={labelledBy ? undefined : label}
            aria-labelledby={labelledBy}
            className={cn(layout, isEmpty && "hidden")}
            style={
              columns > 1
                ? {
                    gridTemplateColumns: `repeat(auto-fill,minmax(min(100%,max(14rem,(100% - ${columns - 1}rem)/${columns})),1fr))`,
                  }
                : undefined
            }
            onKeyDown={onKeyDown}
            onFocus={({ target }) => {
              const drawn = list.current ? itemsOf(list.current) : [];
              const at = drawn.findIndex((item) => item.contains(target));
              if (at >= 0) focusedAt.current = at;
            }}
          >
            {shown.map((item, index) => (
              <PlaceContext.Provider key={keys[index]} value={{ index, size }}>
                {draw(item, index)}
              </PlaceContext.Provider>
            ))}
          </div>
          {(isBusy || loading || isFirst) && skeleton !== null && (
            <div
              data-slot="feed-waiting"
              aria-hidden="true"
              className={cn("flex flex-col gap-6", !isEmpty && "pt-6")}
            >
              {[0, 1, 2].map((one) => (
                <Fragment key={one}>{skeleton}</Fragment>
              ))}
            </div>
          )}
          {isEmpty && !isFirst && !hasMore && (
            <div
              ref={nothing}
              tabIndex={-1}
              data-slot="feed-empty"
              className="py-10 text-center text-muted-foreground focus-visible:outline-hidden"
            >
              {empty ?? emptyLabel}
            </div>
          )}
          {onLoadMore && (!isEmpty || (hasMore && !loading)) && (
            <LoadMore
              onLoadMore={load}
              hasMore={hasMore}
              auto={auto}
              loaded={shown.length}
              total={total}
              loading={loading}
              error={error}
              resetKey={resetKey}
              list={list}
              target={target}
              href={href}
              labels={more}
            />
          )}
        </>
      ),
    },
    merged,
  );
});

/**
 * A stream of posts or news that grows as people read. What is new waits on a pill until they ask for
 * it, and nothing that comes moves what they read.
 */
// forwardRef loses the type of the items, so that `getKey` and the children would not know what they get.
export const Feed = Stream as <Item>(
  props: FeedProps<Item> & RefAttributes<HTMLElement>,
) => ReactElement;

export interface FeedItemOwnProps {
  /** The id of what names the item, such as its heading. */
  labelledBy?: string | undefined;
  /** The id of what a screen reader says after the name, such as the first words. */
  describedBy?: string | undefined;
}

export type FeedItemProps = FeedItemOwnProps & PartProps<"article">;

/** One item of a Feed. The focus stops at it, and Page Down goes on to the next. */
export const FeedItem = forwardRef<HTMLElement, FeedItemProps>(function FeedItem(
  { labelledBy, describedBy, ...props },
  ref,
) {
  const place = useContext(PlaceContext);
  return usePart(
    "article",
    "feed-item",
    `min-w-0 scroll-mb-4 ${below} rounded-(--glowyx-radius-card,--theme(--radius-xl)) focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background`,
    { tabIndex: 0, ...props },
    ref,
    {
      "aria-labelledby": labelledBy,
      "aria-describedby": describedBy,
      "aria-posinset": place ? place.index + 1 : undefined,
      "aria-setsize": place?.size,
    },
  );
});

export interface FeedNewOwnProps {
  /** How many are new. With 0 there is no pill. */
  count: number;
  /** Its words. Default `"4 new"`. */
  label?: ((count: number) => string) | undefined;
  /** Where the new ones are: above, or below as in a chat or a log. Default `"up"`. */
  direction?: "up" | "down" | undefined;
}

export type FeedNewProps = FeedNewOwnProps & Omit<ButtonProps, keyof FeedNewOwnProps | "children">;

/** The pill that offers what is new. Feed has one of its own: this is for a chat or a log of yours. */
export const FeedNew = forwardRef<HTMLElement, FeedNewProps>(function FeedNew(
  { count, label = newText, direction = "up", size = "sm", className, ...props },
  ref,
) {
  const Arrow = direction === "down" ? ArrowDownIcon : ArrowUpIcon;
  if (count <= 0) return null;
  return (
    <Button
      ref={ref}
      size={size}
      data-slot="feed-new"
      className={cn(
        "rounded-full shadow-[0_0.5rem_1.5rem_-0.375rem_color-mix(in_oklab,var(--glow-1,--theme(--color-primary))_60%,transparent)]",
        "transition-[opacity,translate,background-color] duration-200 starting:opacity-0 motion-safe:starting:translate-x-0 motion-safe:starting:-translate-y-full",
        className,
      )}
      {...props}
    >
      <Arrow aria-hidden="true" />
      {label(count)}
    </Button>
  );
});
