"use client";

import { cn } from "cn";
import { EllipsisIcon, PencilIcon, PinIcon } from "lucide-react";
import {
  createContext,
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useIsCut } from "../../hooks/use-is-cut.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useToday } from "../../hooks/use-now.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import {
  type DateGroup,
  type GroupByDateOptions,
  groupByDate,
} from "../../lib/conversation-list-groups.js";
import type { PlainDate } from "../../lib/date-utils.js";
import { navItemClasses } from "../../lib/nav-item-classes.js";
import {
  type RunStatus,
  runStatusIconClasses,
  runStatusIcons,
  runStatusLabels,
  toRunStatus,
} from "../../lib/run-status.js";
import type { InstantLike } from "../../lib/time-zone.js";
import { LoadMore, type LoadMoreLabels, type LoadMoreOwnProps } from "./load-more.js";
import {
  Menu,
  MenuContent,
  type MenuContentProps,
  MenuItem,
  type MenuItemProps,
  type MenuProps,
  MenuTrigger,
} from "./menu.js";
import { RelativeTime } from "./relative-time.js";
import { SearchField, type SearchFieldProps } from "./search-field.js";
import { Skeleton } from "./skeleton.js";

// The sums are in a file of their own, so that a server can do them.
export { groupByDate };

type Density = "compact" | "comfortable";

/** The words that the list writes or says itself. */
export interface ConversationListLabels {
  /** For a chat without a title yet. Default `"New chat"`. */
  untitled: string;
  /** Said for the dot. Default `"Unread"`. */
  unread: string;
  /** Said for the pin. Default `"Pinned"`. */
  pinned: string;
  /** Said for the icon of a chat that works, waits or has failed. Default as in every AI piece. */
  status: { readonly [Status in RunStatus]?: string | undefined };
  /** The name of a chat's menu button. Default `"Options for Trip to Porto"`. */
  actions: (title: string) => string;
  /** The entry of the menu. Default `"Rename"`. */
  rename: string;
  /** The name of the field one renames in. Default `"New title for Trip to Porto"`. */
  renameField: (title: string) => string;
  /** Said once it has another title. Default `"Renamed to Trip to Porto"`. */
  renamed: (title: string) => string;
  /** Said when it couldn't be renamed. Default `"Trip to Porto couldn't be renamed"`. */
  renameFailed: (title: string) => string;
  /** Said when a chat is gone. Default `"Trip to Porto deleted"`. */
  deleted: (title: string) => string;
  /** What stands there without any chat. Default `"No chats yet"`. */
  empty: string;
  /** What stands there when a search finds none. Default `"No chats match “Porto”"`. */
  noResults: (query: string) => string;
  /** Said while one searches. Default `"3 chats"`. */
  results: (count: number) => string;
  /** Said for the rows that stand in while the first chats load. Default `"Loading chats"`. */
  loading: string;
  /** The words of the button at the end. */
  loadMore: Partial<LoadMoreLabels>;
}

const english: ConversationListLabels = {
  untitled: "New chat",
  unread: "Unread",
  pinned: "Pinned",
  status: runStatusLabels,
  actions: (title) => `Options for ${title}`,
  rename: "Rename",
  renameField: (title) => `New title for ${title}`,
  renamed: (title) => `Renamed to ${title}`,
  renameFailed: (title) => `${title} couldn't be renamed`,
  deleted: (title) => `${title} deleted`,
  empty: "No chats yet",
  noResults: (query) => `No chats match “${query}”`,
  results: (count) => (count === 1 ? "1 chat" : `${count} chats`),
  loading: "Loading chats",
  loadMore: {},
};

export interface ConversationListChangeDetails {
  reason: "item-press";
  /** The press it came from. */
  event: Event;
}

