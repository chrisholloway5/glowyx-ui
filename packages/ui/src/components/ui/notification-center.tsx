"use client";

import { cn } from "cn";
import { BellIcon, XIcon } from "lucide-react";
import {
  createContext,
  type ForwardedRef,
  forwardRef,
  type MouseEvent,
  type ReactNode,
  type Ref,
  type UIEvent,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { createPartContext } from "../../hooks/part-context.js";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useDialogBody } from "../../hooks/use-dialog-body.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { Button, type ButtonProps } from "./button.js";
import { Drawer, DrawerClose, DrawerContent, DrawerTitle, DrawerTrigger } from "./drawer.js";
import { Indicator } from "./indicator.js";
import { LoadMore, type LoadMoreLabels, type LoadMoreOwnProps } from "./load-more.js";
import { NotificationList } from "./notification-list.js";
import {
  ResponsivePopover,
  ResponsivePopoverContent,
  type ResponsivePopoverContentProps,
  ResponsivePopoverTitle,
  ResponsivePopoverTrigger,
  useResponsivePopover,
} from "./responsive-popover.js";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs.js";
import { TabsCount } from "./tabs-variants.js";

/** The words that it writes itself. */
export interface NotificationCenterLabels {
  /** Names the window, and stands at its top. Default `"Notifications"`. */
  title: string;
  /** Names the bell. Default `"Notifications, 3 new"`, or `"Notifications"` with none. */
  trigger: (unseen: number) => string;
  /** Said when some have come while it is closed. Default `"3 new notifications"`. */
  arrived: (unseen: number) => string;
  /** Names the button that closes a drawer, and the handle of the sheet. Default `"Close"`. */
  close: string;
}

const english: NotificationCenterLabels = {
  title: "Notifications",
  trigger: (unseen) => (unseen > 0 ? `Notifications, ${unseen} new` : "Notifications"),
  arrived: (unseen) => (unseen === 1 ? "1 new notification" : `${unseen} new notifications`),
  close: "Close",
};

interface Center {
  isDrawer: boolean;
  unseen: number;
  /** Takes what swings the bell, once that is in the page. */
  onRing: (swing: (() => void) | null) => void;
  close: () => void;
}
const [CenterProvider, useCenter] = createPartContext<Center>("NotificationCenter");
const LabelsContext = createContext<NotificationCenterLabels>(english);

/** Whether the parts stand in a window, and in which one. Without one they are a page. */
const WindowContext = createContext<"window" | "drawer" | "page">("page");

/** The words of those that have come are said once in so many milliseconds, */
const PAUSE = 10_000;
/** and this long after the first one, since they often come together. */
const GATHER = 1_000;

export interface NotificationCenterOwnProps {
  /**
   * How many have come since somebody last opened it: the number on the bell. It isn't the number of those
   * that are unread. Default `0`.
   */
  unseen?: number | undefined;
  /** Called when it opens. Set `unseen` to 0, and leave the rows unread. */
  onSeen?: (() => void) | undefined;
  /**
   * `"auto"` is a popover under the bell, and a sheet from the bottom on a phone. `"popover"` is one
   * everywhere, `"drawer"` a panel at the side of the screen. Default `"auto"`.
   */
  form?: "auto" | "popover" | "drawer" | undefined;
  /** The side of the screen that a drawer comes from. Default `"right"`. */
  side?: "left" | "right" | undefined;
  /** Whether it is open, when you control it. */
  open?: boolean | undefined;
  /** Whether it is open at the start. Default `false`. */
  defaultOpen?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
  /** The words it writes itself, for another language. */
  labels?: Partial<NotificationCenterLabels> | undefined;
  /** A NotificationCenterTrigger and a NotificationCenterContent. */
  children?: ReactNode | undefined;
}

export type NotificationCenterProps = NotificationCenterOwnProps;

/** Says that some have come while it is closed: how many there are now, and not each of them. */
function useArrivals(unseen: number, isOpen: boolean, text: (unseen: number) => string) {
  const { announce, region } = useAnnounce({ delay: 0 });
  const known = useRef(unseen);
  const said = useRef(Number.NEGATIVE_INFINITY);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const ring = useRef<(() => void) | null>(null);

  const say = useStableCallback(() => {
    timer.current = undefined;
    said.current = Date.now();
    announce(text(unseen));
  });
  useEffect(() => {
    const isMore = unseen > known.current;
    known.current = unseen;
    if (isOpen || unseen === 0) {
      clearTimeout(timer.current);
      timer.current = undefined;
    } else if (isMore) {
      ring.current?.();
      timer.current ??= setTimeout(say, Math.max(GATHER, said.current + PAUSE - Date.now()));
    }
  }, [unseen, isOpen, say]);
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      timer.current = undefined;
    },
    [],
  );
  const onRing = useCallback((swing: (() => void) | null) => {
    ring.current = swing;
  }, []);
  return { onRing, region };
}

