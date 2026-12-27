"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { NavigationMenu as BaseNavigationMenu } from "@base-ui/react/navigation-menu";
import { cn } from "cn";
import { ChevronDownIcon } from "lucide-react";
import {
  Children,
  type ComponentPropsWithoutRef,
  createContext,
  Fragment,
  forwardRef,
  isValidElement,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefCallback,
  type RefObject,
  useCallback,
  useContext,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  type CurrentLinks,
  type LinkPlace,
  useCurrentLink,
  useCurrentLinks,
} from "../../hooks/use-current-link.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useOverflowItems } from "../../hooks/use-overflow-items.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { useThemeScope } from "../../hooks/use-theme-scope.js";
import { changeDetails } from "../../lib/change-details.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { navItemClasses } from "../../lib/nav-item-classes.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { withoutScript } from "../../lib/script-address.js";
import { focusTarget } from "../../lib/skip-link-target.js";
import { isFocusable } from "../../lib/tabbable.js";
import { typeOf, unwrapElement } from "../../lib/unwrap-element.js";

/** What `onValueChange` hears beside the value: a `reason`, the event, and `cancel()`. */
export type NavigationMenuChangeDetails = BaseNavigationMenu.Root.ChangeEventDetails;

export interface NavigationMenuOwnProps {
  /** The name of the landmark, such as "Main". Screen readers list it beside the page's others. */
  label: string;
  /** The value of the item whose panel is open, or `null`, when you hold that state yourself. */
  value?: string | null | undefined;
  /** The value of the item whose panel is open at first. */
  defaultValue?: string | null | undefined;
  /** Called when a panel opens or closes. `details.cancel()` leaves things as they are. */
  onValueChange?:
    | ((value: string | null, details: NavigationMenuChangeDetails) => void)
    | undefined;
  /**
   * The address of the page people are on, such as "/docs/start". Each link finds out from it whether
   * it is the current one, and the trigger whose panel holds that link is marked too.
   */
  path?: string | null | undefined;
  /**
   * How a word of the bar answers the pointer: "soft" gets a fill, "line" a line below it, "plain"
   * darker text only. Default "soft".
   */
  variant?: "soft" | "line" | "plain" | undefined;
  /** The least height of a word: 32, 36 or 40px, and 44px under a finger. Default "md". */
  size?: "sm" | "md" | "lg" | undefined;
  /** Where a panel stands under its trigger. It keeps clear of the window's edges. Default "start". */
  align?: "start" | "center" | "end" | undefined;
  /** "hover" opens a panel for a mouse that rests on its trigger, "click" only when it is pressed. Default "hover". */
  openOn?: "hover" | "click" | undefined;
  /**
   * "shared" is one panel that glides from trigger to trigger and changes its size, "own" is one for
   * each, which is there at once. Default "shared".
   */
  panel?: "own" | "shared" | undefined;
  /** How long the mouse rests on a trigger before its panel opens, in ms. Default 80. */
  delay?: number | undefined;
  /** How long a panel stays that the mouse has left, in ms. Default 200. */
  closeDelay?: number | undefined;
  /** The gap between a trigger and its panel, in px. Default 8. */
  sideOffset?: number | undefined;
  /** What the word says that opens the items without room. Default "More". */
  moreLabel?: ReactNode | undefined;
}
export type NavigationMenuProps = NavigationMenuOwnProps &
  Omit<BaseNavigationMenu.Root.Props, keyof NavigationMenuOwnProps | "orientation" | "actionsRef"> &
  Pick<BaseNavigationMenu.Portal.Props, "container">;

/** How far a panel goes: as far as it needs, along the bar, or across the window. */
type Reach = "content" | "bar" | "screen";

interface Bar {
  variant: "soft" | "line" | "plain";
  size: "sm" | "md" | "lg";
  panel: "own" | "shared";
  moreLabel: ReactNode;
  links: CurrentLinks;
  /** The value of the item whose panel is open. */
  open: string | null;
  /** An item says whether it is in the bar or has no room there. Returns how it takes that back. */
  settle: (value: string, place: "bar" | "away") => () => void;
  /** A panel says that it goes further than it needs. */
  widen: (value: string, reach: Reach) => () => void;
  /** A trigger tells which pointer is on it. */
  meet: (pointerType: string) => void;
  mayHover: () => boolean;
  /** Lets the panel stay when it is the pointer alone that has opened it, and says whether it was. */
  pin: () => boolean;
  /** What a link does beside going to its page: it closes the panel. */
  follow: (event: MouseEvent<HTMLElement>) => void;
  popup: RefObject<HTMLElement | null>;
}
const BarContext = createContext<Bar | null>(null);