export interface ConversationListOwnProps {
  /** The name of the landmark. Default `"Chats"`. */
  label?: string | undefined;
  /** The id of the chat that is open, or `null` for none. */
  value?: string | null | undefined;
  /** The one that is open at first. Default `null`. */
  defaultValue?: string | null | undefined;
  /** Called when a chat is pressed, but not when that opens it in a new tab. */
  onValueChange?: ((value: string, details: ConversationListChangeDetails) => void) | undefined;
  /** `"comfortable"` has a second line, with the preview and the time. Default `"compact"`. */
  density?: Density | undefined;
  /** Whether the first chats are on their way: rows stand in for them until there are some. Default `false`. */
  loading?: boolean | undefined;
  /** Whether there are older chats that aren't here yet. Default `false`. */
  hasMore?: boolean | undefined;
  /** Fetches older chats as people come near the end, and settles once they are in your list. */
  onLoadMore?: LoadMoreOwnProps["onLoadMore"] | undefined;
  /** The words it writes itself, for another language. */
  labels?: Partial<ConversationListLabels> | undefined;
}
export type ConversationListProps = ConversationListOwnProps &
  Omit<PartProps<"nav">, keyof ConversationListOwnProps>;

/** The row that has the focus, or whose menu or dialog has it. */
interface Focused {
  row: HTMLElement;
  /** Whether it is on the chat itself or the field for its title, and not on its menu. */
  onLink: boolean;
}

interface ListState {
  value: string | null;
  density: Density;
  words: ConversationListLabels;
  open: (value: string, details: ConversationListChangeDetails) => void;
  announce: (message: string) => void;
  /** The focus came to a row. */
  enter: (focused: Focused) => void;
  /** A row goes away. */
  leave: (row: HTMLElement, title: string) => void;
}
const ListContext = createContext<ListState | null>(null);

function useList(part: string): ListState {
  const list = useContext(ListContext);
  if (!list) throw new Error(`Glowyx UI: ${part} must be used inside a ConversationList.`);
  return list;
}

/** What the search field and the list tell each other. Apart, so that typing doesn't draw every row again. */
interface SearchState {
  count: number;
  words: ConversationListLabels;
  setQuery: (query: string) => void;
}
const SearchContext = createContext<SearchState | null>(null);

const ITEM = "[data-slot=conversation-list-item]";
const LINK = "[data-slot=conversation-list-link]";
const ACTIONS = "[data-slot=conversation-list-actions]";
/** How many frames a dialog that asked "Delete?" may take to close. */
const PATIENCE = 60;

/** Only while there is no row. In CSS, so that a server's page has it right too. */
const whenEmpty =
  "[[data-slot=conversation-list]:has([data-slot=conversation-list-item])>&]:hidden";

