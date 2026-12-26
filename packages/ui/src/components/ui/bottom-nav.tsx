"use client";

import { cn } from "cn";
import { PlusIcon } from "lucide-react";
import {
  createContext,
  type FocusEvent,
  forwardRef,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  type CurrentLinks,
  useCurrentLink,
  useCurrentLinks,
} from "../../hooks/use-current-link.js";
import { useEdgeInset } from "../../hooks/use-edge-inset.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useScrollState } from "../../hooks/use-scroll-state.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { barFocusBottom } from "../../lib/bar-focus.js";
import { isCurrentPath } from "../../lib/nav-item-classes.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { scrollerOf, scrollToStart } from "../../lib/scroll-to-start.js";
import { Badge } from "./badge.js";

export interface BottomNavOwnProps {
  /** The name of the landmark. Screen readers list it beside the page's others. Default "Main". */
  label?: string | undefined;
  /**
   * The address of the page people are on, such as "/inbox/12". Each item with an `href` finds out
   * from it whether it is the current one; of several that fit, the longest wins.
   */
  path?: string | null | undefined;
  /** For an app without addresses: the `value` of the current item. */
  value?: string | null | undefined;
  /** The `value` of the item that is current at first. */
  defaultValue?: string | null | undefined;
  /** Called with the `value` of the item that somebody chose. */
  onValueChange?: ((value: string) => void) | undefined;
  /**
   * Called when somebody presses the current item again, before the page goes to its start.
   * `event.preventDefault()` keeps it where it is.
   */
  onReselect?: ((event: MouseEvent<HTMLElement>) => void) | undefined;
  /** "bar" goes from edge to edge, "floating" is a rounded bar above the edge. Default "bar". */
  variant?: "bar" | "floating" | undefined;
  /** Which items show their label. Screen readers read all of them. Default "always". */
  showLabels?: "always" | "current" | "none" | undefined;
  /** The width of the window from which on it isn't there, or `null` for never. Default "md". */
  hideFrom?: "sm" | "md" | "lg" | null | undefined;
  /** Leaves while people scroll towards the end, and comes back when they turn round. Default false. */
  hideOnScroll?: boolean | undefined;
  /** "sticky" holds it at the bottom of the screen, "static" leaves it where it stands. Default "sticky". */
  position?: "sticky" | "static" | undefined;
  /** The element that scrolls, when it isn't the page. The bar has to be inside it. */
  target?: RefObject<HTMLElement | null> | undefined;
}
export type BottomNavProps = BottomNavOwnProps & Omit<PartProps<"nav">, keyof BottomNavOwnProps>;

interface Nav {
  links: CurrentLinks;
  value: string | null;
  showLabels: "always" | "current" | "none";
  select: (value: string) => void;
  reselect: (event: MouseEvent<HTMLElement>) => void;
}
const NavContext = createContext<Nav | null>(null);

function useNav(part: string): Nav {
  const nav = useContext(NavContext);
  if (!nav) throw new Error(`${part} goes inside a <BottomNav>.`);
  return nav;
}

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

const MOST = 5;
let warned = false;

function warnOfTooMany(count: number) {
  if (warned || count <= MOST) return;
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    return;
  }
  warned = true;
  console.warn(
    `BottomNav: ${count} items are too many for a phone, where each gets too narrow to hit. Keep the ${MOST} main ones, and put the others in a menu or on a page of their own.`,
  );
}

const notTyped = /^(button|checkbox|color|file|hidden|image|radio|range|reset|submit)$/;

/** Whether the focus is in something that opens a phone's keyboard. */
function isTyping(): boolean {
  let active = document.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  if (active instanceof HTMLInputElement) return !notTyped.test(active.type);
  return (
    active instanceof HTMLTextAreaElement ||
    (active instanceof HTMLElement && active.isContentEditable)
  );
}

/**
 * Whether a phone's keyboard is open. Not every browser says so: it is when somebody types and a
 * quarter of the height is gone.
 */
function useKeyboardOpen(): boolean {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const view = window.visualViewport;
    let width = 0;
    let tallest = 0;
    const look = () => {
      // The scale is that of pinching, which makes the view smaller too.
      const height = view ? view.height * view.scale : window.innerHeight;
      if (window.innerWidth !== width) {
        width = window.innerWidth;
        tallest = 0;
      }
      tallest = Math.max(tallest, height);
      setOpen(height < tallest * 0.75 && isTyping());
    };
    look();
    const source: EventTarget = view ?? window;
    source.addEventListener("resize", look);
    document.addEventListener("focusin", look);
    return () => {
      source.removeEventListener("resize", look);
      document.removeEventListener("focusin", look);
    };
  }, []);
  return open;
}