function useBar(part: string): Bar {
  const bar = useContext(BarContext);
  if (!bar) throw new Error(`${part} goes inside a <NavigationMenu>.`);
  return bar;
}

/** Where a part is drawn: in the bar, there but out of sight, in a panel, or in the panel of More. */
interface Place {
  in: "bar" | "away" | "panel" | "more";
  /** For the item, which is measured. */
  ref?: RefCallback<HTMLElement> | undefined;
}
const PlaceContext = createContext<Place>({ in: "bar" });
const inPanel: Place = { in: "panel" };
const inMore: Place = { in: "more" };

interface Item {
  value: string;
  /** Whether the current page is in its panel. */
  holds: boolean;
  /** A link of its panel is the current one. Returns how it takes that back. */
  hold: () => () => void;
}
const ItemContext = createContext<Item | null>(null);

function useItem(part: string): Item {
  const item = useContext(ItemContext);
  if (!item) throw new Error(`${part} goes inside a <NavigationMenuItem>.`);
  return item;
}

/** The value of the item that holds what has no room. */
const MORE = "more";

type Written = ReactElement<{ href?: string; children?: ReactNode }>;

/** The links written into some children, however deep: a server draws them before any can speak. */
const linksIn = (children: ReactNode): Written[] =>
  Children.toArray(children).flatMap((child) => {
    const element = unwrapElement(child);
    if (!isValidElement<Written["props"]>(element)) return [];
    return typeof element.props.href === "string" ? [element] : linksIn(element.props.children);
  });

/** The children, out of their fragments. */
const flatten = (children: ReactNode): ReactNode[] =>
  Children.toArray(children).flatMap((child) => {
    const element = unwrapElement(child);
    return isValidElement<{ children?: ReactNode }>(element) && element.type === Fragment
      ? flatten(element.props.children)
      : [child];
  });

/** Whether a press on a link leaves this page where it is: in a new tab, or as a download. */
function opensElsewhere(event: MouseEvent, link: Element): boolean {
  const target = link.getAttribute("target");
  return (
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    (target !== null && target !== "" && target !== "_self") ||
    link.hasAttribute("download")
  );
}

/** Where a link leads that goes to a place on this page. */
function placeOf(link: Element): HTMLElement | null {
  const { origin, pathname, search } = link.ownerDocument.location;
  const to = link as HTMLAnchorElement;
  if (!to.hash || to.origin !== origin || to.pathname !== pathname || to.search !== search) {
    return null;
  }
  let id = to.hash.slice(1);
  try {
    id = decodeURIComponent(id);
  } catch {
    // Not everything in an address is written in its code, "#50%" for instance.
  }
  return link.ownerDocument.getElementById(id);
}

/** Whether it stays where it is while the page scrolls, as in a sticky header. */
function staysPut(element: Element | null): boolean {
  for (let at = element; at; at = at.parentElement) {
    if (/fixed|sticky/.test(getComputedStyle(at).position)) return true;
  }
  return false;
}

/** What a wide panel stands under: the header around the menu, along its row or across the window. */
function boxUnder(menu: HTMLElement, reach: Reach) {
  const header = menu.closest("header") ?? menu;
  const { top, bottom, height } = header.getBoundingClientRect();
  // Without the scrollbar, which 100vw would count.
  let [left, right] = [0, menu.ownerDocument.documentElement.clientWidth];
  if (reach === "bar") {
    const row = (menu.closest("[data-slot=navbar-row]") ?? header).getBoundingClientRect();
    left = Math.max(left + EDGE, row.left);
    right = Math.min(right - EDGE, row.right);
  }
  return { x: left, y: top, top, bottom, left, right, height, width: right - left };
}

/**
 * What the parts say of themselves, by the value of their item. `say` returns how they take it back.
 */
function useSaid<T>() {
  const [said, setSaid] = useState<ReadonlyMap<string, T>>(() => new Map());
  const say = useCallback((item: string, what: T) => {
    setSaid((now) => new Map(now).set(item, what));
    return () =>
      setSaid((now) => {
        const rest = new Map(now);
        rest.delete(item);
        return rest;
      });
  }, []);
  return [said, say] as const;
}

/** The least room between a panel and the edges of the window, in px. */
const EDGE = 16;

const popupLook = cn(
  popupClasses.surface,
  "box-border h-(--popup-height) w-(--popup-width) rounded-(--glowyx-radius-popup,--theme(--radius-xl)) p-0",
);
const glide = "duration-200 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none";

/**
 * The navigation of a website: a row of links, some of which open a panel with more links. Put a
 * `NavigationMenuList` with `NavigationMenuItem`s in it.
 */
