"use client";

import { cn } from "cn";
import { ArrowDownIcon, ArrowUpIcon, RotateCwIcon } from "lucide-react";
import {
  forwardRef,
  type MouseEvent,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useInView } from "../../hooks/use-in-view.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { linkTo } from "../../lib/script-address.js";
import { findScroller, pageOf } from "../../lib/scroll-range.js";
import { Button, buttonVariants } from "./button.js";

export interface LoadMoreLabels {
  /** Default `"Load more"`. */
  load: string;
  /** Default `"Loading"`. */
  loading: string;
  /** On the button after an error. Default `"Try again"`. */
  retry: string;
  /** What is said after an error, or a function that makes it of the error. Default `"That didn't load."` */
  error: string | ((error: unknown) => string);
  /** When there is no more. `null` for nothing. Default `"That's everything"`. */
  end: string | null;
  /** Above the line of `progress`. Default `"40 of 312"`, or `"40 loaded"` without a total. */
  count: (loaded: number, total: number | undefined) => string;
  /** Said to screen readers once more is there. Default `"20 more loaded, 60 of 312"`. */
  added: (added: number, loaded: number | undefined, total: number | undefined) => string;
}

export interface LoadMoreOwnProps {
  /**
   * Fetches the next entries and puts them in your list. The promise settles when that is done, and a
   * rejection shows the error. `signal` is aborted when `resetKey` changes or this goes away.
   */
  onLoadMore: (options: { signal: AbortSignal }) => Promise<unknown>;
  /** Whether there are more entries. */
  hasMore: boolean;
  /**
   * Loads by itself as people come near the end: always, or so many times, after which the button
   * waits for a press and a footer can be reached. Default `false`.
   */
  auto?: boolean | number | undefined;
  /** How far before the end `auto` begins, in px. Default `400`. */
  ahead?: number | undefined;
  /** How many entries are there. With `0`, and no more to come, nothing is drawn. */
  loaded?: number | undefined;
  /** How many there are in all. */
  total?: number | undefined;
  /** `progress` adds a line with "40 of 312" above it. Default `"button"`. */
  variant?: "button" | "text" | "progress" | undefined;
  /** Which end of the list it stands at: `start` for older messages above. Default `"end"`. */
  at?: "end" | "start" | undefined;
  /** For a request that something else has under way, such as the first page. Default `false`. */
  loading?: boolean | undefined;
  /** An error that is kept elsewhere, as by a data library whose promise doesn't reject. */
  error?: unknown | undefined;
  /** A new value, such as the filter, starts over: the request under way is aborted and forgotten. */
  resetKey?: string | number | undefined;
  /** The next page's address. Until the page's script runs, the button is a link to it. */
  href?: string | undefined;
  /** The element around the entries. Default: the list beside this component. */
  list?: RefObject<HTMLElement | null> | undefined;
  /** The element that scrolls. Default: the nearest one around it, or the page. */
  target?: RefObject<HTMLElement | null> | undefined;
  /** The words it writes itself, for another language. */
  labels?: Partial<LoadMoreLabels> | undefined;
}
export type LoadMoreProps = LoadMoreOwnProps &
  Omit<PartProps<"div">, keyof LoadMoreOwnProps | "children">;

const of = (loaded: number, total: number | undefined) =>
  total === undefined ? `${loaded} loaded` : `${loaded} of ${total}`;

const defaultLabels: LoadMoreLabels = {
  load: "Load more",
  loading: "Loading",
  retry: "Try again",
  error: "That didn't load.",
  end: "That's everything",
  count: of,
  added: (added, loaded, total) =>
    loaded === undefined ? `${added} more loaded` : `${added} more loaded, ${of(loaded, total)}`,
};

/** How long the list may take to show what a request has brought, in ms. */
const PATIENCE = 300;
/** How long the place is still held afterwards, while pictures get their size, in ms. */
const HOLD = 500;
/** After so many answers without anything new it no longer loads by itself. */
const EMPTY = 2;

const ENTRIES = "ul,ol,tbody,[role=feed],[role=list],[role=log]";