/** For a bar that doesn't follow the scrolling: nothing to listen to. */
const nowhere = { current: null };

const hideClasses = { sm: "sm:hidden", md: "md:hidden", lg: "lg:hidden" };

const variantClasses = {
  bar: "border-border border-t bg-background/92 pb-[env(safe-area-inset-bottom,0px)] backdrop-blur-md",
  floating: cn(
    "mx-auto mb-(--glowyx-bottom-nav-gap) w-[calc(100%-1.5rem)] max-w-(--glowyx-bottom-nav-width,--theme(--container-md)) rounded-(--glowyx-bottom-nav-radius,calc(var(--radius)*1.5)) border [--glowyx-bottom-nav-gap:max(0.75rem,env(safe-area-inset-bottom,0px))] border-border bg-popover text-popover-foreground",
    popupClasses.shadow,
  ),
};

/**
 * The main places of an app at the bottom of a phone's screen: three to five `BottomNavItem`s. Put it
 * last in the page, in the element that is as tall as the page.
 */
export const BottomNav = forwardRef<HTMLElement, BottomNavProps>(function BottomNav(
  {
    label = "Main",
    path,
    value: ownValue,
    defaultValue = null,
    onValueChange,
    onReselect,
    variant = "bar",
    showLabels = "always",
    hideFrom = "md",
    hideOnScroll = false,
    position = "sticky",
    target,
    children,
    onFocus,
    onBlur,
    ...props
  },
  forwardedRef,
) {
  const links = useCurrentLinks(path, children);
  const [held, setHeld] = useState(defaultValue);
  const value = ownValue === undefined ? held : ownValue;
  const still = useReducedMotion();

  const select = useStableCallback((next: string) => {
    if (ownValue === undefined) setHeld(next);
    onValueChange?.(next);
  });
  const reselect = useStableCallback((event: MouseEvent<HTMLElement>) => {
    onReselect?.(event);
    if (event.defaultPrevented) return;
    // The link would load the same page again.
    event.preventDefault();
    const scroller = scrollerOf(target);
    if (scroller) scrollToStart(scroller, !still);
  });
  const nav = useMemo<Nav>(
    () => ({ links, value, showLabels, select, reselect }),
    [links, value, showLabels, select, reselect],
  );

  const { direction, atEnd } = useScrollState({ target: hideOnScroll ? target : nowhere });
  const typing = useKeyboardOpen();
  // Somebody goes through it with the keys. A tap leaves the focus behind too, and doesn't count.
  const [focused, setFocused] = useState(false);
  const sticky = position === "sticky";
  const passing = hideOnScroll && direction === "forward" && !atEnd && !focused;
  const away = sticky && (typing || passing);

  const root = useRef<HTMLElement | null>(null);
  useImperativeHandle(forwardedRef, () => root.current as HTMLElement, []);
  const edge = useEdgeInset("bottom", { active: sticky && !away, container: target });
  const setRoot = useMemo(
    () => (element: HTMLElement | null) => {
      root.current = element;
      edge(element);
    },
    [edge],
  );
  useEffect(() => {
    warnOfTooMany(root.current?.querySelectorAll("[data-slot=bottom-nav-place]").length ?? 0);
  }, []);

  return usePart(
    "nav",
    "bottom-nav",
    cn(
      "z-40 w-full print:hidden",
      variantClasses[variant],
      // Away it is held below the screen, and at the end of the page it stands in its place again. A
      // transform would make the page longer than it is. What is sticky keeps no margin to the screen's
      // edge, so the gap is there twice.
      "data-sticky:sticky",
      sticky && barFocusBottom,
      away
        ? "-bottom-32"
        : "bottom-[calc(var(--glowyx-inset-before,0px)+var(--glowyx-bottom-nav-gap,0px))]",
      "transition-[bottom] duration-200 motion-reduce:transition-none",
      typing && sticky && "invisible",
      hideFrom && hideClasses[hideFrom],
    ),
    {
      ...props,
      onFocus: (event: FocusEvent<HTMLElement>) => {
        setFocused(event.target.matches(":focus-visible"));
        onFocus?.(event);
      },
      onBlur: (event: FocusEvent<HTMLElement>) => {
        setFocused(false);
        onBlur?.(event);
      },
      children: (
        <NavContext.Provider value={nav}>
          <ul
            data-slot="bottom-nav-list"
            // `isolate` keeps the mark, which is below every icon, above the fill of the bar.
            className="isolate mx-auto my-0 grid max-w-xl list-none auto-cols-[minmax(0,1fr)] grid-flow-col p-0"
          >
            {children}
          </ul>
        </NavContext.Provider>
      ),
    },
    setRoot,
    {
      "aria-label": label,
      "data-variant": variant,
      "data-sticky": sticky ? "" : undefined,
      "data-away": away ? "" : undefined,
    },
  );
});