/**
 * A bell with the number of what is new, and what opens from it. It keeps no notifications: they come from
 * your data, as rows of a `NotificationList`.
 */
export function NotificationCenter({
  unseen: given = 0,
  onSeen,
  form = "auto",
  side = "right",
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  labels,
  children,
}: NotificationCenterProps) {
  const unseen = Math.max(0, Math.floor(given) || 0);
  const words = { ...english, ...labels };
  const [isOpen, setOpen] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    onValueChange: onOpenChange,
    name: "NotificationCenter",
  });
  const { onRing, region } = useArrivals(unseen, isOpen, words.arrived);

  const see = useStableCallback(() => onSeen?.());
  const wasOpen = useRef(false);
  useEffect(() => {
    if (isOpen && !wasOpen.current) see();
    wasOpen.current = isOpen;
  }, [isOpen, see]);

  const close = useStableCallback(() => setOpen(false));
  const isDrawer = form === "drawer";
  const inside = (
    <CenterProvider value={{ isDrawer, unseen, onRing, close }}>
      <LabelsContext.Provider value={words}>{children}</LabelsContext.Provider>
      {region}
    </CenterProvider>
  );
  if (isDrawer) {
    return (
      <Drawer side={side} open={isOpen} onOpenChange={(next) => setOpen(next)}>
        {inside}
      </Drawer>
    );
  }
  return (
    <ResponsivePopover
      open={isOpen}
      onOpenChange={(next) => setOpen(next)}
      {...(form === "popover" && { breakpoint: "all" })}
    >
      {inside}
    </ResponsivePopover>
  );
}

export interface NotificationCenterTriggerOwnProps {
  /** Default `"ghost"`. */
  variant?: ButtonProps["variant"] | undefined;
  /** Default `"icon"`. */
  size?: ButtonProps["size"] | undefined;
  /** The highest number that is written out: above it stands `99+`. Default 99. */
  max?: number | undefined;
  /** A dot in place of the number, where the number says little. Default `false`. */
  dot?: boolean | undefined;
  /** Another icon. Default: a bell. */
  children?: ReactNode | undefined;
}

export type NotificationCenterTriggerProps = NotificationCenterTriggerOwnProps &
  Omit<ButtonProps, keyof NotificationCenterTriggerOwnProps | "render" | "loading">;

const swings = [0, 16, -13, 9, -5, 0].map((angle) => ({ rotate: `${angle}deg` }));

/** The button that opens it. Its name holds the number. */
export const NotificationCenterTrigger = forwardRef<
  HTMLButtonElement,
  NotificationCenterTriggerProps
>(function NotificationCenterTrigger(
  { variant = "ghost", size = "icon", max, dot, children, ...props },
  ref,
) {
  const { isDrawer, unseen, onRing } = useCenter("NotificationCenterTrigger");
  const labels = useContext(LabelsContext);
  const bell = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let last: Animation | undefined;
    onRing(() => {
      const isStill = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      if (isStill || last?.playState === "running") return;
      // Not every environment can animate (jsdom, for one).
      last = bell.current?.animate?.(swings, { duration: 700, easing: "ease-in-out" });
    });
    return () => onRing(null);
  }, [onRing]);

  const Trigger = isDrawer ? DrawerTrigger : ResponsivePopoverTrigger;
  return (
    // The button's name says it already.
    <Indicator label="" count={unseen} {...{ max, dot }} data-slot="notification-center-indicator">
      <Trigger
        ref={ref}
        render={<Button variant={variant} size={size} />}
        data-slot="notification-center-trigger"
        aria-label={labels.trigger(unseen)}
        {...props}
      >
        <span
          ref={bell}
          aria-hidden="true"
          data-slot="notification-center-bell"
          className="inline-flex origin-top"
        >
          {children ?? <BellIcon />}
        </span>
      </Trigger>
    </Indicator>
  );
});