/** Moves the focus to an entry, which mostly can't take it by itself, for as long as it stays there. */
function focusOn(element: HTMLElement, options: FocusOptions) {
  const root = element.getRootNode() as Document | ShadowRoot;
  element.focus(options);
  if (root.activeElement === element || element.hasAttribute("tabindex")) return;
  element.setAttribute("tabindex", "-1");
  element.focus(options);
  element.addEventListener("blur", () => element.removeAttribute("tabindex"), { once: true });
}

/**
 * Keeps what one reads where it is while entries come in above it, until the function it returns is
 * called. Counted from the start of what scrolls, so that people may go on scrolling. `above` is what
 * else stands there and may change its height.
 */
function holdPlace(list: Element, above: Element | null, scroller: Element | null): () => void {
  const box = (scroller ?? pageOf(list)) as HTMLElement;
  const anchor = list.firstElementChild;
  if (!anchor) return () => {};
  const placeOf = () => {
    const from = scroller ? scroller.getBoundingClientRect().top : 0;
    return anchor.getBoundingClientRect().top - from + box.scrollTop;
  };
  let place = placeOf();
  const correct = () => {
    if (!anchor.isConnected) return;
    const now = placeOf();
    const moved = now - place;
    place = now;
    if (Math.abs(moved) >= 1) box.scrollTo({ top: box.scrollTop + moved, behavior: "instant" });
  };
  // Some browsers do the same by themselves, though not at the very top, and Safari never does.
  const before = box.style.getPropertyValue("overflow-anchor");
  box.style.setProperty("overflow-anchor", "none");
  // Both speak up before the next paint, so nobody sees the jump.
  const changes = new MutationObserver(correct);
  changes.observe(list, { childList: true, subtree: true });
  const sizes = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(correct);
  sizes?.observe(list);
  if (above) sizes?.observe(above);
  let held = true;
  return () => {
    // Called twice, it would undo what the next one has set.
    if (!held) return;
    held = false;
    changes.disconnect();
    sizes?.disconnect();
    box.style.setProperty("overflow-anchor", before);
  };
}