// Not stretched: beside a name of two lines the icons of the others would stand lower than its own.
const place = "relative m-0 flex min-w-0 list-none items-start justify-center";

/** Icon and label side by side in a low window, such as a phone's on its side, to save height. */
const inLine =
  "[@media(orientation:landscape)_and_(max-height:28rem)]:min-h-12 [@media(orientation:landscape)_and_(max-height:28rem)]:flex-row [@media(orientation:landscape)_and_(max-height:28rem)]:gap-1.5";

const itemClasses = cn(
  "relative box-border flex min-h-(--glowyx-bottom-nav-height,--spacing(14)) w-full min-w-0 cursor-(--glowyx-cursor-action,pointer) select-none flex-col items-center justify-center gap-0.5 px-1 py-1 text-center font-medium text-muted-foreground text-xs/4 no-underline [-webkit-tap-highlight-color:transparent]",
  inLine,
  "transition-colors duration-150 motion-reduce:transition-none hover:text-foreground aria-[current]:font-semibold aria-[current]:text-foreground",
  "rounded-md focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-inset focus-visible:ring-ring",
  "[&_svg:not([class*='size-'])]:size-5.5 [&_svg]:pointer-events-none [&_svg]:shrink-0",
);

export interface BottomNavItemOwnProps {
  /** Its name, short enough for one line. Read out also where it isn't shown. */
  label: string;
  /** Its icon, hidden from screen readers. */
  icon: ReactNode;
  /** The icon while it is the current one, such as the filled one. Default: `icon`. */
  currentIcon?: ReactNode | undefined;
  /** Its address. Without one it is a button, and needs a `value`. */
  href?: string | undefined;
  /** What it is known by in the bar's `value`, in an app without addresses. */
  value?: string | undefined;
  /** Whether it is the current one. It wins over the bar's `path` and `value`. */
  current?: boolean | undefined;
  /**
   * Which pages it is current on: "prefix" takes those under its address too, "exact" only itself.
   * Default "prefix".
   */
  match?: "exact" | "prefix" | undefined;
  /** A count, written up to 99+, or `true` for a dot. 0 and `null` show nothing. */
  badge?: number | boolean | null | undefined;
  /** What a screen reader reads for the badge. Default: "4 new", or "new" for a dot. */
  badgeLabel?: string | undefined;
}
export type BottomNavItemProps = BottomNavItemOwnProps &
  Omit<PartProps<"a">, keyof BottomNavItemOwnProps | "children">;