export type NotificationCenterContentProps = Omit<
  ResponsivePopoverContentProps,
  "size" | "arrow" | "closeLabel" | "showHandle" | "handleLabels" | "render"
>;

const TITLE = "[data-slot=notification-center-title]";

/** Whether this press leads to another page in this tab. */
function leaves(event: MouseEvent<HTMLElement>) {
  if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
    return false;
  }
  const link = (event.target as Element).closest?.<HTMLAnchorElement>("a[href]");
  // A menu of a row stands elsewhere in the page.
  if (!link || !event.currentTarget.contains(link)) return false;
  return (!link.target || link.target === "_self") && !link.hasAttribute("download");
}

/** What opens: a popover, a sheet or a drawer. A press on a link in it closes it. */
export const NotificationCenterContent = forwardRef<HTMLDivElement, NotificationCenterContentProps>(
  function NotificationCenterContent(
    {
      align = "end",
      side,
      sideOffset,
      alignOffset,
      collisionPadding,
      collisionAvoidance,
      anchor,
      className,
      children,
      onClick,
      ...props
    },
    forwardedRef,
  ) {
    const { isDrawer, close } = useCenter("NotificationCenterContent");
    const labels = useContext(LabelsContext);
    const { mode } = useResponsivePopover();
    const window = useRef<HTMLDivElement>(null);
    const ref = useMergedRefs(window, forwardedRef);
    const shared = {
      "data-slot": "notification-center-content",
      // Not to the first button, which may mark all of them as read.
      initialFocus: () =>
        window.current?.querySelector<HTMLElement>(TITLE) ?? window.current ?? true,
      ...props,
      onClick: (event: MouseEvent<HTMLDivElement>) => {
        onClick?.(event as Parameters<typeof onClick>[0]);
        // The browser, or a router, goes there first.
        if (leaves(event)) setTimeout(close);
      },
    };
    if (isDrawer) {
      return (
        <DrawerContent
          ref={ref}
          scroll="body"
          showCloseButton={false}
          className={className}
          {...shared}
        >
          <WindowContext.Provider value="drawer">{children}</WindowContext.Provider>
        </DrawerContent>
      );
    }
    return (
      <ResponsivePopoverContent
        ref={ref}
        size="lg"
        closeLabel={labels.close}
        {...{ align, side, sideOffset, alignOffset }}
        {...{ collisionPadding, collisionAvoidance, anchor }}
        className={cn(
          mode === "popover"
            ? "max-h-[min(var(--available-height),80dvh)] gap-0 overflow-hidden p-0"
            : // As high as it gets, or it would jump from tab to tab.
              "h-[calc(100cqh-1.5rem)]",
          className,
        )}
        {...shared}
      >
        <WindowContext.Provider value="window">{children}</WindowContext.Provider>
      </ResponsivePopoverContent>
    );
  },
);

export interface NotificationCenterHeaderOwnProps {
  /** Names the window. Default `labels.title`. */
  title?: ReactNode | undefined;
  /** The level of the heading. Default `2`. */
  headingLevel?: 1 | 2 | 3 | 4 | undefined;
  /** Buttons beside the title, such as one that marks all as read. */
  children?: ReactNode | undefined;
}

export type NotificationCenterHeaderProps = NotificationCenterHeaderOwnProps &
  Omit<PartProps<"div">, keyof NotificationCenterHeaderOwnProps>;

/** The title, and what can be done with all of them. */
export const NotificationCenterHeader = forwardRef<HTMLElement, NotificationCenterHeaderProps>(
  function NotificationCenterHeader({ title, headingLevel = 2, children, ...props }, ref) {
    const labels = useContext(LabelsContext);
    const place = useContext(WindowContext);
    const Heading = `h${headingLevel}` as const;
    const shared = {
      "data-slot": "notification-center-title",
      className:
        "wrap-anywhere m-0 min-w-0 flex-auto py-1 font-semibold text-base/6 outline-none tracking-normal",
      children: title ?? labels.title,
    };
    const Title = place === "drawer" ? DrawerTitle : ResponsivePopoverTitle;
    return usePart(
      "div",
      "notification-center-header",
      "flex min-h-13 shrink-0 flex-wrap items-center gap-x-3 px-4 py-2",
      {
        ...props,
        children: (
          <>
            {place === "page" ? (
              <Heading {...shared} />
            ) : (
              // It takes the focus when the window opens, and has no other use for it.
              <Title tabIndex={-1} render={<Heading />} {...shared} />
            )}
            {(children || place === "drawer") && (
              <div
                data-slot="notification-center-actions"
                className="-me-1.5 ms-auto flex max-w-full flex-wrap items-center justify-end gap-1"
              >
                {children}
                {place === "drawer" && (
                  <DrawerClose
                    render={<Button variant="ghost" size="icon-sm" />}
                    data-slot="notification-center-close"
                    aria-label={labels.close}
                  >
                    <XIcon aria-hidden="true" />
                  </DrawerClose>
                )}
              </div>
            )}
          </>
        ),
      },
      ref,
    );
  },
);

