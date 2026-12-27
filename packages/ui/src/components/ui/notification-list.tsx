"use client";

import { cn } from "cn";
import { ArchiveIcon, ArrowUpIcon, EllipsisIcon, MailIcon, MailOpenIcon } from "lucide-react";
import {
  Children,
  type FocusEvent,
  forwardRef,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type RefObject,
  useId,
  useRef,
  useState,
} from "react";
import { createPartContext } from "../../hooks/part-context.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useEnterExit } from "../../hooks/use-enter-exit.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { AvatarGroupContext, defaultMoreLabel } from "../../lib/avatar-group-layout.js";
import { formatDate } from "../../lib/date-format.js";
import { isPlainDate } from "../../lib/date-utils.js";
import { safeUrl } from "../../lib/safe-url.js";
import { toWallTime } from "../../lib/time-zone.js";
import { type Tone, toneChip } from "../../lib/tone-styles.js";
import { AvatarMark } from "./avatar-extras.js";
import { Button } from "./button.js";
import { IconTile } from "./icon-tile.js";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "./menu.js";
import { RelativeTime, type RelativeTimeProps } from "./relative-time.js";
import { Skeleton } from "./skeleton.js";

type Density = "comfortable" | "compact";
type RenderLink = (link: { href: string }) => ReactElement;

/** The words that the list writes itself. */
export interface NotificationListLabels {
  /** Read before the sentence of one that nobody has opened. Default `"Unread"`. */
  unread: string;
  /** Names the button of a row's menu, before the sentence. Default `"More about"`. */
  more: string;
  /** In that menu. Default `"Mark as read"`. */
  markRead: string;
  /** In that menu. Default `"Mark as unread"`. */
  markUnread: string;
  /** In that menu. Default `"Archive"`. */
  archive: string;
  /** The button for those that aren't in the list yet. Default `"Show 3 new"`. */
  showNew: (count: number) => string;
  /** While the first ones are on their way. Default `"Loading"`. */
  loading: string;
  /** In a list without a row. Default `"Nothing new"`. */
  empty: string;
}

const english: NotificationListLabels = {
  unread: "Unread",
  more: "More about",
  markRead: "Mark as read",
  markUnread: "Mark as unread",
  archive: "Archive",
  showNew: (count) => `Show ${count} new`,
  loading: "Loading",
  empty: "Nothing new",
};

const isThere = (node: ReactNode) => node != null && typeof node !== "boolean" && node !== "";

const ITEM = "[data-slot=notification-item]";
const LINK = "[data-slot=notification-link]";

/** What the list settles for its rows. It stays the same while the rows change. */
interface List {
  density: Density;
  renderLink: RenderLink | undefined;
  /** The focus has come into a row, or into something of that row's which stands elsewhere, as its menu does. */
  enter: (row: HTMLElement | null, target: Element) => void;
  leave: (target: Element) => void;
  /** The row has gone. If it had the focus, that goes to `next`. */
  gone: (row: HTMLElement) => void;
  /** What takes the focus after this row: the next one, or the one before the last. */
  next: (row: HTMLElement | null) => HTMLElement | undefined;
}

// Compared by what is in it: a row in a `memo` of the caller's isn't drawn again for a new count.
const [ListProvider, useList] = createPartContext<List>("NotificationList");
type Words = Omit<NotificationListLabels, "showNew">;
const [WordsProvider, useWords] = createPartContext<Words>("NotificationList");

/** What takes the focus in a row. One without a link and a button takes it itself. */
const targetIn = (row: HTMLElement) =>
  row.querySelector<HTMLElement>(LINK) ??
  row.querySelector<HTMLElement>("a[href],button:not(:disabled)") ??
  row;

/** Also on what a Tab doesn't stop at. */
function focusOn(element: HTMLElement | null | undefined): void {
  if (!element) return;
  if (element.tabIndex < 0) {
    element.tabIndex = -1;
    element.addEventListener("blur", () => element.removeAttribute("tabindex"), { once: true });
  }
  element.focus();
}