/** One place of the app: a link with an `href`, or a button with a `value`. */
export const BottomNavItem = forwardRef<HTMLElement, BottomNavItemProps>(function BottomNavItem(
  { label, icon, currentIcon, href, value, current, match, badge, badgeLabel, onClick, ...props },
  ref,
) {
  const nav = useNav("A BottomNavItem");
  const isLink = href !== undefined;
  const { isCurrent, mark } = useCurrentLink(nav.links, {
    href,
    match,
    current: current ?? (isLink ? undefined : value !== undefined && value === nav.value),
  });
  const hasLabel = nav.showLabels === "always" || (nav.showLabels === "current" && isCurrent);
  const count = typeof badge === "number" && badge > 0 ? badge : undefined;
  const hasBadge = badge === true || count !== undefined;

  const press = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    // With one of these keys the browser opens the link elsewhere.
    if (
      event.defaultPrevented ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    if (!isLink && !isCurrent) {
      if (value !== undefined) nav.select(value);
      return;
    }
    // From a page under it, the link leads back to its own.
    const isThere =
      !isLink || nav.links.path == null || isCurrentPath(href, nav.links.path, "exact");
    if (isCurrent && isThere) nav.reselect(event);
  };

  const item = usePart(
    // One of the two; the props that both take are the same.
    (isLink ? "a" : "button") as "a",
    "bottom-nav-item",
    itemClasses,
    {
      ...props,
      ...(isLink ? { href } : {}),
      onClick: press,
      children: (
        <>
          <span
            data-slot="bottom-nav-icon"
            className="relative inline-flex h-7 w-14 max-w-full shrink-0 items-center justify-center"
          >
            <span
              ref={mark}
              aria-hidden="true"
              data-slot="bottom-nav-mark"
              className="pointer-events-none absolute inset-0 -z-1 rounded-(--glowyx-radius-control,calc(var(--radius)*4)) bg-primary/14 opacity-0 forced-colors:border-2 forced-colors:border-[Highlight] [[aria-current]_&]:opacity-100"
            />
            <span aria-hidden="true" data-slot="bottom-nav-glyph" className="inline-flex">
              {isCurrent ? (currentIcon ?? icon) : icon}
            </span>
            {hasBadge &&
              (count === undefined ? (
                <span
                  aria-hidden="true"
                  data-slot="bottom-nav-dot"
                  className="absolute start-[calc(50%+0.375rem)] top-0.5 size-2.5 rounded-full border-2 border-background bg-primary forced-colors:bg-[CanvasText]"
                />
              ) : (
                <Badge
                  aria-hidden="true"
                  data-slot="bottom-nav-badge"
                  className="absolute start-[calc(50%+0.125rem)] -top-0.5 h-4 min-w-4 justify-center px-1 py-0 text-[0.625rem]/4"
                >
                  {count > 99 ? "99+" : count}
                </Badge>
              ))}
          </span>
          <span
            data-slot="bottom-nav-label"
            // A longer name, or large text, takes a second line, and the bar grows with it.
            className={hasLabel ? "line-clamp-3 max-w-full hyphens-auto wrap-anywhere" : "sr-only"}
          >
            {label}
          </span>
          {hasBadge && (
            <span data-slot="bottom-nav-badge-name" className="sr-only">
              , {badgeLabel ?? (count === undefined ? "new" : `${count} new`)}
            </span>
          )}
        </>
      ),
    },
    ref,
    {
      "aria-current": isCurrent ? (isLink ? "page" : "true") : undefined,
      ...(isLink ? {} : { type: "button" }),
    },
  );
  return (
    <li data-slot="bottom-nav-place" className={place}>
      {item}
    </li>
  );
});

export interface BottomNavActionOwnProps {
  /** Its name, such as "New entry". It isn't shown. */
  label: string;
  /** Default: a plus. */
  icon?: ReactNode | undefined;
}
export type BottomNavActionProps = BottomNavActionOwnProps & Omit<PartProps<"button">, "children">;

/** A raised round button among the items, for the one thing people do most, such as writing an entry. */
export const BottomNavAction = forwardRef<HTMLElement, BottomNavActionProps>(
  function BottomNavAction({ label, icon, ...props }, ref) {
    useNav("A BottomNavAction");
    const button = usePart(
      "button",
      "bottom-nav-action",
      cn(
        "relative -mt-4 box-content flex size-12 shrink-0 cursor-(--glowyx-cursor-action,pointer) items-center justify-center self-center rounded-full border-4 border-background bg-(--glowyx-bottom-nav-action-fill,--theme(--color-primary)) bg-clip-padding text-primary-foreground no-underline",
        "in-data-[variant=floating]:border-popover [@media(orientation:landscape)_and_(max-height:28rem)]:mt-0 [@media(orientation:landscape)_and_(max-height:28rem)]:size-10",
        "drop-shadow-[0_4px_10px_color-mix(in_oklab,var(--glow-1,transparent)_35%,transparent)]",
        "transition-[filter] duration-150 motion-reduce:transition-none hover:brightness-110 disabled:cursor-(--glowyx-cursor-disabled,not-allowed) disabled:opacity-50 forced-colors:disabled:text-[GrayText]",
        "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
        "[&_svg:not([class*='size-'])]:size-6 [&_svg]:pointer-events-none [&_svg]:shrink-0",
      ),
      {
        ...props,
        children: (
          <span aria-hidden="true" data-slot="bottom-nav-action-icon" className="inline-flex">
            {icon ?? <PlusIcon />}
          </span>
        ),
      },
      ref,
      { type: "button", "aria-label": label },
    );
    return (
      <li data-slot="bottom-nav-place" className={place}>
        {button}
      </li>
    );
  },
);