/** Where each tab has been scrolled to, and which of them this is. */
const PlaceContext = createContext<{ tab: string; places: Map<string, number> } | null>(null);

export interface NotificationCenterTab {
  value: string;
  label: ReactNode;
  /** A number after the label. `null` shows none, 0 shows a 0. */
  count?: number | null | undefined;
}

export interface NotificationCenterTabsOwnProps {
  /** The tabs, in their order. */
  tabs: readonly NotificationCenterTab[];
  /** Names the row of tabs. Default `"Show"`. */
  label?: string | undefined;
  /** The chosen tab, when you control it. */
  value?: string | undefined;
  /** The tab at the start. Default: the first. */
  defaultValue?: string | undefined;
  onValueChange?: ((value: string) => void) | undefined;
  /** Gives a tab its NotificationCenterBody. */
  children: (value: string) => ReactNode;
}

export type NotificationCenterTabsProps = NotificationCenterTabsOwnProps &
  Omit<PartProps<"div">, keyof NotificationCenterTabsOwnProps | "render">;

/** Several lists, one at a time. Each stays where it was scrolled to until the window closes. */
export const NotificationCenterTabs = forwardRef<HTMLDivElement, NotificationCenterTabsProps>(
  function NotificationCenterTabs(
    { tabs, label = "Show", value, defaultValue, onValueChange, children, className, ...props },
    ref,
  ) {
    const [places] = useState(() => new Map<string, number>());
    return (
      <Tabs
        ref={ref}
        data-slot="notification-center-tabs"
        {...(value !== undefined && { value })}
        defaultValue={defaultValue ?? tabs[0]?.value}
        onValueChange={(next: string) => onValueChange?.(next)}
        className={cn("min-h-0 flex-auto shrink gap-0", className)}
        {...props}
      >
        <TabsList variant="line" size="sm" aria-label={label} className="w-full px-4">
          {tabs.map(({ value: tab, label: name, count }) => (
            <TabsTrigger key={tab} value={tab}>
              {name}
              <TabsCount value={count} />
            </TabsTrigger>
          ))}
        </TabsList>
        {tabs.map(({ value: tab }) => (
          <TabsContent key={tab} value={tab} tabIndex={-1} className="flex min-h-0 flex-col">
            <PlaceContext.Provider value={{ tab, places }}>{children(tab)}</PlaceContext.Provider>
          </TabsContent>
        ))}
      </Tabs>
    );
  },
);

export interface NotificationCenterBodyOwnProps {
  /** Whether there are more, further back. Default `false`. */
  hasMore?: boolean | undefined;
  /**
   * Fetches the next ones and puts them in your list, as somebody comes near the end, or as it opens
   * while `loaded` is 0. When its promise is rejected, a button offers another try.
   */
  onLoadMore?: LoadMoreOwnProps["onLoadMore"] | undefined;
  /** How many are in the list. */
  loaded?: number | undefined;
  /** For a request that is kept elsewhere: some are on their way. Default `false`. */
  loading?: boolean | undefined;
  /** For a request that is kept elsewhere: it has failed. The button for another try needs `onLoadMore`. */
  error?: unknown | undefined;
  /** The words of the button and of what is said about loading, for another language. */
  labels?: Partial<LoadMoreLabels> | undefined;
  /** A NotificationList. */
  children?: ReactNode | undefined;
}

export type NotificationCenterBodyProps = NotificationCenterBodyOwnProps &
  Omit<PartProps<"div">, keyof NotificationCenterBodyOwnProps>;

const bodyClasses = {
  base: "relative min-w-0 border-border border-t in-data-[slot=notification-center-tabs]:border-t-0",
  window: [
    "min-h-0 flex-auto shrink overflow-y-auto overscroll-contain [scrollbar-color:var(--input)_transparent]",
    // It is a Tab stop while it scrolls with nothing focusable in it. Drawn inside, or it would be cut off.
    "focus-visible:outline-hidden focus-visible:inset-ring-(length:--glowyx-ring-width,3px) focus-visible:inset-ring-ring",
    // With hardly any height left, as on a phone on its side, a row still has room.
    "min-h-24",
  ].join(" "),
};