/** Keeps the focus in the list when the row that has it goes, whoever took that away. */
function useRowFocus(root: RefObject<HTMLElement | null>) {
  const held = useRef<{ row: HTMLElement; target: Element; rows: HTMLElement[] } | null>(null);
  const rowsNow = () => [...(root.current?.querySelectorAll<HTMLElement>(ITEM) ?? [])];

  const nextOf = (row: HTMLElement, rows: HTMLElement[]) => {
    const at = rows.indexOf(row);
    const found = [...rows.slice(at + 1), ...rows.slice(0, at).reverse()].find(
      (each) => each.isConnected && !each.inert,
    );
    return found && targetIn(found);
  };

  const enter = useStableCallback((row: HTMLElement | null, target: Element) => {
    if (row) held.current = { row, target, rows: rowsNow() };
  });
  const leave = useStableCallback((target: Element) => {
    // Later: a browser also sends this for an element that is just being taken away.
    queueMicrotask(() => {
      const { activeElement } = target.getRootNode() as Document | ShadowRoot;
      if (held.current?.target !== target || !target.isConnected) return;
      if (activeElement !== target) held.current = null;
    });
  });
  const gone = useStableCallback((row: HTMLElement) => {
    if (held.current?.row !== row) return;
    // React takes it out of the page after this.
    queueMicrotask(() => {
      const list = root.current;
      if (row.isConnected || !list?.isConnected || held.current?.row !== row) return;
      const { rows } = held.current;
      held.current = null;
      const { activeElement, body } = list.ownerDocument;
      if (activeElement && activeElement !== body) return;
      focusOn(
        nextOf(row, rows) ??
          list.querySelector<HTMLElement>("[data-slot=notification-list-empty]") ??
          list,
      );
    });
  });
  const next = useStableCallback((row: HTMLElement | null) =>
    row ? nextOf(row, rowsNow()) : undefined,
  );
  return { enter, leave, gone, next };
}

export interface NotificationListOwnProps {
  /** What the list is, for screen readers. Default `"Notifications"`. */
  label?: string | undefined;
  /** `compact` has smaller pictures and one line for each. Default `"comfortable"`. */
  density?: Density | undefined;
  /**
   * How many have come that aren't in the list yet. A button at the top offers them, so that nothing moves
   * while somebody reads. Default `0`: no button.
   */
  newCount?: number | undefined;
  /** Called when that button is pressed. Put them into the list, and set `newCount` to 0. */
  onShowNew?: (() => void) | undefined;
  /** The first ones are on their way: a list without a row shows grey ones. Default `false`. */
  loading?: boolean | undefined;
  /** What a list without a row shows, such as an `EmptyState`. Default `labels.empty`. */
  empty?: ReactNode | undefined;
  /** Draws the links with your router's own: `({ href }) => <Link href={href} />`. */
  renderLink?: RenderLink | undefined;
  /** The words it writes itself, for another language. */
  labels?: Partial<NotificationListLabels> | undefined;
  /** `NotificationItem`s, or `NotificationGroup`s with them. */
  children?: ReactNode | undefined;
}

export type NotificationListProps = NotificationListOwnProps &
  Omit<PartProps<"div">, keyof NotificationListOwnProps>;

const listClasses = "m-0 flex min-w-0 list-none flex-col p-0";
/** What the edges leave to the words in a narrow list. */
const sides = "px-3 @sm/notifications:px-4";
const rowPadding: Record<Density, string> = {
  comfortable: cn(sides, "py-3"),
  compact: cn(sides, "py-2"),
};