export const NavigationMenu = forwardRef<HTMLElement, NavigationMenuProps>(function NavigationMenu(
  {
    label,
    value: valueProp,
    defaultValue = null,
    onValueChange,
    path,
    variant = "soft",
    size = "md",
    align = "start",
    openOn = "hover",
    panel = "shared",
    delay = 80,
    closeDelay = 200,
    sideOffset = 8,
    moreLabel = "More",
    container,
    className,
    children,
    ...props
  },
  forwardedRef,
) {
  const links = useCurrentLinks(path, path ? linksIn(children) : null);
  const [own, setOwn] = useState(defaultValue);
  const value = valueProp === undefined ? own : valueProp;

  const [places, settle] = useSaid<"bar" | "away">();
  const [reaches, widen] = useSaid<Reach>();
  // An item without room has its links under More. One that isn't there would leave an empty panel.
  const place = value === null ? undefined : places.get(value);
  const open = place === "bar" ? value : place === "away" ? MORE : null;
  // A panel that closes stays where it is until it is gone.
  const [reach, setReach] = useState<Reach>("content");
  const next = open === null ? reach : (reaches.get(open) ?? "content");
  if (next !== reach) setReach(next);

  /** What the last pointer on a trigger was, and whether it alone has opened the panel. */
  const pointer = useRef("mouse");
  const hovered = useRef(false);
  const mayHover = useStableCallback(() => openOn === "hover" && pointer.current === "mouse");
  const meet = useCallback((type: string) => {
    pointer.current = type;
  }, []);
  const pin = useCallback(() => {
    const wasHovered = hovered.current;
    hovered.current = false;
    return wasHovered;
  }, []);
  const change = (next: string | null, details: NavigationMenuChangeDetails) => {
    const byHover = details.reason === "trigger-hover";
    // What was opened with a press or a key stays when the mouse goes.
    if (byHover && !(next === null ? hovered.current : mayHover())) return details.cancel();
    onValueChange?.(next, details);
    if (details.isCanceled) return;
    hovered.current = byHover;
    setOwn(next);
  };
  const follow = useStableCallback((event: MouseEvent<HTMLElement>) => {
    const link = (event.target as Element).closest("a[href]");
    if (!link || opensElsewhere(event, link)) return;
    if (value !== null) change(null, changeDetails("link-press", event.nativeEvent));
    // Else the focus would stay on the trigger, and the next Tab go through the header again. Later,
    // as Firefox takes away on its way to the place what gets the focus there before it.
    const target = placeOf(link);
    if (target) setTimeout(focusTarget, 0, target);
  });

  const root = useRef<HTMLElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  // In a header that stays, a panel that is placed on the page would tremble while that scrolls.
  const [isFixed, setFixed] = useState(false);
  useIsomorphicLayoutEffect(() => {
    if (open !== null) setFixed(staysPut(root.current));
  }, [open]);

  const under = useMemo(
    () => ({
      getBoundingClientRect: () => boxUnder(root.current as HTMLElement, reach),
      get contextElement() {
        return root.current as HTMLElement;
      },
    }),
    [reach],
  );

  const bar = useMemo<Bar>(
    () => ({
      links,
      open,
      settle,
      widen,
      meet,
      mayHover,
      pin,
      follow,
      popup: popup as RefObject<HTMLElement>,
      variant,
      size,
      panel,
      moreLabel,
    }),
    [links, open, settle, widen, meet, mayHover, pin, follow, variant, size, panel, moreLabel],
  );
  const shared = panel === "shared";
  const isWide = reach !== "content";
  const isAcross = reach === "screen";
  return (
    <BarContext.Provider value={bar}>
      <BaseNavigationMenu.Root
        ref={useMergedRefs<HTMLElement>(root, forwardedRef)}
        data-slot="navigation-menu"
        data-variant={variant}
        data-size={size}
        aria-label={label}
        value={open}
        onValueChange={change}
        delay={delay}
        closeDelay={closeDelay}
        {...props}
        className={mergeClassName(
          // With something hidden it takes all the room, or it would never learn that there is more.
          // The middle of a Navbar is only as wide as what is in it.
          "min-w-0 max-w-full text-foreground has-[>ul>[data-more]]:grow [[data-align=center]>&]:has-[>ul>[data-more]]:w-screen",
          className,
        )}
      >
        {children}
        <BaseNavigationMenu.Portal keepMounted container={container} className={useThemeScope()}>
          <BaseNavigationMenu.Positioner
            data-slot="navigation-menu-positioner"
            anchor={isWide ? under : undefined}
            align={isWide ? "center" : align}
            sideOffset={isAcross ? 0 : sideOffset}
            collisionPadding={isAcross ? 0 : EDGE}
            positionMethod={isFixed ? "fixed" : "absolute"}
            className={cn(
              popupClasses.positioner,
              "h-(--positioner-height) w-(--positioner-width)",
              !isWide && "max-w-(--available-width)",
              // Base UI places it by left and right. Only these glide, as the page may scroll.
              shared && ["transition-[left,right] data-instant:transition-none", glide],
            )}
          >
            {/* Base UI makes it a second landmark, one without a name. */}
            <BaseNavigationMenu.Popup
              ref={popup}
              render={<div />}
              data-slot="navigation-menu-popup"
              className={cn(
                popupLook,
                shared && ["transition-[opacity,scale,width,height]", glide],
                isWide && "max-w-none",
                isAcross &&
                  "rounded-none border-x-0 border-t-0 data-ending-style:scale-100 data-starting-style:scale-100",
              )}
            >
              <Viewport under={isWide ? under : null} open={open} />
            </BaseNavigationMenu.Popup>
          </BaseNavigationMenu.Positioner>
        </BaseNavigationMenu.Portal>
      </BaseNavigationMenu.Root>
    </BarContext.Provider>
  );
});