/** Brings the next entries of a long list, by a button or as people come near the end. */
export const LoadMore = forwardRef<HTMLElement, LoadMoreProps>(function LoadMore(
  {
    onLoadMore,
    hasMore,
    auto = false,
    ahead = 400,
    loaded,
    total,
    variant = "button",
    at = "end",
    loading = false,
    error,
    resetKey,
    href,
    list: listRef,
    target,
    labels,
    ...props
  },
  ref,
) {
  const words = { ...defaultLabels, ...labels };
  const hydrated = useHydrated();
  const { announce, region } = useAnnounce();
  const root = useRef<HTMLElement>(null);
  const merged = useMergedRefs<HTMLElement>(ref, root);

  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<{ error: unknown } | null>(null);
  const [key, setKey] = useState(resetKey);
  if (key !== resetKey) {
    setKey(resetKey);
    setPending(false);
    setFailure(null);
  }

  const busy = pending || loading;
  const failed = busy ? null : (failure ?? (error ? { error } : null));
  const state = busy ? "loading" : !hasMore ? "end" : failed ? "error" : "default";

  const run = useRef<AbortController | null>(null);
  const release = useRef<(() => void) | null>(null);
  /** How often it loaded by itself, and how many answers in a row brought nothing. */
  const counts = useRef({ auto: 0, empty: 0 });

  const findList = useCallback((): Element | null => {
    if (listRef) return listRef.current;
    const side = at === "end" ? "previousElementSibling" : "nextElementSibling";
    const beside = root.current?.[side] ?? null;
    return beside?.matches(ENTRIES) ? beside : (beside?.querySelector(ENTRIES) ?? beside);
  }, [listRef, at]);

  const findBox = useCallback(
    () => (target ? target.current : root.current && findScroller(root.current, "y")),
    [target],
  );

  /** What tells whether a request has brought anything. */
  const look = useStableCallback(() => {
    const list = findList();
    return {
      loaded,
      hasMore,
      size: list?.childElementCount ?? 0,
      first: list?.firstElementChild ?? null,
      last: list?.lastElementChild ?? null,
    };
  });
  const latest = useStableCallback(onLoadMore);
  const sayAdded = useStableCallback((added: number) => {
    if (added > 0) announce(words.added(added, loaded, total));
  });

  const load = useStableCallback(async (from: "auto" | "pointer" | "keyboard") => {
    // Not a matter of state, which a second scroll in the same moment wouldn't see yet.
    if (run.current || loading || !hasMore) return;
    const controller = new AbortController();
    const { signal } = controller;
    run.current = controller;
    if (from === "auto") counts.current.auto += 1;
    const before = look();
    setPending(true);
    setFailure(null);

    release.current?.();
    const list = at === "start" ? findList() : null;
    const letGo = list ? holdPlace(list, root.current, findBox()) : null;
    release.current = letGo;

    try {
      await latest({ signal });
    } catch (error) {
      if (signal.aborted) return;
      letGo?.();
      run.current = null;
      setPending(false);
      setFailure({ error });
      return;
    }

    // The entries are in the page once React has drawn them, which is after the promise.
    const until = performance.now() + PATIENCE;
    let now = look();
    const isNew = () =>
      now.loaded !== before.loaded ||
      now.size !== before.size ||
      now.first !== before.first ||
      now.last !== before.last;
    while (!signal.aborted && !isNew() && now.hasMore && performance.now() < until) {
      await new Promise((next) => setTimeout(next, 16));
      if (!signal.aborted) now = look();
    }
    if (signal.aborted) return;
    run.current = null;
    counts.current.empty = isNew() ? 0 : counts.current.empty + 1;
    setPending(false);
    if (letGo) setTimeout(letGo, HOLD);

    const added = (now.loaded ?? now.size) - (before.loaded ?? before.size);
    sayAdded(added);

    // Someone who has gone elsewhere in the meantime stays there. And when this was the last page the
    // button goes, and would take the focus with it.
    const element = root.current;
    const isLast = !now.hasMore;
    if (!element || (from !== "keyboard" && !isLast)) return;
    if (!element.contains((element.getRootNode() as Document | ShadowRoot).activeElement)) return;
    const entry =
      at === "start"
        ? before.first?.previousElementSibling
        : before.last
          ? before.last.nextElementSibling
          : now.first;
    // Only who goes by keyboard is taken there. For the others nothing moves.
    const options = { preventScroll: from !== "keyboard" };
    if (entry instanceof HTMLElement) focusOn(entry, options);
    else if (isLast) focusOn(element, options);
  });

  // The request belongs to one list. The next one starts from nothing.
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new key is what this is for
  useEffect(
    () => () => {
      run.current?.abort();
      run.current = null;
      release.current?.();
      release.current = null;
      counts.current = { auto: 0, empty: 0 };
      announce("");
    },
    [resetKey, announce],
  );

  const times = auto === true ? Number.POSITIVE_INFINITY : Number(auto) || 0;
  const watches = times > 0 && state === "default";

  // Which box scrolls may only show once there is enough in it, so it is asked again each time.
  const box = useRef<Element | null>(null);
  const [hasBox, setHasBox] = useState(false);
  // eslint-disable-next-line -- what it depends on is chosen on purpose
  useEffect(() => {
    if (!watches) return;
    box.current = findBox();
    setHasBox(box.current !== null);
  });
  const rootMargin = `${Math.max(0, ahead || 0)}px 0px`;
  const near = useInView(root, { rootMargin, root: hasBox ? box : undefined });

  // Each time it comes to rest it looks again, so a tall window fills up.
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new key counts from the beginning
  useEffect(() => {
    const element = root.current;
    if (!watches || !near || !element) return;
    const go = () => {
      const { auto, empty } = counts.current;
      if (auto < times && empty < EMPTY) void load("auto");
    };
    if (typeof IntersectionObserver === "undefined") {
      const timer = setTimeout(go);
      return () => clearTimeout(timer);
    }
    // `near` may still be from before the last answer, and a busy browser corrects it late. A new
    // observer is told how things are now, with the new entries in the page.
    const observer = new IntersectionObserver(
      (entries) => {
        observer.disconnect();
        if (entries[entries.length - 1]?.isIntersecting) go();
      },
      { root: box.current, rootMargin },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [watches, near, times, resetKey, load, rootMargin]);

  const Arrow = failed ? RotateCwIcon : at === "end" ? ArrowDownIcon : ArrowUpIcon;
  const buttonVariant = variant === "text" ? "link" : "outline";
  const shown = failed ? "retry" : busy ? "loading" : "load";
  const name = (
    <>
      <Arrow aria-hidden="true" data-slot="load-more-icon" />
      {/* One on top of the other, so that the button keeps its width. */}
      <span data-slot="load-more-names" className="grid min-w-0 justify-items-center wrap-anywhere">
        {(["load", "loading", "retry"] as const).map((word) => (
          <span
            key={word}
            data-slot="load-more-name"
            aria-hidden={word !== shown || undefined}
            className={cn("[grid-area:1/1]", word !== shown && "invisible")}
          >
            {words[word]}
          </span>
        ))}
      </span>
    </>
  );
  // Long names of another language wrap, and a word that is longer than the button breaks.
  const buttonClasses = "h-auto min-h-10 max-w-full whitespace-normal py-2 pointer-coarse:min-h-11";
  const counted = variant === "progress" && loaded !== undefined;
  const isEnd = state === "end";
  const isEmpty = isEnd && !counted && !words.end;

  const element = usePart(
    "div",
    "load-more",
    cn(
      // Left out where the browser looks for something to hold on to: with the button in its place, the
      // new entries would push the old ones up.
      "relative flex w-full flex-col items-center gap-3 text-sm [overflow-anchor:none]",
      !isEmpty && "py-4",
    ),
    {
      ...props,
      children: (
        <>
          {counted && (
            <div
              data-slot="load-more-progress"
              className="flex w-full max-w-56 flex-col items-center gap-2"
            >
              <bdi data-slot="load-more-count" className="text-muted-foreground tabular-nums">
                {words.count(loaded, total)}
              </bdi>
              {total !== undefined && total > 0 && (
                // The words above say it.
                <span
                  aria-hidden="true"
                  data-slot="load-more-track"
                  className="block h-1 w-full overflow-hidden rounded-full bg-muted [print-color-adjust:exact] forced-colors:border forced-colors:border-[CanvasText]"
                >
                  <span
                    data-slot="load-more-bar"
                    className="block h-full rounded-full bg-primary transition-[width] duration-300 motion-reduce:transition-none forced-colors:bg-[Highlight]"
                    style={{ width: `${Math.min(1, Math.max(0, loaded / total)) * 100}%` }}
                  />
                </span>
              )}
            </div>
          )}
          {isEnd
            ? words.end && (
                <p data-slot="load-more-end" className="text-center text-muted-foreground">
                  {words.end}
                </p>
              )
            : null}
          {!isEnd && (
            <div
              data-slot="load-more-actions"
              className="flex max-w-full flex-wrap items-center justify-center gap-x-4 gap-y-2"
            >
              {failed && (
                <p
                  role="alert"
                  data-slot="load-more-error"
                  className="min-w-0 text-center text-destructive wrap-anywhere forced-colors:font-semibold"
                >
                  {typeof words.error === "function" ? words.error(failed.error) : words.error}
                </p>
              )}
              {href !== undefined && !hydrated ? (
                <a
                  {...linkTo(href)}
                  rel={at === "end" ? "next" : "prev"}
                  data-slot="load-more-link"
                  className={cn(buttonVariants({ variant: buttonVariant }), buttonClasses)}
                >
                  {name}
                </a>
              ) : (
                <Button
                  variant={buttonVariant}
                  loading={busy}
                  className={buttonClasses}
                  onClick={(event: MouseEvent) => {
                    // A key makes a click without a pointer's count.
                    void load(event.detail === 0 ? "keyboard" : "pointer");
                  }}
                >
                  {name}
                </Button>
              )}
            </div>
          )}
          {region}
        </>
      ),
    },
    merged,
    { "data-state": state, "data-variant": variant },
  );
  // An empty list has words of its own.
  return isEnd && loaded === 0 ? null : element;
});