/** Rows of what happened: who, what and when, and what to do about it. */
export const NotificationList = forwardRef<HTMLElement, NotificationListProps>(
  function NotificationList(
    {
      label = "Notifications",
      density = "comfortable",
      newCount = 0,
      onShowNew,
      loading = false,
      empty,
      renderLink,
      labels,
      children,
      ...props
    },
    forwardedRef,
  ) {
    const root = useRef<HTMLElement>(null);
    const ref = useMergedRefs<HTMLElement>(forwardedRef, root);
    const focus = useRowFocus(root);
    const { showNew, ...words } = { ...english, ...labels };

    // The button goes once they are in the list, and what had the focus with it.
    const isAsked = useRef(false);
    useIsomorphicLayoutEffect(() => {
      if (newCount > 0 || !isAsked.current) return;
      isAsked.current = false;
      // They may have taken a while, and somebody has gone on to another place.
      const { activeElement, body } = root.current?.ownerDocument ?? {};
      if (activeElement && activeElement !== body) return;
      const first = root.current?.querySelector<HTMLElement>(ITEM);
      if (first) focusOn(targetIn(first));
    }, [newCount]);

    const isEmpty = Children.toArray(children).length === 0;
    // Groups may be there without a row in them. Only the page knows, so CSS decides.
    const instead =
      !isEmpty &&
      "hidden [[data-slot=notification-list]:not(:has([data-slot=notification-item]))>&]:block";
    return usePart(
      "div",
      "notification-list",
      "@container/notifications relative w-full min-w-0 text-foreground text-sm/5 outline-none [contain-intrinsic-inline-size:min(20rem,75vw)]",
      {
        ...props,
        children: (
          <ListProvider value={{ density, renderLink, ...focus }}>
            <WordsProvider value={words}>
              {newCount > 0 && (
                // Without a height of its own: nothing below it moves.
                <div
                  data-slot="notification-list-new"
                  className="pointer-events-none sticky top-[calc(var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))+0.5rem)] z-10 flex h-0 justify-center overflow-visible [overflow-anchor:none] print:hidden"
                >
                  <Button
                    size="sm"
                    data-slot="notification-list-show-new"
                    className="pointer-events-auto rounded-full shadow-lg transition-[opacity,background-color] duration-200 motion-reduce:transition-none starting:opacity-0"
                    onClick={() => {
                      isAsked.current = true;
                      onShowNew?.();
                    }}
                  >
                    <ArrowUpIcon aria-hidden="true" />
                    {showNew(newCount)}
                  </Button>
                </div>
              )}
              {!isEmpty && (
                <ul
                  // biome-ignore lint/a11y/noRedundantRoles: Safari takes the role from a list without bullets
                  role="list"
                  aria-label={label}
                  data-slot="notification-list-rows"
                  className={listClasses}
                >
                  {children}
                </ul>
              )}
              {loading ? (
                <div data-slot="notification-list-waiting" className={cn(instead)}>
                  <span data-slot="notification-list-loading" className="sr-only">
                    {words.loading}
                  </span>
                  {[0, 1, 2, 3].map((one) => (
                    <div
                      key={one}
                      data-slot="notification-list-skeleton"
                      className={cn(
                        "flex items-center gap-3 border-border not-last:border-b",
                        rowPadding[density],
                      )}
                    >
                      <Skeleton
                        className={cn(
                          "shrink-0 rounded-full",
                          density === "compact" ? "size-6" : "size-10",
                        )}
                      />
                      <div
                        data-slot="notification-list-skeleton-lines"
                        className="flex min-w-0 flex-1 flex-col gap-2"
                      >
                        <Skeleton className="h-3.5 w-4/5" />
                        {density === "comfortable" && <Skeleton className="h-3 w-1/4" />}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div
                  data-slot="notification-list-empty"
                  className={cn(
                    "outline-none",
                    empty === undefined && "px-4 py-10 text-center text-muted-foreground",
                    instead,
                  )}
                >
                  {empty === undefined ? words.empty : empty}
                </div>
              )}
            </WordsProvider>
          </ListProvider>
        ),
      },
      ref,
      { "data-density": density },
    );
  },
);

export interface NotificationGroupOwnProps {
  /** What its rows have in common, such as `"Today"`. */
  heading: ReactNode;
  /** The level of the heading. Default `3`. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
}

export type NotificationGroupProps = NotificationGroupOwnProps & PartProps<"li">;

/** `NotificationItem`s under a heading. Without a row in it, it isn't shown. */
export const NotificationGroup = forwardRef<HTMLElement, NotificationGroupProps>(
  function NotificationGroup({ heading, headingLevel = 3, children, ...props }, ref) {
    const id = useId();
    const Heading = `h${headingLevel}` as const;
    return usePart(
      "li",
      "notification-group",
      "min-w-0 not-has-[li]:hidden",
      {
        ...props,
        children: (
          <>
            <Heading
              id={id}
              data-slot="notification-group-heading"
              className={cn(
                sides,
                "wrap-anywhere m-0 pt-4 pb-1.5 font-medium text-muted-foreground text-xs/4",
              )}
            >
              {heading}
            </Heading>
            <ul
              // biome-ignore lint/a11y/noRedundantRoles: Safari takes the role from a list without bullets
              role="list"
              aria-labelledby={id}
              data-slot="notification-group-rows"
              className={listClasses}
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

export interface NotificationUnreadChange {
  /** Somebody opened it, or chose so in its menu. */
  reason: "open" | "menu";
}

interface Row {
  unread: boolean;
  selected: boolean;
  href: string | undefined;
  /** Whether a press on it does something. */
  isPressed: boolean;
  onOpen: (event: MouseEvent<HTMLElement>) => void;
  mark: ((unread: boolean, details: NotificationUnreadChange) => void) | undefined;
  archive: (() => void) | undefined;
  /** What takes the focus when the menu closes, if it isn't the menu's button. */
  afterMenu: () => HTMLElement | true;
  /** The id of the sentence. */
  text: string;
}

const [RowProvider, useRow] = createPartContext<Row>("NotificationItem");

export interface NotificationItemOwnProps {
  /** Whether nobody has opened it yet. Default `false`. */
  unread?: boolean | undefined;
  /** Where it leads. The sentence is a link then, which is pressed anywhere in the row. */
  href?: string | undefined;
  /** Called when somebody opens it. Without `href` the sentence is a button. */
  onOpen?: ((event: MouseEvent<HTMLElement>) => void) | undefined;
  /** Called with `false` when it is opened, and from its menu. A pointer over it changes nothing. */
  onUnreadChange?: ((unread: boolean, details: NotificationUnreadChange) => void) | undefined;
  /**
   * Puts "Archive" into its menu. The row folds, and then this is called: take it out of your data. Return a
   * promise, and the row comes back when that rejects.
   */
  onArchive?: (() => unknown) | undefined;
  /** Whether it is the one that is open, beside the list for example. Default `false`. */
  selected?: boolean | undefined;
}

export type NotificationItemProps = NotificationItemOwnProps &
  Omit<PartProps<"li">, keyof NotificationItemOwnProps>;

/** One thing that happened. It is on the page as long as it is in your data. */
export const NotificationItem = forwardRef<HTMLElement, NotificationItemProps>(
  function NotificationItem(
    {
      unread = false,
      href: address,
      onOpen,
      onUnreadChange,
      onArchive,
      selected = false,
      onFocus,
      onBlur,
      children,
      ...props
    },
    forwardedRef,
  ) {
    const { density, enter, leave, gone, next } = useList("NotificationItem");
    const text = useId();
    const row = useRef<HTMLElement>(null);
    const ref = useMergedRefs<HTMLElement>(forwardedRef, row);

    const [isLeaving, setLeaving] = useState(false);
    const isGoing = useRef(false);
    /** Whether the page has heard of it. */
    const isTold = useRef(false);
    const tell = useStableCallback(() => {
      if (!isGoing.current || isTold.current) return;
      isTold.current = true;
      const result = onArchive?.();
      // Nothing to wait for: what is still there a moment later is on its way out of the data.
      if (typeof (result as PromiseLike<unknown> | undefined)?.then !== "function") return;
      Promise.resolve(result).catch((error: unknown) => {
        isGoing.current = false;
        isTold.current = false;
        setLeaving(false);
        // As without us: whoever watches for errors that nobody caught hears of it.
        throw error;
      });
    });
    const { mounted, motionProps } = useEnterExit(!isLeaving, row, { onExited: tell });
    // A list that is closed while the row folds takes the row along, and it is to be archived all the same.
    useIsomorphicLayoutEffect(() => tell, [tell]);
    useIsomorphicLayoutEffect(() => {
      const element = row.current;
      return () => {
        if (element) gone(element);
      };
    }, [mounted, gone]);

    const archive = useStableCallback(() => {
      isGoing.current = true;
      setLeaving(true);
    });
    // The menu's button goes with the row.
    const afterMenu = useStableCallback(
      () => (isGoing.current && next(row.current)) || (true as const),
    );

    const href = safeUrl(address)?.href;
    const state: Row = {
      unread,
      selected,
      href,
      isPressed: href !== undefined || onOpen !== undefined,
      onOpen: (event) => {
        // The middle button opens the link in another tab, and that is all.
        if (event.type === "click") onOpen?.(event);
        else if (event.button !== 1) return;
        if (unread) onUnreadChange?.(false, { reason: "open" });
      },
      mark: onUnreadChange,
      archive: onArchive && archive,
      afterMenu,
      text,
    };

    const part = usePart(
      "li",
      "notification-item",
      cn(
        "group/notification relative grid min-w-0 grid-rows-[1fr] nth-[n+31]:[contain-intrinsic-block-size:auto_5rem] nth-[n+31]:[content-visibility:auto] print:nth-[n+31]:[content-visibility:visible]",
        // It folds, and the rows below move up with it.
        "transition-[grid-template-rows,opacity] duration-200 ease-out data-ending-style:grid-rows-[0fr] data-starting-style:grid-rows-[0fr] data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none",
      ),
      {
        ...props,
        ...motionProps,
        onFocus: (event: FocusEvent<HTMLLIElement>) => {
          onFocus?.(event);
          enter(row.current, event.target);
        },
        onBlur: (event: FocusEvent<HTMLLIElement>) => {
          onBlur?.(event);
          leave(event.target);
        },
        children: (
          <div data-slot="notification-fold" className="min-h-0 min-w-0 overflow-hidden">
            <div
              data-slot="notification-row"
              className={cn(
                "relative grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto_auto] items-start border-border border-t [li:first-child>*>&]:border-t-0",
                rowPadding[density],
                density === "compact" && "min-h-10",
                "has-data-[slot=notification-more]:pe-10 @sm/notifications:has-data-[slot=notification-more]:pe-12",
                unread &&
                  "bg-[color-mix(in_oklab,var(--glowyx-notification-list-fill,--theme(--color-primary))_5%,transparent)]",
                state.isPressed && [
                  // The row shows the focus, inside itself. The line under the sentence says whose it is.
                  "-outline-offset-3 outline-ring has-[[data-slot=notification-link]:focus-visible]:outline-(length:--glowyx-ring-width,3px)",
                  !selected && "transition-colors duration-150 motion-reduce:transition-none",
                  !selected && (unread ? "hover:bg-primary/10" : "hover:bg-muted/50"),
                ],
                // The bar says it without the colour too.
                selected &&
                  "bg-primary/12 before:absolute before:inset-y-0 before:start-0 before:w-[3px] before:bg-(--glowyx-notification-list-fill,--theme(--color-primary)) forced-colors:before:bg-[Highlight]",
              )}
            >
              <RowProvider value={state}>{children}</RowProvider>
              {/* It keeps its room, so that the sentence stays as it is when somebody has read it. */}
              <span
                data-slot="notification-dot"
                aria-hidden="true"
                className={cn(
                  "col-start-4 row-start-1 ms-2 size-2 rounded-full bg-(--glowyx-notification-list-fill,--theme(--color-primary)) @sm/notifications:ms-3 [print-color-adjust:exact] forced-colors:border-4",
                  density === "compact" ? "mt-2" : "mt-1.5",
                  !unread && "invisible",
                )}
              />
            </div>
          </div>
        ),
      },
      ref,
      {
        "data-unread": unread ? "" : undefined,
        "data-selected": selected ? "" : undefined,
        // On the link if there is one, or a screen reader would say it twice.
        "aria-current": selected && !state.isPressed ? "true" : undefined,
      },
    );
    return mounted ? part : null;
  },
);

export interface NotificationMediaOwnProps {
  /** An icon in the corner of the picture, for the kind of news. `compact` has no room for it. */
  badge?: ReactNode | undefined;
  /** The colour of `badge`. Without one, `children` is an icon and stands on a disk of this colour. */
  tone?: Tone | undefined;
}

export type NotificationMediaProps = NotificationMediaOwnProps & PartProps<"div">;

const avatars = {
  shape: undefined,
  label: undefined,
  moreLabel: defaultMoreLabel,
  count: 0,
  total: 0,
  people: [],
};
const avatarsIn = {
  comfortable: { ...avatars, size: "md" },
  compact: { ...avatars, size: "xs" },
} as const;

/** An `Avatar`, or an icon with a `tone`. The sentence says it all, so screen readers pass over it. */
export const NotificationMedia = forwardRef<HTMLElement, NotificationMediaProps>(
  function NotificationMedia({ badge, tone, children, ...props }, ref) {
    const { density } = useList("NotificationMedia");
    const isCompact = density === "compact";
    const hasBadge = isThere(badge);
    return usePart(
      "div",
      "notification-media",
      "col-start-1 row-span-3 row-start-1 me-3 shrink-0",
      {
        ...props,
        children: (
          <AvatarGroupContext.Provider value={avatarsIn[density]}>
            {hasBadge && !isCompact ? (
              <AvatarMark
                label=""
                mark={
                  <span
                    data-slot="notification-badge"
                    className={cn(
                      "flex items-center justify-center [&>svg]:size-2.5",
                      toneChip[tone ?? "brand"],
                    )}
                  >
                    {badge}
                  </span>
                }
              >
                {children}
              </AvatarMark>
            ) : tone && !hasBadge ? (
              <IconTile
                tone={tone}
                shape="circle"
                className={isCompact ? "size-6 [&_svg:not([class*='size-'])]:size-3.5" : undefined}
              >
                {children}
              </IconTile>
            ) : (
              children
            )}
          </AvatarGroupContext.Provider>
        ),
      },
      ref,
      { "aria-hidden": true },
    );
  },
);

export interface NotificationContentOwnProps {
  /** The sentence, with the names in `<b>`. The whole of it is the link, so there is no other one in it. */
  children?: ReactNode | undefined;
  /** What somebody wrote, held to three lines. `compact` shows the beginning of it where there is room. */
  quote?: ReactNode | undefined;
}

export type NotificationContentProps = NotificationContentOwnProps &
  Omit<PartProps<"div">, keyof NotificationContentOwnProps>;

/** What happened, in one sentence. */
export const NotificationContent = forwardRef<HTMLElement, NotificationContentProps>(
  function NotificationContent({ children, quote, ...props }, ref) {
    const { density, renderLink } = useList("NotificationContent");
    const words = useWords("NotificationContent");
    const { href, isPressed, unread, selected, onOpen, text } = useRow("NotificationContent");
    const isCompact = density === "compact";
    const sentence = usePart(
      (href ? "a" : isPressed ? "button" : "span") as "a",
      isPressed ? "notification-link" : "notification-text",
      cn(
        "min-w-0 max-w-full text-start wrap-anywhere [&_:is(b,strong)]:font-semibold",
        isCompact && "line-clamp-2 @md/notifications:line-clamp-1",
        isPressed &&
          // Over all of the row. The buttons lie above that.
          "static cursor-(--glowyx-cursor-action,pointer) border-0 bg-transparent p-0 text-inherit no-underline [font:inherit] after:absolute after:inset-0 after:content-[''] focus-visible:underline focus-visible:underline-offset-4 outline-none",
      ),
      {
        ...(href && (renderLink ? { render: renderLink({ href }) } : { href })),
        children: (
          <>
            {unread && (
              <>
                <span data-slot="notification-unread" className="sr-only select-none">
                  {words.unread}
                </span>{" "}
              </>
            )}
            {/* An English sentence stays one on an Arabic page. */}
            <span id={text} data-slot="notification-sentence" dir="auto">
              {children}
            </span>
          </>
        ),
      },
      null,
      isPressed
        ? {
            ...(!href && { type: "button" }),
            "aria-current": selected ? "true" : undefined,
            onClick: onOpen,
            onAuxClick: href ? onOpen : undefined,
          }
        : undefined,
    );
    return usePart(
      "div",
      "notification-content",
      cn("col-start-2 row-start-1 min-w-0", isCompact && "flex items-baseline gap-2 pt-0.5"),
      {
        ...props,
        children: (
          <>
            {sentence}
            {isThere(quote) && (
              <blockquote
                data-slot="notification-quote"
                className={cn(
                  "m-0 min-w-0 text-muted-foreground wrap-anywhere",
                  isCompact
                    ? "hidden flex-1 basis-24 @md/notifications:line-clamp-1"
                    : "mt-1 line-clamp-3",
                )}
              >
                {/* In the page's column, whichever way it runs itself. */}
                <span dir="auto">{quote}</span>
              </blockquote>
            )}
          </>
        ),
      },
      ref,
    );
  },
);

/** The time lies above the link, for the date it shows under a pointer. A press on it is one on the row. */
function pressLink(event: MouseEvent<HTMLElement>): void {
  if (event.defaultPrevented) return;
  event.currentTarget
    .closest(ITEM)
    ?.querySelector(LINK)
    ?.dispatchEvent(new window.MouseEvent("click", event.nativeEvent));
}

export type NotificationTimeProps = RelativeTimeProps;

/**
 * How long ago it was, with the full date under a pointer. With `tooltip` a keyboard reaches that date too,
 * at one more stop of the Tab key in every row.
 */
export const NotificationTime = forwardRef<HTMLTimeElement, NotificationTimeProps>(
  function NotificationTime({ className, onClick, ...props }, ref) {
    const { density } = useList("NotificationTime");
    const { isPressed } = useRow("NotificationTime");
    const { value, tooltip, locale: ownLocale, timeZone: ownZone } = props;
    const { locale, hourCycle, timeZone } = useDateSettings({
      locale: ownLocale,
      timeZone: ownZone,
    });
    const isCompact = density === "compact";
    let title: string | undefined;
    if (!tooltip && value != null) {
      try {
        const isDay = isPlainDate(value);
        title = formatDate(isDay ? value : toWallTime(value, timeZone), {
          locale,
          hourCycle,
          dateStyle: "full",
          timeStyle: isDay ? undefined : "short",
        });
      } catch {
        // RelativeTime says so while somebody is developing.
      }
    }
    return (
      <span
        data-slot="notification-time"
        className={cn(
          "min-w-0 text-muted-foreground text-xs/4",
          isCompact
            ? cn(
                "col-start-2 row-start-2 justify-self-start whitespace-nowrap",
                // As wide as most: the date that a server writes is longer than what follows it.
                "@xs/notifications:col-start-3 @xs/notifications:row-start-1 @xs/notifications:ms-3 @xs/notifications:mt-1 @xs/notifications:min-w-18 @xs/notifications:text-end",
              )
            : "col-start-2 mt-1 justify-self-start",
        )}
      >
        <RelativeTime
          ref={ref}
          unitStyle={isCompact ? "narrow" : "long"}
          title={title}
          className={cn(
            isPressed && "relative z-1 cursor-(--glowyx-cursor-action,pointer)",
            className,
          )}
          onClick={(event) => {
            onClick?.(event);
            if (isPressed) pressLink(event);
          }}
          suppressHydrationWarning
          {...props}
        />
      </span>
    );
  },
);

export interface NotificationActionsOwnProps {
  /**
   * `MenuItem`s for what is seldom needed. "Mark as read" and "Archive" follow by themselves when the row has
   * `onUnreadChange` and `onArchive`. `false` draws no menu.
   */
  menu?: ReactNode | undefined;
  /** What the news asks for: buttons such as Accept and Decline, which always show. */
  children?: ReactNode | undefined;
}

export type NotificationActionsProps = NotificationActionsOwnProps &
  Omit<PartProps<"div">, keyof NotificationActionsOwnProps>;

/** What can be done about it, in buttons and in a menu. A press on them doesn't open the row. */
export const NotificationActions = forwardRef<HTMLElement, NotificationActionsProps>(
  function NotificationActions({ menu, children, ...props }, ref) {
    const { density } = useList("NotificationActions");
    const words = useWords("NotificationActions");
    const { mark, archive, unread, text, afterMenu } = useRow("NotificationActions");
    const id = useId();
    const hasOwn = isThere(menu);
    const hasButtons = isThere(children);
    const buttons = usePart(
      "div",
      "notification-actions",
      hasButtons
        ? "relative z-1 col-span-2 col-start-2 mt-2.5 flex w-fit max-w-full flex-wrap gap-2 justify-self-start"
        : "hidden",
      { ...props, children },
      ref,
      hasButtons ? { role: "group", "aria-labelledby": text } : undefined,
    );
    return (
      <>
        {buttons}
        {menu !== false && (hasOwn || mark || archive) && (
          <Menu>
            <MenuTrigger
              id={id}
              aria-label={words.more}
              // With the sentence, or all of them would have one name.
              aria-labelledby={`${id} ${text}`}
              render={<Button variant="ghost" size="icon-sm" />}
              data-slot="notification-more"
              className={cn(
                "absolute end-1 z-1 text-muted-foreground @sm/notifications:end-2",
                density === "compact" ? "top-1" : "top-1.5",
              )}
            >
              <EllipsisIcon aria-hidden="true" />
            </MenuTrigger>
            <MenuContent align="end" finalFocus={afterMenu}>
              {hasOwn && menu}
              {hasOwn && (mark || archive) && <MenuSeparator />}
              {mark && (
                <MenuItem onClick={() => mark(!unread, { reason: "menu" })}>
                  {unread ? <MailOpenIcon aria-hidden="true" /> : <MailIcon aria-hidden="true" />}
                  {unread ? words.markRead : words.markUnread}
                </MenuItem>
              )}
              {archive && (
                <MenuItem onClick={archive}>
                  <ArchiveIcon aria-hidden="true" />
                  {words.archive}
                </MenuItem>
              )}
            </MenuContent>
          </Menu>
        )}
      </>
    );
  },
);