/**
 * Holds the panels, and tells a wide one how wide it is. As a part of its own it does so before Base UI
 * measures the panel: the effects of what is inside come first.
 */
function Viewport({
  under,
  open,
}: {
  under: { getBoundingClientRect: () => { width: number } } | null;
  open: string | null;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useIsomorphicLayoutEffect(() => {
    if (!under || open === null) return;
    const fit = () =>
      ref.current?.style.setProperty(
        "--glowyx-navigation-menu-width",
        `${under.getBoundingClientRect().width}px`,
      );
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [under, open]);
  return (
    <BaseNavigationMenu.Viewport
      ref={ref}
      data-slot="navigation-menu-viewport"
      className="relative size-full overflow-clip rounded-[inherit]"
    />
  );
}

export type NavigationMenuListProps = BaseNavigationMenu.List.Props;

/**
 * The row, for `NavigationMenuItem`s. Those that don't fit go into a panel of their own at its end,
 * named "More".
 */
export const NavigationMenuList = forwardRef<HTMLUListElement, NavigationMenuListProps>(
  function NavigationMenuList({ className, children, ...props }, forwardedRef) {
    const { moreLabel, follow } = useBar("NavigationMenuList");
    const items = flatten(children);
    const { ref, itemRef, moreRef, hidden } = useOverflowItems({ count: items.length });
    return (
      <BaseNavigationMenu.List
        ref={useMergedRefs<HTMLUListElement>(ref, forwardedRef)}
        data-slot="navigation-menu-list"
        className={mergeClassName(
          // Clipped for as long as nobody knows what fits, and without a script in several rows.
          "m-0 flex min-w-0 list-none items-center gap-1 overflow-clip p-0 noscript:flex-wrap print:flex-wrap [[data-align=center]>nav>&]:justify-center",
          className,
        )}
        // Here for all links, those in the panels too: to React they are inside of it. On the menu it
        // would hear each of those twice, once more from the place that Base UI has put them in.
        {...mergeProps<"ul">({ onClick: follow }, props as ComponentPropsWithoutRef<"ul">)}
      >
        {items.map((item, index) => (
          <PlaceContext.Provider
            // biome-ignore lint/suspicious/noArrayIndexKey: toArray gave each item its own key, inside
            key={index}
            value={{ in: hidden.has(index) ? "away" : "bar", ref: itemRef(index) }}
          >
            {item}
          </PlaceContext.Provider>
        ))}
        {hidden.size > 0 && (
          <PlaceContext.Provider value={{ in: "bar", ref: moreRef }}>
            <NavigationMenuItem value={MORE} data-more="" className="print:hidden">
              <NavigationMenuTrigger>{moreLabel}</NavigationMenuTrigger>
              <NavigationMenuContent className="w-72">
                <PlaceContext.Provider value={inMore}>
                  <ul data-slot="navigation-menu-panel-list" className={cn(listClasses, "gap-0")}>
                    {[...hidden].map((index) => items[index])}
                  </ul>
                </PlaceContext.Provider>
              </NavigationMenuContent>
            </NavigationMenuItem>
          </PlaceContext.Provider>
        )}
      </BaseNavigationMenu.List>
    );
  },
);

export interface NavigationMenuItemOwnProps {
  /** What the menu's `value` calls it. Default: an id of its own. */
  value?: string | undefined;
}
export type NavigationMenuItemProps = NavigationMenuItemOwnProps &
  Omit<BaseNavigationMenu.Item.Props, "value">;

/** One item: a `NavigationMenuLink`, or a `NavigationMenuTrigger` with a `NavigationMenuContent`. */
export const NavigationMenuItem = forwardRef<HTMLLIElement, NavigationMenuItemProps>(
  function NavigationMenuItem(props, ref) {
    return useContext(PlaceContext).in === "more" ? (
      <MoreItem>{props.children}</MoreItem>
    ) : (
      <BarItem {...props} ref={ref} />
    );
  },
);

const BarItem = forwardRef<HTMLLIElement, NavigationMenuItemProps>(function BarItem(
  { value: valueProp, className, children, ...props },
  forwardedRef,
) {
  const { links, settle } = useBar("NavigationMenuItem");
  const place = useContext(PlaceContext);
  const where = place.in === "away" ? "away" : "bar";
  const id = useId();
  const value = valueProp ?? id;
  useIsomorphicLayoutEffect(() => settle(value, where), [settle, value, where]);

  const [held, setHeld] = useState(0);
  const hold = useCallback(() => {
    setHeld((now) => now + 1);
    return () => setHeld((now) => now - 1);
  }, []);
  const { winner, guess } = links;
  const holds =
    held > 0 ||
    (winner === null &&
      guess !== undefined &&
      linksIn(children).some((link) => link.props.href === guess));
  const item = useMemo<Item>(() => ({ value, holds, hold }), [value, holds, hold]);
  return (
    <ItemContext.Provider value={item}>
      <BaseNavigationMenu.Item
        ref={useMergedRefs<HTMLLIElement>(place.ref, forwardedRef)}
        value={value}
        data-slot="navigation-menu-item"
        // On paper there is no More to open, so every word is there.
        className={mergeClassName(
          "flex shrink-0 list-none print:static! print:visible!",
          className,
        )}
        {...props}
      >
        {children}
      </BaseNavigationMenu.Item>
    </ItemContext.Provider>
  );
});

/** The id of the heading of a group under More. */
const HeadingContext = createContext<string | undefined>(undefined);

/** Under More an item with a panel is a heading with its links, and one with a link is that link. */
function MoreItem({ children }: { children?: ReactNode }) {
  return (
    <HeadingContext.Provider value={useId()}>
      <li
        data-slot="navigation-menu-more-item"
        // What follows a group is set apart from it, or it would look like the last link in there.
        className="min-w-0 list-none border-border [li:has(>p)+&]:mt-2 [li:has(>p)+&]:border-t [li:has(>p)+&]:pt-2"
      >
        {children}
      </li>
    </HeadingContext.Provider>
  );
}

const wordInsets = { sm: "inset-x-2.5", md: "inset-x-3", lg: "inset-x-3.5" };

const wordClasses = ({ variant, size }: Bar) =>
  cn(
    navItemClasses({ variant: "plain", size }),
    "w-auto shrink-0 whitespace-nowrap font-medium [&[aria-current]:not([aria-current=false])]:font-medium",
    "data-active:text-foreground data-popup-open:text-foreground",
    variant === "soft" &&
      "[:where(&:not(:disabled,[data-disabled]))]:hover:bg-muted data-popup-open:bg-muted",
    variant === "line" &&
      "after:absolute after:bottom-0 after:h-0.5 after:origin-left after:scale-x-0 after:rounded-full after:bg-input after:transition-[scale] after:duration-150 rtl:after:origin-right motion-reduce:after:transition-none [:where(&:not(:disabled,[data-disabled]))]:hover:after:scale-x-100 data-popup-open:after:scale-x-100",
    variant === "line" &&
      { sm: "after:inset-x-2.5", md: "after:inset-x-3", lg: "after:inset-x-3.5" }[size],
    // Drawn inside, as the row cuts off what is outside of it.
    "forced-colors:focus-visible:-outline-offset-2 forced-colors:data-popup-open:outline-1 forced-colors:data-popup-open:-outline-offset-1",
    // The current one has a ::before in forced colours, and in the row it would push the word aside.
    "forced-colors:before:absolute",
  );

/** The short line under the current word. It is always there, so that it can glide to the next one. */
const Mark = forwardRef<HTMLSpanElement, { of: Bar; className?: string }>(function Mark(
  { of: { variant, size }, className },
  ref,
) {
  return (
    <span
      ref={ref}
      aria-hidden="true"
      data-slot="navigation-menu-mark"
      className={cn(
        "pointer-events-none absolute z-1 h-0.5 rounded-full bg-(--glowyx-navigation-menu-fill,--theme(--color-primary)) opacity-0 shadow-[0_0_8px_color-mix(in_oklab,var(--glow-1,transparent)_calc(var(--glow-dark,0)*80%),transparent)] [[data-active]>&]:opacity-100",
        // The current link is drawn as a selection there. A trigger that holds it isn't.
        "forced-colors:bg-[Highlight] forced-colors:[[data-active][aria-current]>&]:opacity-0",
        variant === "line" ? "bottom-0" : "bottom-0.5",
        wordInsets[size],
        className,
      )}
    />
  );
});

export type NavigationMenuTriggerProps = BaseNavigationMenu.Trigger.Props;

/** The word that opens the panel beside it. It has an arrow, which turns while the panel is open. */
export const NavigationMenuTrigger = forwardRef<HTMLButtonElement, NavigationMenuTriggerProps>(
  function NavigationMenuTrigger(props, ref) {
    const heading = useContext(HeadingContext);
    return useContext(PlaceContext).in === "more" ? (
      <p
        id={heading}
        data-slot="navigation-menu-group-label"
        className={cn(popupClasses.groupLabel, "m-0 px-3 pt-2 pb-1")}
      >
        {props["aria-label"] ?? props.children}
      </p>
    ) : (
      <BarTrigger {...props} ref={ref} />
    );
  },
);

const BarTrigger = forwardRef<HTMLButtonElement, NavigationMenuTriggerProps>(function BarTrigger(
  { className, children, ...props },
  ref,
) {
  const bar = useBar("NavigationMenuTrigger");
  const { value, holds } = useItem("NavigationMenuTrigger");
  const { meet, mayHover, pin, popup } = bar;
  const isOpen = bar.open === value;

  const mark = useRef<HTMLSpanElement>(null);
  const still = useReducedMotion();
  const { winner, moveTo } = bar.links;
  const hasWon = holds && winner !== null;
  useIsomorphicLayoutEffect(() => {
    if (hasWon && mark.current) moveTo(mark.current, still);
  }, [hasWon, moveTo, still]);

  type Handled<E> = E & { preventBaseUIHandler: () => void };
  const onMouse = (event: Handled<MouseEvent>) => {
    if (!mayHover()) event.preventBaseUIHandler();
  };
  const onPointer = (event: PointerEvent) => meet(event.pointerType);
  const ours = {
    onPointerEnter: onPointer,
    onPointerDown: onPointer,
    onMouseEnter: onMouse,
    onMouseMove: onMouse,
    onClick(event: Handled<MouseEvent>) {
      // It is open already, and the press came a moment late: now it stays.
      if (isOpen && pin()) event.preventBaseUIHandler();
    },
    onKeyDown(event: Handled<KeyboardEvent>) {
      if (event.key !== "ArrowDown") return;
      const isOther = event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;
      if (isOther) return event.preventBaseUIHandler();
      if (!isOpen) return;
      const inside = popup.current?.querySelectorAll<HTMLElement>(
        "a[href],button,input,select,textarea,[tabindex]",
      );
      const first = [...(inside ?? [])].find(isFocusable);
      if (!first) return;
      event.preventDefault();
      event.preventBaseUIHandler();
      first.focus();
    },
  };
  return (
    <BaseNavigationMenu.Trigger
      ref={ref}
      data-slot="navigation-menu-trigger"
      data-active={holds ? "" : undefined}
      {...mergeProps<"button">(ours as object, props as ComponentPropsWithoutRef<"button">)}
      className={mergeClassName([wordClasses(bar), "gap-1 pe-2"], className)}
    >
      {children}
      <ChevronDownIcon
        aria-hidden="true"
        data-slot="navigation-menu-arrow"
        className="size-4 transition-[rotate] duration-150 motion-reduce:transition-none [[data-popup-open]>&]:rotate-180"
      />
      <Mark ref={mark} of={bar} className="end-7" />
    </BaseNavigationMenu.Trigger>
  );
});

const listClasses =
  "m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(14rem,100%),1fr))] gap-1 p-2";

const isPanelLink = (node: ReactNode) =>
  isValidElement(node) &&
  ([NavigationMenuPanelLink, NavigationMenuLink] as unknown[]).includes(typeOf(node));

/** Puts links that follow each other into a list. What else is there stands between the lists. */
function PanelParts({
  children,
  labelledBy,
}: {
  children: ReactNode;
  labelledBy?: string | undefined;
}) {
  const parts: ReactNode[] = [];
  let links: ReactNode[] = [];
  const end = () => {
    if (links.length === 0) return;
    parts.push(
      <ul
        key={`list-${parts.length}`}
        data-slot="navigation-menu-panel-list"
        aria-labelledby={labelledBy}
        className={cn(listClasses, labelledBy && "gap-0 p-0")}
      >
        {links}
      </ul>,
    );
    links = [];
  };
  for (const child of flatten(children)) {
    const element = unwrapElement(child);
    if (isPanelLink(element)) {
      links.push(
        <li
          key={links.length}
          data-slot="navigation-menu-panel-item"
          className="flex min-w-0 list-none"
        >
          {child}
        </li>,
      );
    } else {
      end();
      parts.push(child);
    }
  }
  end();
  return <>{parts}</>;
}

const widths = { 1: "w-80", 2: "w-136", 3: "w-192" };

export interface NavigationMenuContentOwnProps {
  /** How many links stand beside each other, as long as there is room. Default 1. */
  columns?: 1 | 2 | 3 | undefined;
  /**
   * How wide the panel is: "content" is as wide as its columns and stands under its trigger, "bar" as
   * wide as the header around the menu, and "screen" goes from one edge of the window to the other.
   * Both of these stand under the header. Default "content".
   */
  width?: "content" | "bar" | "screen" | undefined;
}
export type NavigationMenuContentProps = NavigationMenuContentOwnProps &
  Omit<BaseNavigationMenu.Content.Props, "keepMounted">;

/**
 * The panel of an item. `NavigationMenuPanelLink`s in it become a list; anything else goes from edge
 * to edge and brings its own padding.
 */
export const NavigationMenuContent = forwardRef<HTMLDivElement, NavigationMenuContentProps>(
  function NavigationMenuContent(props, ref) {
    const heading = useContext(HeadingContext);
    const place = useContext(PlaceContext).in;
    if (place === "away") return null;
    if (place === "more") return <PanelParts labelledBy={heading}>{props.children}</PanelParts>;
    return <Panel {...props} ref={ref} />;
  },
);

const reachWidths = {
  content: "max-w-[calc(var(--available-width)-2px)]",
  // Its lines at the sides are of the panel, which is as wide as the bar.
  bar: "w-[calc(var(--glowyx-navigation-menu-width)-2px)] max-w-none",
  screen: "w-(--glowyx-navigation-menu-width) max-w-none",
};

const Panel = forwardRef<HTMLDivElement, NavigationMenuContentProps>(function Panel(
  { columns = 1, width = "content", className, children, ...props },
  ref,
) {
  const { panel, widen } = useBar("NavigationMenuContent");
  const { value } = useItem("NavigationMenuContent");
  useIsomorphicLayoutEffect(
    () => (width === "content" ? undefined : widen(value, width)),
    [widen, value, width],
  );
  return (
    <BaseNavigationMenu.Content
      ref={ref}
      // The links are in the page from the start, for search engines and to find the current one.
      keepMounted
      data-slot="navigation-menu-content"
      className={mergeClassName(
        cn(
          "box-border max-h-[calc(var(--available-height)-2px)] overflow-y-auto overscroll-contain scroll-py-2 text-start [scrollbar-color:var(--input)_transparent]",
          widths[columns],
          reachWidths[width],
          "transition-opacity duration-150 data-ending-style:opacity-0 motion-reduce:transition-none",
          panel === "own"
            ? // The next one has taken its place, and is there at once.
              "[[data-slot=navigation-menu-popup]:not([data-ending-style])_&]:data-ending-style:hidden"
            : // It slides the way that Base UI has measured, in left and right.
              [
                "transition-[opacity,translate]",
                glide,
                "data-activation-direction:data-starting-style:opacity-0",
                "data-[activation-direction=left]:data-ending-style:translate-x-12 data-[activation-direction=left]:data-starting-style:-translate-x-12",
                "data-[activation-direction=right]:data-ending-style:-translate-x-12 data-[activation-direction=right]:data-starting-style:translate-x-12",
              ],
        ),
        className,
      )}
      {...props}
    >
      <PlaceContext.Provider value={inPanel}>
        <PanelParts>{children}</PanelParts>
      </PlaceContext.Provider>
    </BaseNavigationMenu.Content>
  );
});

export interface NavigationMenuLinkOwnProps {
  /** Whether it is the current page. It wins over the menu's `path`. */
  current?: boolean | undefined;
  /**
   * Which pages it is current on: "prefix" takes those under its address too, "exact" only itself.
   * Default "prefix".
   */
  match?: "exact" | "prefix" | undefined;
}
export type NavigationMenuLinkProps = NavigationMenuLinkOwnProps &
  Omit<BaseNavigationMenu.Link.Props, "active" | "closeOnClick">;

/** A link in the bar. Pass `render` to use your router's link, and `href` beside it. */
export const NavigationMenuLink = forwardRef<HTMLAnchorElement, NavigationMenuLinkProps>(
  function NavigationMenuLink({ children, ...props }, ref) {
    const place = useContext(PlaceContext).in;
    // In a panel it is a row like the others.
    return place === "bar" || place === "away" ? (
      <BarLink {...props} isAway={place === "away"} ref={ref}>
        {children}
      </BarLink>
    ) : (
      <NavigationMenuPanelLink {...props} title={children} ref={ref} />
    );
  },
);

const BarLink = forwardRef<HTMLAnchorElement, NavigationMenuLinkProps & { isAway: boolean }>(
  function BarLink({ isAway, current, match, className, children, ...props }, ref) {
    const bar = useBar("NavigationMenuLink");
    // Without room, the one under More is it.
    const place: LinkPlace = isAway ? { current: false } : { href: props.href, current, match };
    const { isCurrent, mark } = useCurrentLink(bar.links, place);
    return (
      <BaseNavigationMenu.Link
        ref={ref}
        data-slot="navigation-menu-link"
        active={isCurrent}
        className={mergeClassName(wordClasses(bar), className)}
        {...withoutScript(props)}
      >
        {children}
        <Mark ref={mark as Ref<HTMLSpanElement>} of={bar} />
      </BaseNavigationMenu.Link>
    );
  },
);

export interface NavigationMenuPanelLinkOwnProps extends NavigationMenuLinkOwnProps {
  /** What it is called. */
  title: ReactNode;
  /** One line about it. Screen readers read it after the name. */
  description?: ReactNode | undefined;
  /** A picture before the text, hidden from screen readers. */
  icon?: ReactNode | undefined;
}
export type NavigationMenuPanelLinkProps = NavigationMenuPanelLinkOwnProps &
  Omit<BaseNavigationMenu.Link.Props, "active" | "closeOnClick" | "title" | "children">;

const isThere = (node: ReactNode) => node != null && node !== false && node !== "";

/** A link in a panel. Pass `render` to use your router's link, and `href` beside it. */
export const NavigationMenuPanelLink = forwardRef<HTMLAnchorElement, NavigationMenuPanelLinkProps>(
  function NavigationMenuPanelLink(
    { title, description, icon, current, match, className, ...props },
    ref,
  ) {
    const { links } = useBar("NavigationMenuPanelLink");
    const { hold } = useItem("NavigationMenuPanelLink");
    // Under More there are many, so only the names stand there.
    const isShort = useContext(PlaceContext).in === "more";
    const { isCurrent } = useCurrentLink(links, { href: props.href, current, match });
    useIsomorphicLayoutEffect(() => (isCurrent ? hold() : undefined), [isCurrent, hold]);
    const descriptionId = useId();
    const isDescribed = !isShort && isThere(description);
    return (
      <BaseNavigationMenu.Link
        ref={ref}
        data-slot="navigation-menu-panel-link"
        active={isCurrent}
        aria-describedby={isDescribed ? descriptionId : undefined}
        className={mergeClassName(
          cn(
            navItemClasses({ variant: "soft", size: "md" }),
            "rounded-(--glowyx-radius-item,max(0px,var(--glowyx-radius-popup,--theme(--radius-sm)_+_var(--glowyx-pad-popup,--spacing(1)))_-_var(--glowyx-pad-popup,--spacing(1)))) text-foreground",
            !isShort && "items-start gap-3 p-2.5 pointer-coarse:p-2.5",
            "forced-colors:focus-visible:-outline-offset-2",
          ),
          className,
        )}
        {...withoutScript(props)}
      >
        {!isShort && isThere(icon) && (
          <span
            aria-hidden="true"
            data-slot="navigation-menu-panel-icon"
            className="flex size-10 shrink-0 items-center justify-center rounded-sm bg-primary/10 text-primary [&_svg:not([class*='size-'])]:size-5"
          >
            {icon}
          </span>
        )}
        <span
          data-slot="navigation-menu-panel-text"
          className={cn(
            "flex min-w-0 flex-col justify-center",
            // Beside a picture one line stands in its middle, and more begin at its top.
            !isShort && isThere(icon) && "min-h-10",
          )}
        >
          <span data-slot="navigation-menu-panel-title" className={cn(!isShort && "font-medium")}>
            {title}
          </span>
          {isDescribed && (
            <span
              id={descriptionId}
              // It describes the link. In its name it would be read out each time.
              aria-hidden="true"
              data-slot="navigation-menu-panel-description"
              className="font-normal text-muted-foreground"
            >
              {description}
            </span>
          )}
        </span>
      </BaseNavigationMenu.Link>
    );
  },
);