const WindowBody = forwardRef<HTMLElement, PartProps<"div">>(function WindowBody(props, given) {
  const place = useContext(PlaceContext);
  const box = useRef<HTMLElement>(null);
  const body = useDialogBody(useMergedRefs(box, given) as unknown as ForwardedRef<HTMLElement>);
  useIsomorphicLayoutEffect(() => {
    const top = place?.places.get(place.tab);
    if (top && box.current) box.current.scrollTop = top;
  }, []);
  return usePart(
    "div",
    "notification-center-body",
    cn(bodyClasses.base, bodyClasses.window),
    props,
    body.ref,
    {
      ...body.bodyProps,
      onScroll: (event: UIEvent<HTMLElement>) =>
        place?.places.set(place.tab, event.currentTarget.scrollTop),
    },
  );
});

const PageBody = forwardRef<HTMLElement, PartProps<"div">>(function PageBody(props, ref) {
  return usePart("div", "notification-center-body", bodyClasses.base, props, ref);
});

/** What scrolls: the list, and older ones as somebody comes to its end. */
export const NotificationCenterBody = forwardRef<HTMLElement, NotificationCenterBodyProps>(
  function NotificationCenterBody(
    { hasMore = false, onLoadMore, loaded, loading = false, error, labels, children, ...props },
    ref,
  ) {
    const isPage = useContext(WindowContext) === "page";
    const [state, setState] = useState<"new" | "loading" | "failed" | "done">("new");
    const isWaiting =
      loading ||
      state === "loading" ||
      // It begins by itself in a moment. Until then nothing says that there are none.
      (state === "new" && hasMore && loaded === 0 && !error);
    const hasFailed = !isWaiting && (state === "failed" || Boolean(error));
    const Body = isPage ? PageBody : WindowBody;
    return (
      <Body
        ref={ref as Ref<HTMLElement>}
        data-state={isWaiting ? "loading" : hasFailed ? "error" : "default"}
        {...props}
      >
        <div
          data-slot="notification-center-rows"
          // Nobody knows yet whether it is empty.
          className={cn(
            (isWaiting || hasFailed) && "[&_[data-slot=notification-list-empty]]:hidden",
          )}
        >
          {children}
        </div>
        {onLoadMore && (
          <LoadMore
            auto
            hasMore={hasMore || hasFailed}
            loaded={loaded}
            loading={loading}
            error={error}
            labels={{ end: null, ...labels }}
            onLoadMore={async (options) => {
              setState("loading");
              try {
                await onLoadMore(options);
                setState("done");
              } catch (reason) {
                setState("failed");
                throw reason;
              }
            }}
            // Its place is taken by grey rows, and it still says what goes on. Only the button is out of
            // sight: a browser never finds the end near if all of it is.
            className={isWaiting ? "py-0 [&_[data-slot=load-more-actions]]:sr-only" : "px-4"}
          />
        )}
        {hasFailed && !onLoadMore && (
          <p
            role="alert"
            data-slot="notification-center-error"
            className="m-0 px-4 py-6 text-center text-muted-foreground text-sm"
          >
            {typeof labels?.error === "function"
              ? labels.error(error)
              : (labels?.error ?? "That didn't load.")}
          </p>
        )}
        {isWaiting && (
          <div aria-hidden="true" data-slot="notification-center-waiting">
            <NotificationList loading label="" />
          </div>
        )}
      </Body>
    );
  },
);

export type NotificationCenterFooterProps = PartProps<"div">;

/** What stays below the list, such as a link to all of them. */
export const NotificationCenterFooter = forwardRef<HTMLElement, NotificationCenterFooterProps>(
  function NotificationCenterFooter(props, ref) {
    const isPage = useContext(WindowContext) === "page";
    return usePart(
      "div",
      "notification-center-footer",
      cn(
        "flex shrink-0 flex-wrap items-center justify-center gap-2 border-border border-t px-4 py-2",
        // Clear of the bar at the bottom of a phone without a home button.
        !isPage && "pb-[max(0.5rem,env(safe-area-inset-bottom))]",
      ),
      props,
      ref,
    );
  },
);