/** The list of past chats: a landmark with a ConversationListGroup for each stretch of time. */
export const ConversationList = forwardRef<HTMLElement, ConversationListProps>(
  function ConversationList(
    {
      label = "Chats",
      value: valueProp,
      defaultValue = null,
      onValueChange,
      density = "compact",
      loading = false,
      hasMore = false,
      onLoadMore,
      labels,
      children,
      ...props
    },
    forwardedRef,
  ) {
    const [value, open] = useControllableState<string | null, [ConversationListChangeDetails]>({
      value: valueProp,
      defaultValue,
      onValueChange: (next, details) => next !== null && onValueChange?.(next, details),
    });
    const words = { ...english, ...labels };
    const latest = useRef(words);
    useIsomorphicLayoutEffect(() => {
      latest.current = words;
    });
    const { announce, region } = useAnnounce();

    const root = useRef<HTMLElement | null>(null);
    const ref = useMergedRefs<HTMLElement>(root, forwardedRef);
    const focused = useRef<Focused | null>(null);
    const enter = useCallback((next: Focused) => {
      focused.current = next;
    }, []);
    const leave = useCallback(
      (row: HTMLElement, title: string) => {
        const list = root.current;
        const last = focused.current;
        if (!list || last?.row !== row) return;
        const rows = [...list.querySelectorAll<HTMLElement>(ITEM)];
        const at = rows.indexOf(row);
        const near = [...rows.slice(at + 1), ...rows.slice(0, at).reverse()];
        // Once React has finished: the same chat may stand in another group by then.
        queueMicrotask(() => {
          if (row.isConnected || !list.isConnected || focused.current !== last) return;
          focused.current = null;
          const moved = [...list.querySelectorAll<HTMLElement>(ITEM)].find(
            (each) => each.dataset.value === row.dataset.value,
          );
          const next = moved ?? near.find((each) => each.isConnected);
          const target =
            next?.querySelector<HTMLElement>(moved && !last.onLink ? ACTIONS : LINK) ??
            list.querySelector<HTMLElement>("input,button");
          takeFocus(list, target, () => {
            if (!moved) announce(latest.current.deleted(title));
          });
        });
      },
      [announce],
    );

    const state = useMemo<ListState>(
      () => ({
        value,
        density,
        // A record that is written in the render is another one each time, and changes nothing here.
        words: { ...english, ...labels },
        open,
        announce,
        enter,
        leave,
      }),
      [value, density, labels, open, announce, enter, leave],
    );

    const [query, setQuery] = useState("");
    const [count, setCount] = useState(0);
    // eslint-disable-next-line -- any render can bring other rows, and the same number changes nothing
    useEffect(() => {
      setCount(root.current?.querySelectorAll(ITEM).length ?? 0);
    });
    const search = useMemo<SearchState>(
      () => ({ count, words: state.words, setQuery }),
      [count, state.words],
    );

    const typed = query.trim();
    return usePart(
      "nav",
      "conversation-list",
      "relative flex w-full min-w-0 flex-col gap-4 text-sm",
      {
        ...props,
        children: (
          <ListContext.Provider value={state}>
            <SearchContext.Provider value={search}>
              {children}
              {onLoadMore && (
                <LoadMore
                  onLoadMore={onLoadMore}
                  hasMore={hasMore && !loading}
                  auto
                  loaded={count}
                  variant="text"
                  labels={{ end: null, ...words.loadMore }}
                  className="py-0"
                />
              )}
              {loading && (
                <div
                  data-slot="conversation-list-loading"
                  className={cn("flex flex-col", whenEmpty)}
                >
                  <span data-slot="conversation-list-loading-label" className="sr-only">
                    {words.loading}
                  </span>
                  {["w-3/4", "w-1/2", "w-5/6", "w-2/3", "w-3/5"].map((width) => (
                    <div
                      key={width}
                      data-slot="conversation-list-placeholder"
                      className={cn(
                        "flex flex-col justify-center gap-2 px-3",
                        density === "compact" ? "h-9" : "h-15",
                      )}
                    >
                      <Skeleton className={cn("h-3.5", width)} />
                      {density === "comfortable" && <Skeleton className="h-2.5 w-full" />}
                    </div>
                  ))}
                </div>
              )}
              {!loading && !hasMore && (
                <p
                  data-slot="conversation-list-empty"
                  className={cn(
                    "px-3 py-6 text-center text-muted-foreground wrap-anywhere",
                    whenEmpty,
                  )}
                >
                  {typed ? words.noResults(typed) : words.empty}
                </p>
              )}
              {region}
            </SearchContext.Provider>
          </ListContext.Provider>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
      {
        "aria-label": label,
        "aria-busy": loading || undefined,
        "data-density": density,
        // Before the row says that it is there: what is no row, such as the search, has none.
        onFocusCapture: () => {
          focused.current = null;
        },
      },
    );
  },
);

/**
 * Gives the focus to `target` if it was lost with the row. A menu or a dialog that asked first may
 * still be closing. Whoever has gone elsewhere in the meantime stays there.
 */
function takeFocus(list: HTMLElement, target: HTMLElement | null, then: () => void) {
  const attempt = (left: number, waited: boolean) => {
    const { activeElement } = list.getRootNode() as Document | ShadowRoot;
    // The page itself, or a dialog that the whole list stands in.
    const lost = !activeElement || activeElement.contains(list);
    // A dialog that can't give the focus back to the row gives it to what had it before.
    if (lost || (waited && list.contains(activeElement))) {
      target?.focus();
      then();
    } else if (left > 0 && activeElement.closest("[role=menu],[role=dialog],[role=alertdialog]")) {
      requestAnimationFrame(() => attempt(left - 1, true));
    }
  };
  attempt(PATIENCE, false);
}

export interface ConversationListSearchOwnProps {
  /** Its name, and its placeholder unless you give another. Default `"Search chats"`. */
  label?: string | undefined;
}
export type ConversationListSearchProps = ConversationListSearchOwnProps & SearchFieldProps;

/**
 * A field for the text to look for. Finding the chats is yours: take the text from `onValueChange` and
 * draw those that fit. How many there are is read out.
 */
export const ConversationListSearch = forwardRef<HTMLInputElement, ConversationListSearchProps>(
  function ConversationListSearch(
    { label = "Search chats", value, defaultValue = "", onValueChange, ...props },
    ref,
  ) {
    const search = useContext(SearchContext);
    if (!search) {
      throw new Error("Glowyx UI: ConversationListSearch must be used inside a ConversationList.");
    }
    const { count, words, setQuery } = search;
    const [own, setOwn] = useState(defaultValue);
    const text = value ?? own;
    useEffect(() => {
      setQuery(text);
      return () => setQuery("");
    }, [text, setQuery]);
    const typed = text.trim();
    return (
      <SearchField
        ref={ref}
        aria-label={props["aria-labelledby"] ? undefined : label}
        placeholder={label}
        size="sm"
        resultText={typed && (count === 0 ? words.noResults(typed) : words.results(count))}
        {...props}
        value={text}
        onValueChange={(next, details) => {
          setOwn(next);
          onValueChange?.(next, details);
        }}
      />
    );
  },
);

export interface ConversationListGroupOwnProps {
  /** Its heading, such as "Today". */
  label: ReactNode;
  /** The level of the heading, for the outline of your page. Default `3`. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
}
export type ConversationListGroupProps = ConversationListGroupOwnProps &
  Omit<PartProps<"div">, keyof ConversationListGroupOwnProps>;

/** Chats under a heading. Without any in it, it isn't shown. */
export const ConversationListGroup = forwardRef<HTMLElement, ConversationListGroupProps>(
  function ConversationListGroup({ label, headingLevel = 3, children, ...props }, ref) {
    const id = useId();
    const Heading = `h${headingLevel}` as "h3";
    return usePart(
      "div",
      "conversation-list-group",
      "min-w-0 not-has-[li]:hidden",
      {
        ...props,
        children: (
          <>
            <Heading
              id={id}
              data-slot="conversation-list-group-label"
              className="m-0 px-3 pb-1.5 font-medium text-muted-foreground text-xs wrap-anywhere"
              suppressHydrationWarning
            >
              {label}
            </Heading>
            <ul
              aria-labelledby={id}
              data-slot="conversation-list-group-items"
              className="m-0 flex list-none flex-col gap-0.5 p-0"
            >
              {children}
            </ul>
          </>
        ),
      },
      ref,
    );
  },
);

export interface ConversationListRenamingDetails {
  /** `rename-press`: somebody chose Rename. The others end it, and Escape alone doesn't save. */
  reason: "rename-press" | "enter-key" | "escape-key" | "focus-out";
  event: Event;
}

interface RowState {
  title: string;
  renaming: boolean;
  setRenaming: (renaming: boolean, details: ConversationListRenamingDetails) => void;
}
const RowContext = createContext<RowState | null>(null);

export interface ConversationListItemOwnProps {
  /** Its id in your data. */
  value: string;
  /** What the chat is called. One that comes later fades in. Without it the row says "New chat". */
  title?: string | null | undefined;
  /**
   * Its address. For your router's link pass `render={<Link to="…" />}`. With neither, the row is a button.
   */
  href?: string | undefined;
  /** The beginning of the last message. Only `density="comfortable"` shows it. */
  preview?: string | null | undefined;
  /** When something last happened in it: a moment, or a day such as "2026-12-24". Shown as `preview` is. */
  date?: InstantLike | PlainDate | null | undefined;
  /** Whether there is an answer that nobody has read. Default `false`. */
  unread?: boolean | undefined;
  /** Shows a pin, for a list that has no group for them. Default `false`. */
  pinned?: boolean | undefined;
  /** What it is doing. While it works, waits for somebody or has failed there is an icon. Default `"done"`. */
  status?: RunStatus | undefined;
  /** Whether its title is a field now. */
  renaming?: boolean | undefined;
  /** Called when renaming starts and ends. */
  onRenamingChange?:
    | ((renaming: boolean, details: ConversationListRenamingDetails) => void)
    | undefined;
  /**
   * Called with a new title, never with an empty one or the one it has. Return a promise, and the row
   * shows the new title at once and goes back to the old one when it rejects.
   */
  onRename?: ((title: string) => unknown) | undefined;
  /** A `ConversationListActions`. */
  children?: ReactNode | undefined;
}
export type ConversationListItemProps = ConversationListItemOwnProps &
  Omit<PartProps<"a">, keyof ConversationListItemOwnProps>;

const rowClasses = cn(
  navItemClasses({ variant: "plain" }),
  "cursor-(--glowyx-cursor-action,pointer) border-0 bg-transparent text-foreground",
  // On the whole row, so that it stays while the pointer is on the menu's button, and while that is open.
  "group-hover/conversation:bg-muted group-has-data-popup-open/conversation:bg-muted",
  "[&[aria-current]:not([aria-current=false])]:bg-secondary [&[aria-current]:not([aria-current=false])]:font-medium",
  // The button's room, whether it shows or not: the title stays where it is.
  "group-has-[[data-slot=conversation-list-actions]]/conversation:pe-10 pointer-coarse:group-has-[[data-slot=conversation-list-actions]]/conversation:pe-12",
);

/** One chat. `ref`, `className` and every other prop go to its link. */
export const ConversationListItem = forwardRef<HTMLElement, ConversationListItemProps>(
  function ConversationListItem(
    {
      value,
      title: givenTitle,
      href,
      preview,
      date,
      unread = false,
      pinned = false,
      status = "done",
      renaming: renamingProp,
      onRenamingChange,
      onRename,
      children,
      ...props
    },
    forwardedRef,
  ) {
    const list = useList("ConversationListItem");
    const { words, density } = list;
    const [renaming, setRenaming] = useControllableState<
      boolean,
      [ConversationListRenamingDetails]
    >({
      value: renamingProp,
      defaultValue: false,
      onValueChange: onRenamingChange,
      name: "renaming",
    });

    /** What it was called here last, and whether that is still being saved. */
    const [renamed, setRenamed] = useState<{ title: string; saving: boolean } | null>(null);
    const known = (renamed?.saving ? renamed.title : givenTitle)?.trim();
    const title = known || words.untitled;
    const [shown, setShown] = useState({ title, fades: false });
    // A title that somebody has just typed is no news.
    if (shown.title !== title) setShown({ title, fades: title !== renamed?.title });
    const { ref: cutRef, cut } = useIsCut({ axis: "inline" });

    const row = useRef<HTMLLIElement>(null);
    const link = useRef<HTMLElement | null>(null);
    const ref = useMergedRefs<HTMLElement>(link, forwardedRef);

    const name = useRef(title);
    useIsomorphicLayoutEffect(() => {
      name.current = title;
    });
    const { leave } = list;
    useIsomorphicLayoutEffect(() => {
      const element = row.current;
      return () => {
        if (element) leave(element, name.current);
      };
    }, [leave]);

    // A field that is there from the start leaves the focus where it is.
    const mounted = useRef(false);
    useEffect(() => {
      mounted.current = true;
      return () => {
        mounted.current = false;
      };
    }, []);
    /** Set when a key ended the renaming: the field that had the focus is gone. */
    const returns = useRef(false);
    useIsomorphicLayoutEffect(() => {
      if (renaming || !returns.current) return;
      returns.current = false;
      link.current?.focus();
    }, [renaming]);

    const save = (next: string) => {
      if (!onRename) return;
      const result = onRename(next);
      const waits = typeof (result as PromiseLike<unknown> | undefined)?.then === "function";
      setRenamed({ title: next, saving: waits });
      if (!waits) {
        list.announce(words.renamed(next));
        return;
      }
      const settle = (message: string) => {
        setRenamed((last) => (last?.title === next ? { title: next, saving: false } : last));
        list.announce(message);
      };
      Promise.resolve(result).then(
        () => settle(words.renamed(next)),
        (error: unknown) => {
          settle(words.renameFailed(title));
          // As without us: whoever watches for errors that nobody caught hears of it.
          throw error;
        },
      );
    };

    const isLink = href !== undefined || props.render !== undefined;
    const current = list.value === value;
    const run = toRunStatus(status);
    const Icon = run === "done" || run === "stopped" ? null : runStatusIcons[run];
    const hidden = (text: string | undefined) => (
      // The comma keeps it apart from the title when a screen reader says both.
      <span data-slot="conversation-list-word" className="sr-only">
        , {text}
      </span>
    );

    const part = usePart(
      (isLink ? "a" : "button") as "a",
      "conversation-list-link",
      cn(rowClasses, density === "comfortable" && "min-h-15", unread && "font-medium"),
      {
        ...props,
        children: (
          <span data-slot="conversation-list-text" className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span data-slot="conversation-list-line" className="flex min-w-0 items-center gap-2">
              {/* It lines up with the page, whichever way the title itself runs. */}
              <span data-slot="conversation-list-title-room" className="flex min-w-0 flex-1">
                <span
                  // Another element for a title that comes later, so that it begins unseen.
                  key={shown.fades ? shown.title : ""}
                  ref={cutRef}
                  dir="auto"
                  data-slot="conversation-list-title"
                  title={cut ? title : undefined}
                  className={cn(
                    "min-w-0 truncate",
                    !known && "text-muted-foreground",
                    // Over the dots, which would be the only hard edge in the list.
                    cut &&
                      "[mask-image:linear-gradient(to_right,#000_calc(100%-2rem),transparent)] [&:dir(rtl)]:[mask-image:linear-gradient(to_left,#000_calc(100%-2rem),transparent)]",
                    shown.fades &&
                      "transition-opacity duration-500 motion-reduce:transition-none starting:opacity-0",
                  )}
                >
                  {title}
                </span>
              </span>
              {pinned && (
                <>
                  <PinIcon
                    aria-hidden="true"
                    data-slot="conversation-list-pin"
                    className="size-3.5 text-muted-foreground"
                  />
                  {hidden(words.pinned)}
                </>
              )}
              {Icon && (
                <>
                  <Icon
                    aria-hidden="true"
                    data-slot="conversation-list-status"
                    className={cn("size-4", runStatusIconClasses[run])}
                  />
                  {hidden(words.status[run] ?? runStatusLabels[run])}
                </>
              )}
              {unread && (
                <>
                  <span
                    aria-hidden="true"
                    data-slot="conversation-list-unread"
                    className="size-2 shrink-0 rounded-full bg-primary shadow-[0_0_8px_color-mix(in_oklab,var(--glow-1,transparent)_calc(var(--glow-dark,0)*80%),transparent)] [print-color-adjust:exact] forced-colors:border-4"
                  />
                  {hidden(words.unread)}
                </>
              )}
            </span>
            {density === "comfortable" && (preview || date != null) && (
              <span
                data-slot="conversation-list-details"
                className="flex min-w-0 items-baseline gap-2 font-normal text-muted-foreground text-xs"
              >
                <span data-slot="conversation-list-preview-room" className="flex min-w-0 flex-1">
                  <span
                    dir="auto"
                    data-slot="conversation-list-preview"
                    className="min-w-0 truncate"
                  >
                    {preview}
                  </span>
                </span>
                <RelativeTime value={date} unitStyle="narrow" className="shrink-0" />
              </span>
            )}
          </span>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
      {
        // An `href` that is undefined would take away the one a router's link makes itself.
        ...(href !== undefined && { href }),
        ...(!isLink && { type: "button" }),
        "aria-current": current ? (isLink ? "page" : "true") : undefined,
        onClick: (event: MouseEvent) => {
          const elsewhere = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
          if (event.defaultPrevented || (isLink && elsewhere)) return;
          list.open(value, { reason: "item-press", event: event.nativeEvent });
        },
      },
    );

    const state = useMemo<RowState>(
      () => ({ title, renaming, setRenaming }),
      [title, renaming, setRenaming],
    );
    return (
      <li
        ref={row}
        data-slot="conversation-list-item"
        data-value={value}
        data-renaming={renaming ? "" : undefined}
        // Also from the row's menu and from a dialog in it, which React counts as inside.
        onFocus={(event) => {
          if (row.current) {
            list.enter({
              row: row.current,
              // The field stands in the link's place, and the focus goes back to that.
              onLink: renaming || event.target === link.current,
            });
          }
        }}
        className="group/conversation relative min-w-0"
      >
        <RowContext.Provider value={state}>
          {renaming ? (
            <RenameField
              label={words.renameField(title)}
              title={known ?? ""}
              mounted={mounted}
              className={density === "comfortable" ? "h-15" : "h-9"}
              onEnd={(next, details) => {
                returns.current = details.reason !== "focus-out";
                setRenaming(false, details);
                if (details.reason !== "escape-key" && next && next !== known) save(next);
              }}
            />
          ) : (
            part
          )}
          {children}
        </RowContext.Provider>
      </li>
    );
  },
);

interface RenameFieldProps {
  label: string;
  title: string;
  /** Whether the row was there before the field. */
  mounted: { readonly current: boolean };
  className: string;
  onEnd: (title: string, details: ConversationListRenamingDetails) => void;
}

/** In the row's place, with the letters where they were. */
function RenameField({ label, title, mounted, className, onEnd }: RenameFieldProps) {
  const input = useRef<HTMLInputElement>(null);
  /** The browser takes the focus off a field that goes away, which isn't leaving it. */
  const ended = useRef(false);
  const begin = useStableCallback(() => {
    if (!mounted.current) return;
    input.current?.focus();
    input.current?.select();
  });
  useIsomorphicLayoutEffect(begin, [begin]);

  const end = (reason: ConversationListRenamingDetails["reason"], event: Event) => {
    if (ended.current) return;
    ended.current = true;
    onEnd(input.current?.value.trim().replace(/\s+/g, " ") ?? "", { reason, event });
  };
  return (
    <input
      ref={input}
      type="text"
      data-slot="conversation-list-rename-field"
      aria-label={label}
      defaultValue={title}
      autoComplete="off"
      enterKeyHint="done"
      // An owner who keeps it open lets people go on.
      onInput={() => {
        ended.current = false;
      }}
      onKeyDown={(event: KeyboardEvent) => {
        // Safari ends a composed word before it sends the key that ended it, which only 229 tells.
        if (event.nativeEvent.isComposing || event.keyCode === 229) return;
        if (event.key !== "Enter" && event.key !== "Escape") return;
        event.preventDefault();
        // Not for a dialog or a drawer around the list, nor for a form.
        event.stopPropagation();
        end(event.key === "Enter" ? "enter-key" : "escape-key", event.nativeEvent);
      }}
      onBlur={(event) => {
        // The window lost the focus, and the field still has it when that comes back.
        const { activeElement } = event.currentTarget.getRootNode() as Document | ShadowRoot;
        if (activeElement !== event.currentTarget) end("focus-out", event.nativeEvent);
      }}
      className={cn(
        "box-border block w-full min-w-0 rounded-sm border-0 bg-background px-3 text-foreground text-sm inset-ring inset-ring-input",
        "selection:bg-primary selection:text-primary-foreground",
        "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-inset focus-visible:ring-ring",
        // iOS zooms into a field whose text is under 16px.
        "pointer-coarse:min-h-11 pointer-coarse:text-base forced-colors:border",
        className,
      )}
    />
  );
}

export interface ConversationListActionsOwnProps
  extends Pick<MenuProps, "open" | "defaultOpen" | "onOpenChange"> {
  /** The name of the button. Default `"Options for Trip to Porto"`, with the chat's title. */
  label?: string | undefined;
}
export type ConversationListActionsProps = ConversationListActionsOwnProps & MenuContentProps;

/**
 * The menu at the end of a row, and the button that opens it. Put `MenuItem`s in it, and
 * `ConversationListRename`. Every other prop goes to the menu, as on MenuContent.
 */
export const ConversationListActions = forwardRef<HTMLDivElement, ConversationListActionsProps>(
  function ConversationListActions(
    { label, open, defaultOpen, onOpenChange, align = "end", ...props },
    ref,
  ) {
    const { words } = useList("ConversationListActions");
    const row = useContext(RowContext);
    if (!row) {
      throw new Error("Glowyx UI: ConversationListActions goes inside a ConversationListItem.");
    }
    return (
      <Menu open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
        <MenuTrigger
          data-slot="conversation-list-actions"
          aria-label={label ?? words.actions(row.title)}
          className={cn(
            "absolute end-1 top-1/2 flex size-7 -translate-y-1/2 cursor-(--glowyx-cursor-action,pointer) items-center justify-center rounded-sm border-0 bg-transparent p-0 text-muted-foreground [&>svg]:size-4",
            "hover:bg-foreground/10 hover:text-foreground data-popup-open:bg-foreground/10 data-popup-open:text-foreground",
            "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-inset focus-visible:ring-ring",
            // Unseen it can still be reached with Tab, and then it shows.
            "opacity-0 transition-opacity duration-150 motion-reduce:transition-none focus-visible:opacity-100 data-popup-open:opacity-100 group-hover/conversation:opacity-100 group-has-focus-visible/conversation:opacity-100",
            "pointer-coarse:size-10 pointer-coarse:opacity-100",
            // The field has the whole row.
            row.renaming && "invisible",
          )}
        >
          <EllipsisIcon aria-hidden="true" />
        </MenuTrigger>
        <MenuContent
          ref={ref}
          align={align}
          // The field has the focus by then.
          finalFocus={row.renaming ? false : undefined}
          {...props}
        />
      </Menu>
    );
  },
);

export type ConversationListRenameProps = MenuItemProps;

/** The entry that turns the title into a field. The new title goes to the row's `onRename`. */
export const ConversationListRename = forwardRef<HTMLDivElement, ConversationListRenameProps>(
  function ConversationListRename({ onClick, children, ...props }, ref) {
    const { words } = useList("ConversationListRename");
    const row = useContext(RowContext);
    return (
      <MenuItem
        ref={ref}
        {...props}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) {
            row?.setRenaming(true, { reason: "rename-press", event: event.nativeEvent });
          }
        }}
      >
        {children ?? (
          <>
            <PencilIcon aria-hidden="true" />
            {words.rename}
          </>
        )}
      </MenuItem>
    );
  },
);

export type UseConversationGroupsOptions<Item> = Omit<GroupByDateOptions<Item>, "now"> & {
  /** The time on the server, for its HTML and until the page is hydrated. Without it that has only months. */
  now?: InstantLike | undefined;
};

/**
 * `groupByDate` with a clock: the groups move at the reader's midnight, in the reader's zone and
 * language, or in those of a DateSettingsProvider.
 */
export function useConversationGroups<Item>(
  items: readonly Item[],
  { now, locale, timeZone, ...options }: UseConversationGroupsOptions<Item>,
): DateGroup<Item>[] {
  const settings = useDateSettings({ locale, timeZone, now });
  // Both know the zone from the same render on, so that no day is counted in another one's.
  const today = useToday({ timeZone: settings.timeZone, now: settings.now });
  return groupByDate(items, {
    ...options,
    locale: settings.locale,
    timeZone: settings.timeZone,
    now: today,
  });
}
