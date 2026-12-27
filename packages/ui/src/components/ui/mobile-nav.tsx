"use client";

import { useDirection } from "@base-ui/react/direction-provider";
import { cn } from "cn";
import { ChevronDownIcon, XIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type MouseEvent,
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
import { createPortal } from "react-dom";
import { useClickOutside } from "../../hooks/use-click-outside.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import {
  type CurrentLinks,
  useCurrentLink,
  useCurrentLinks,
} from "../../hooks/use-current-link.js";
import { useEventListener } from "../../hooks/use-event-listener.js";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { hasFocusGoneOn } from "../../lib/focus-after-menu.js";
import type { LateParts } from "../../lib/late-parts.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { isCurrentPath, navItemClasses } from "../../lib/nav-item-classes.js";
import { MenuCloseIcon } from "../icons/menu-close-icon.js";
import { Button, type ButtonProps } from "./button.js";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible.js";
import {
  NavLevels,
  NavLevelsBack,
  NavLevelsLink,
  NavLevelsList,
  NavLevelsPanel,
  NavLevelsTitle,
  NavLevelsTrigger,
} from "./nav-levels.js";
import { ScrollFade } from "./scroll-fade.js";

/** What `onOpenChange` hears beside the new state. */
export interface MobileNavChangeDetails {
  /**
   * Why: "trigger-press", "close-press", "outside-press", "escape-key", "swipe", "focus-out",
   * "link-press", "resize" when the trigger is no longer shown, "history" for the browser's Back, or
   * "load-error" when the script of the drawer didn't come. The next press tries again.
   */
  reason: string;
  event: Event;
}

export interface MobileNavProps {
  /** Whether it is open, when you hold that state yourself. */
  open?: boolean | undefined;
  /** Whether it is open at first. Default `false`. */
  defaultOpen?: boolean | undefined;
  onOpenChange?: ((open: boolean, details: MobileNavChangeDetails) => void) | undefined;
  /**
   * The address of the page people are on. Each link finds out from it whether it is the current one,
   * and the group with that link is open from the start.
   */
  path?: string | null | undefined;
  /**
   * How a group shows its links: `accordion` unfolds them in place, `drill` slides them in as a list of
   * their own with a way back. Default `"accordion"`.
   */
  levels?: "accordion" | "drill" | undefined;
  /** Whether the browser's Back closes it, before it leaves the page. Default `false`. */
  backCloses?: boolean | undefined;
  /** The trigger and the content. */
  children?: ReactNode | undefined;
}

type From = "side" | "top" | "full";

interface Nav {
  open: boolean;
  setOpen: (open: boolean, details: MobileNavChangeDetails) => void;
  /** What a link does beside going to its page. */
  follow: (event: MouseEvent<HTMLElement>) => void;
  /** Whether this press is one of ours, which repeats somebody's. */
  isAgain: () => boolean;
  /** Called once it is closed and the page can scroll again. */
  onClosed: () => void;
  path: string | null | undefined;
  levels: "accordion" | "drill";
  contentId: string;
  trigger: RefObject<HTMLElement | null>;
  /** Whether a link to a place on the page closed it. The focus then doesn't go back to the button. */
  isJumping: () => boolean;
  from: From;
  setFrom: (from: From) => void;
}
const NavContext = createContext<Nav | null>(null);

function useNav(part: string): Nav {
  const nav = useContext(NavContext);
  if (!nav) throw new Error(`${part} goes inside a <MobileNav>.`);
  return nav;
}

/** The place on this page that a link leads to, as it stands in the address: "#prices". */
function placeOf(link: HTMLElement): string | null {
  if (!(link instanceof HTMLAnchorElement) || !link.getAttribute("href")?.includes("#"))
    return null;
  const { origin, pathname, search } = link.ownerDocument.location;
  const isHere = link.origin === origin && link.pathname === pathname && link.search === search;
  return isHere ? link.hash || "#" : null;
}

function jumpTo(place: string) {
  if (location.hash !== place && place !== "#") {
    // The browser scrolls, tells the app, and lets the next Tab start there.
    location.hash = place;
    return;
  }
  if (place === "#" || place === "#top") return scrollTo(0, 0);
  let id = place.slice(1);
  try {
    id = decodeURIComponent(id);
  } catch {
    // Not everything in an address is written in its code, "#50%" for instance.
  }
  document.getElementById(id)?.scrollIntoView();
}

/** Whether a press on a link leaves this page where it is: in a new tab, or as a download. */
function opensElsewhere(event: MouseEvent, link: Element) {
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

const MARK = "glowyxMobileNav";

/**
 * Puts an entry of ours into the browser's history while it is open, so that Back closes it. Returns
 * how to take the entry out again and do something then: a page that a link opens would come after it.
 */
function useBackCloses(enabled: boolean, onBack: (event: Event) => void) {
  const marked = useRef(false);
  const leaving = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const back = useStableCallback(onBack);
  useEffect(() => {
    if (!enabled) return;
    // In development React runs this twice, and the entry is still there.
    clearTimeout(leaving.current);
    if (!marked.current) {
      history.pushState({ ...history.state, [MARK]: true }, "");
      marked.current = true;
    }
    const onPop = (event: PopStateEvent) => {
      if (!marked.current) return;
      marked.current = false;
      back(event);
    };
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      leaving.current = setTimeout(() => {
        if (!marked.current) return;
        marked.current = false;
        // Unless the app has gone on to another page by itself.
        if (history.state?.[MARK]) history.back();
      });
    };
  }, [enabled, back]);
  return useCallback((then: () => void) => {
    if (!marked.current) return false;
    marked.current = false;
    window.addEventListener("popstate", then, { once: true });
    history.back();
    return true;
  }, []);
}

/**
 * A website's navigation on a phone. It holds a `MobileNavTrigger` and a `MobileNavContent`, and draws
 * nothing itself.
 */
export function MobileNav({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  path,
  levels = "accordion",
  backCloses = false,
  children,
}: MobileNavProps) {
  const [open, setOpen] = useControllableState<boolean, [MobileNavChangeDetails]>({
    value: openProp,
    defaultValue: defaultOpen,
    onValueChange: onOpenChange,
    name: "open",
  });
  const contentId = useId();
  const trigger = useRef<HTMLElement | null>(null);
  const [from, setFrom] = useState<From>("side");

  const leaveHistory = useBackCloses(open && backCloses, (event) =>
    setOpen(false, { reason: "history", event }),
  );

  /** Where a link leads that waits until the page can scroll. */
  const waiting = useRef<string | null>(null);
  const onClosed = useStableCallback(() => {
    const place = waiting.current;
    waiting.current = null;
    if (place !== null) setTimeout(() => jumpTo(place));
  });
  const isJumping = useCallback(() => waiting.current !== null, []);

  const again = useRef(false);
  const isAgain = useCallback(() => again.current, []);
  const follow = useStableCallback((event: MouseEvent<HTMLElement>) => {
    const link = event.currentTarget;
    const details = { reason: "link-press", event: event.nativeEvent };
    if (event.defaultPrevented) return setOpen(false, details);
    if (opensElsewhere(event, link)) return;
    const place = placeOf(link);
    if (place !== null) {
      // The jump would be lost while the page is held still.
      event.preventDefault();
      const close = () => {
        waiting.current = place;
        setOpen(false, details);
      };
      if (!leaveHistory(close)) close();
      return;
    }
    if (!again.current) {
      const goOn = () => {
        again.current = true;
        link.click();
        again.current = false;
      };
      if (leaveHistory(goOn)) return event.preventDefault();
    }
    // After the browser or the router has set off.
    setTimeout(() => setOpen(false, details));
  });

  // Turned to its side or made wider, the page may show its other navigation. Then the button is gone,
  // and nobody could tell why the page doesn't scroll.
  useEventListener(
    "resize",
    (event) => {
      if (trigger.current && trigger.current.getClientRects().length === 0) {
        setOpen(false, { reason: "resize", event });
      }
    },
    { enabled: open },
  );

  const nav = useMemo<Nav>(
    () => ({
      open,
      setOpen,
      follow,
      isAgain,
      onClosed,
      path,
      levels,
      contentId,
      trigger,
      isJumping,
      from,
      setFrom,
    }),
    [open, setOpen, follow, isAgain, onClosed, path, levels, contentId, isJumping, from],
  );
  return <NavContext.Provider value={nav}>{children}</NavContext.Provider>;
}

const hidden = { md: "md:hidden", lg: "lg:hidden" };

export interface MobileNavTriggerOwnProps {
  /** Its name, open or closed. Default `"Menu"`. */
  label?: string | undefined;
  /** Whether the name stands beside the picture. Default `false`. */
  showLabel?: boolean | undefined;
  /** From which width of the window on it isn't there: `md` is 48rem, `lg` 64rem. Default: always there. */
  hideFrom?: "md" | "lg" | undefined;
}
export type MobileNavTriggerProps = MobileNavTriggerOwnProps & Omit<ButtonProps, "children">;

/** The button that opens and closes it. Its two lines turn into a cross. */
export const MobileNavTrigger = forwardRef<HTMLElement, MobileNavTriggerProps>(
  function MobileNavTrigger(
    { label = "Menu", showLabel = false, hideFrom, className, onClick, ...props },
    forwardedRef,
  ) {
    const { open, setOpen, contentId, trigger, from } = useNav("MobileNavTrigger");
    const ref = useMergedRefs<HTMLElement>(trigger as RefObject<HTMLElement>, forwardedRef);
    return (
      <Button
        variant="ghost"
        size={showLabel ? "lg" : "icon-lg"}
        aria-label={showLabel ? undefined : label}
        aria-haspopup={from === "top" ? undefined : "dialog"}
        aria-expanded={open}
        aria-controls={open ? contentId : undefined}
        {...props}
        ref={ref}
        data-slot="mobile-nav-trigger"
        className={mergeClassName(
          [showLabel ? "px-4" : "", hideFrom ? hidden[hideFrom] : ""],
          className,
        )}
        onClick={(event) => {
          onClick?.(event);
          if (event.defaultPrevented) return;
          setOpen(!open, { reason: "trigger-press", event: event.nativeEvent });
        }}
      >
        <MenuCloseIcon lines={2} on={open} className="size-6" />
        {showLabel && <span data-slot="mobile-nav-trigger-label">{label}</span>}
      </Button>
    );
  },
);

export interface MobileNavContentOwnProps {
  /**
   * `side` is a drawer from the end of the text, `full` covers the whole screen, and `top` unrolls
   * below the header it stands in, which has to be positioned. Default `"side"`.
   */
  from?: "side" | "top" | "full" | undefined;
  /** What stands at its top and names it. With `from="top"` there is none. Default `"Menu"`. */
  title?: ReactNode | undefined;
  /** The name of the close button. Default `"Close"`. */
  closeLabel?: string | undefined;
  /**
   * What stands in place of the row with the title and the close button, or `null` for nothing. The title
   * is then for screen readers alone, and a way out is yours to give: a `DrawerClose`. Not for `from="top"`.
   */
  header?: ReactNode | undefined;
  /** What has the focus once it is open. Default: the first thing in it. Not for `from="top"`. */
  initialFocus?: RefObject<HTMLElement | null> | undefined;
  /** Where the drawer goes in the page. Default: the end of the body. */
  container?:
    | HTMLElement
    | ShadowRoot
    | null
    | RefObject<HTMLElement | ShadowRoot | null>
    | undefined;
}
export type MobileNavContentProps = MobileNavContentOwnProps &
  Omit<ComponentPropsWithoutRef<"div">, "title">;

/** What opens: one or more `MobileNavList`s and a `MobileNavFooter`. */
export const MobileNavContent = forwardRef<HTMLDivElement, MobileNavContentProps>(
  function MobileNavContent({ from = "side", ...props }, ref) {
    const { setFrom } = useNav("MobileNavContent");
    useIsomorphicLayoutEffect(() => setFrom(from), [from, setFrom]);
    return from === "top" ? (
      <TopContent {...props} ref={ref} />
    ) : (
      <DrawerPanel {...props} full={from === "full"} ref={ref} />
    );
  },
);

type PanelProps = Omit<MobileNavContentProps, "from">;

/** The visible part of the window, whatever bars a phone shows. */
const drawerClasses = [
  "data-[swipe-direction=left]:h-dvh data-[swipe-direction=right]:h-dvh",
  // The strip beside it doesn't grow with large text, which needs the room.
  "data-[swipe-direction=left]:w-[min(var(--glowyx-mobile-nav-width,24rem),calc(100vw-min(3rem,15vw)))] data-[swipe-direction=right]:w-[min(var(--glowyx-mobile-nav-width,24rem),calc(100vw-min(3rem,15vw)))]",
  // A phone on its side has its camera at one of the ends.
  "pt-[env(safe-area-inset-top)] pe-[max(env(safe-area-inset-left),env(safe-area-inset-right))]",
  "*:data-[slot=drawer-inner]:gap-0 *:data-[slot=drawer-inner]:p-0",
].join(" ");

const fullClasses = [
  "bg-background text-foreground shadow-none data-[swipe-direction=left]:w-full data-[swipe-direction=left]:rounded-none data-[swipe-direction=right]:w-full data-[swipe-direction=right]:rounded-none",
  "ps-[max(env(safe-area-inset-left),env(safe-area-inset-right))]",
  // Light in the upper corner, in dark mode only.
  "bg-[radial-gradient(30rem_24rem_at_top_right,color-mix(in_oklab,var(--glow-1,transparent)_calc(var(--glow-dark,0)*18%),transparent),transparent)] rtl:bg-[radial-gradient(30rem_24rem_at_top_left,color-mix(in_oklab,var(--glow-1,transparent)_calc(var(--glow-dark,0)*18%),transparent),transparent)]",
].join(" ");

type DrawerParts = typeof import("./drawer.js");
const drawer: LateParts<DrawerParts> = { load: () => import("./drawer.js") };

/**
 * The drawer comes after the page, so that a page that is only read doesn't wait for it: as soon as the
 * button is in sight, or else when it is pressed.
 */
function useDrawer(): DrawerParts | undefined {
  const { open, setOpen, trigger } = useNav("MobileNavContent");
  const isHydrated = useHydrated();
  const [parts, setParts] = useState(() => (isHydrated ? drawer.parts : undefined));
  const close = useStableCallback((event: Event) =>
    setOpen(false, { reason: "load-error", event }),
  );
  useEffect(() => {
    // Browsers before 2024 may not know the question, and then it is as if it were seen.
    if (parts || (!open && trigger.current?.checkVisibility?.() === false)) return;
    let isHere = true;
    drawer.load().then(
      (loaded) => {
        drawer.parts = loaded;
        if (isHere) setParts(() => loaded);
      },
      () => {
        // Nothing would show, and the button would say that it is open.
        if (isHere && open) close(new Event("error"));
      },
    );
    return () => {
      isHere = false;
    };
  }, [parts, open, close, trigger]);
  return parts;
}

type DrawerPanelProps = PanelProps & { full: boolean };

const DrawerPanel = forwardRef<HTMLDivElement, DrawerPanelProps>(function DrawerPanel(props, ref) {
  const parts = useDrawer();
  return parts ? <LoadedPanel {...props} parts={parts} ref={ref} /> : null;
});

const LoadedPanel = forwardRef<HTMLDivElement, DrawerPanelProps & { parts: DrawerParts }>(
  function LoadedPanel(
    {
      parts,
      full,
      title = "Menu",
      closeLabel = "Close",
      header,
      container,
      className,
      children,
      ...props
    },
    ref,
  ) {
    const { Drawer, DrawerClose, DrawerContent, DrawerTitle } = parts;
    const { open, setOpen, onClosed, contentId, trigger, isJumping } = useNav("MobileNavContent");
    const rtl = useDirection() === "rtl";
    // One that is awaited comes in closed, or it would be there without a movement.
    const [isReady, setReady] = useState(false);
    // eslint-disable-next-line -- it is drawn twice on purpose: closed, and then on its way in
    useEffect(() => setReady(true), []);
    return (
      <Drawer
        side={rtl ? "left" : "right"}
        open={open && isReady}
        onOpenChange={(next, { reason, event }) => setOpen(next, { reason, event })}
        onOpenChangeComplete={(next) => {
          if (!next) onClosed();
        }}
      >
        <DrawerContent
          {...props}
          {...(container === undefined ? {} : { container })}
          id={contentId}
          ref={ref}
          data-slot="mobile-nav-content"
          data-from={full ? "full" : "side"}
          showCloseButton={false}
          // An app may have put it into its new page by now.
          finalFocus={() =>
            !isJumping() &&
            !hasFocusGoneOn("[data-slot=mobile-nav-content]") &&
            (trigger.current ?? true)
          }
          className={cn(drawerClasses, full && fullClasses, className)}
        >
          {header === undefined ? (
            <div
              data-slot="mobile-nav-header"
              className="flex shrink-0 items-center justify-between gap-2 border-border border-b py-2 ps-5 pe-3"
            >
              <DrawerTitle className="min-w-0 text-base">{title}</DrawerTitle>
              <DrawerClose
                render={<Button variant="ghost" size="icon-lg" />}
                data-slot="mobile-nav-close"
                aria-label={closeLabel}
              >
                <XIcon aria-hidden="true" data-slot="mobile-nav-close-icon" className="size-6" />
              </DrawerClose>
            </div>
          ) : (
            <>
              <DrawerTitle className="sr-only">{title}</DrawerTitle>
              {header}
            </>
          )}
          {children}
        </DrawerContent>
      </Drawer>
    );
  },
);

const TopContent = forwardRef<HTMLDivElement, PanelProps>(function TopContent(
  { className, children, ...rest },
  forwardedRef,
) {
  // eslint-disable-next-line -- these are only kept out of the rest
  const { title: _t, closeLabel: _l, container: _c, header: _h, initialFocus: _f, ...props } = rest;
  const { open, setOpen, onClosed, contentId, trigger } = useNav("MobileNavContent");
  const panel = useRef<HTMLDivElement>(null);
  const ref = useMergedRefs<HTMLDivElement>(panel, forwardedRef);

  // It ends with the window, wherever the header puts it.
  const measure = () => {
    const top = panel.current?.offsetParent?.getBoundingClientRect().bottom;
    if (top === undefined) return;
    panel.current?.style.setProperty("--glowyx-mobile-nav-top", `${Math.max(0, top)}px`);
  };
  useIsomorphicLayoutEffect(() => {
    if (open) measure();
  });
  useEventListener("resize", measure, { enabled: open });

  const close = (reason: string, event: Event) => {
    setOpen(false, { reason, event });
  };
  // Before anything inside hears the key: this is what closes first.
  useEventListener(
    "keydown",
    (event) => {
      if (event.key !== "Escape" || event.isComposing) return;
      const target = event.target as Node;
      const isOurs =
        target === document.body ||
        panel.current?.contains(target) ||
        trigger.current?.contains(target);
      if (!isOurs) return;
      event.preventDefault();
      trigger.current?.focus();
      close("escape-key", event);
    },
    { target: "document", capture: true, enabled: open },
  );
  const inside = useClickOutside(
    [panel, trigger],
    (event) => close(event.type.startsWith("focus") ? "focus-out" : "outside-press", event),
    { enabled: open, focus: true, ignore: "[data-slot=toast-viewport]" },
  );

  // The focus that is in it would be nowhere.
  const wasOpen = useRef(open);
  useIsomorphicLayoutEffect(() => {
    if (wasOpen.current && !open) {
      const active = panel.current?.ownerDocument.activeElement;
      if (active && panel.current?.contains(active)) {
        trigger.current?.focus({ preventScroll: true });
      }
      onClosed();
    }
    wasOpen.current = open;
  }, [open, onClosed, trigger]);

  return (
    // No box of its own: it stands among the other things of a header.
    <Collapsible open={open} className="contents">
      <CollapsibleContent
        {...inside}
        id={contentId}
        ref={ref}
        data-slot="mobile-nav-content"
        data-from="top"
        className={cn(
          "absolute inset-x-0 top-full z-40 border-border border-y bg-background text-foreground shadow-[var(--popup-shadow,none)]",
          // Its shadow falls on the page and not on the header.
          "duration-200 [clip-path:inset(0_-4rem_-4rem_-4rem)]",
        )}
      >
        <div
          {...props}
          data-slot="mobile-nav-panel"
          className={cn(
            "flex max-h-[calc(100dvh-var(--glowyx-mobile-nav-top,4rem))] flex-col overflow-y-auto overscroll-contain",
            className,
          )}
        >
          {children}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
});

interface List {
  links: CurrentLinks;
  /** The values of the groups around the current link. */
  trail: readonly string[];
  /** The element that holds the levels of `drill`. */
  host: HTMLElement | null;
  overviewLabel: string;
  /** The current link says where it is. Returns how it takes that back. */
  reveal: (trail: readonly string[]) => () => void;
  /** False while it opens: what is unfolded from the start is so at once. */
  settled: boolean;
}
const ListContext = createContext<List | null>(null);

function useList(part: string): List {
  const list = useContext(ListContext);
  if (!list) throw new Error(`${part} goes inside a <MobileNavList>.`);
  return list;
}

/** The values of the groups around a part. */
const TrailContext = createContext<readonly string[]>([]);
const none: readonly string[] = [];

export interface MobileNavListOwnProps {
  /** The name of the landmark. Default `"Main"`. */
  label?: string | undefined;
  /** What the link to a group's own page says. Default `"Overview"`. */
  overviewLabel?: string | undefined;
  /** With `levels="drill"`: what a way back says, from the name of the level above. Default: "Back to Main". */
  backLabel?: ((title: string) => string) | undefined;
}
export type MobileNavListProps = MobileNavListOwnProps &
  Omit<ComponentPropsWithoutRef<"nav">, "defaultValue" | "onChange">;

/** The links, as `MobileNavLink`s and `MobileNavGroup`s. It scrolls, and the rest stays in view. */
export const MobileNavList = forwardRef<HTMLElement, MobileNavListProps>(function MobileNavList(
  { label = "Main", overviewLabel = "Overview", backLabel, className, children, ...props },
  forwardedRef,
) {
  const { path, levels, from } = useNav("MobileNavList");
  const links = useCurrentLinks(path, children);
  const [trail, setTrail] = useState(none);
  const [way, setWay] = useState(none);
  const [host, setHost] = useState<HTMLElement | null>(null);
  const ref = useMergedRefs<HTMLElement>(setHost, forwardedRef);
  const reveal = useCallback((to: readonly string[]) => {
    setTrail(to);
    setWay(to);
    return () => setTrail(none);
  }, []);
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setSettled(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const list = useMemo<List>(
    () => ({ links, trail, host, overviewLabel, reveal, settled }),
    [links, trail, host, overviewLabel, reveal, settled],
  );
  // Several stand below each other, and all of them scroll as one.
  const box = "min-h-32 flex-auto not-only-of-type:flex-none";
  return (
    <ListContext.Provider value={list}>
      <TrailContext.Provider value={none}>
        {levels === "drill" ? (
          <NavLevels
            {...props}
            ref={ref}
            data-slot="mobile-nav-list"
            label={label}
            value={way}
            onValueChange={setWay}
            height={from === "top" ? "auto" : "fill"}
            variant="divided"
            size="lg"
            backLabel={backLabel}
            className={cn(box, "h-auto", className)}
          >
            <NavLevelsPanel>
              <NavLevelsList>{children}</NavLevelsList>
            </NavLevelsPanel>
          </NavLevels>
        ) : (
          <ScrollFade
            {...(props as PartProps<"div">)}
            ref={ref}
            render={<nav />}
            size={5}
            data-slot="mobile-nav-list"
            aria-label={label}
            className={cn(box, "overscroll-contain", className)}
          >
            <ul data-slot="mobile-nav-items" className="m-0 list-none p-0">
              {children}
            </ul>
          </ScrollFade>
        )}
      </TrailContext.Provider>
    </ListContext.Provider>
  );
});

const rowClasses = cn(
  navItemClasses({ variant: "plain", size: "lg" }),
  "min-h-12 items-start rounded-none px-5 py-3 text-foreground pointer-coarse:min-h-12 pointer-coarse:py-3",
  // In forced colours the current row has a ::before, and in the row it would push the text in.
  "forced-colors:before:absolute",
  "[:where(&:not(:disabled,[data-disabled]))]:hover:bg-muted/60 [&[aria-current]:not([aria-current=false])]:text-primary",
);
/** Inside a group: a little smaller, and further in. */
const innerClasses = "ps-9 text-[0.9375rem]/6";

/** An entry of the whole list has a line above, one inside a group doesn't. */
const itemClasses = (depth: number) =>
  cn("list-none", depth === 0 && "border-border border-t first:border-t-0");

export interface MobileNavLinkOwnProps {
  /** Whether it is the current page. It wins over the `path` of MobileNav. */
  current?: boolean | undefined;
  /**
   * Which pages it is current on: "prefix" takes those under its address too, "exact" only itself.
   * Default `"prefix"`, and `"exact"` outside of a list.
   */
  match?: "exact" | "prefix" | undefined;
  /** Stands before the text, hidden from screen readers. */
  icon?: ReactNode | undefined;
}
export type MobileNavLinkProps = MobileNavLinkOwnProps & PartProps<"a">;

/** The picture before a name. */
const Mark = ({ children }: { children: ReactNode }) =>
  children != null &&
  children !== false && (
    <span
      aria-hidden="true"
      data-slot="mobile-nav-icon"
      className="inline-flex h-lh shrink-0 items-center"
    >
      {children}
    </span>
  );

/** What a press on a link does, in a list or anywhere else. */
function useFollow(onClick: MobileNavLinkProps["onClick"]) {
  const { follow, isAgain } = useNav("MobileNavLink");
  return (event: MouseEvent<HTMLAnchorElement>) => {
    if (!isAgain()) onClick?.(event);
    follow(event);
  };
}

/**
 * A link. It closes the navigation when it is followed. Pass `render` to use your router's link, and
 * `href` beside it. Outside of a `MobileNavList`, in a header or a foot, it has no look of its own.
 */
export const MobileNavLink = forwardRef<HTMLElement, MobileNavLinkProps>(
  function MobileNavLink(props, ref) {
    const Kind = useContext(ListContext) ? ListLink : LooseLink;
    return <Kind {...props} ref={ref} />;
  },
);

const LooseLink = forwardRef<HTMLElement, MobileNavLinkProps>(function LooseLink(
  // No other link can win over it here, so it doesn't stand for the pages under its address.
  { match = "exact", current, icon, children, ...props },
  ref,
) {
  const { path } = useNav("MobileNavLink");
  const isCurrent = current ?? isCurrentPath(props.href ?? "", path, match);
  return usePart(
    "a",
    "mobile-nav-link",
    "",
    {
      ...props,
      onClick: useFollow(props.onClick),
      children: (
        <>
          <Mark>{icon}</Mark>
          {children}
        </>
      ),
    },
    ref,
    { "aria-current": isCurrent ? "page" : undefined },
  );
});

const ListLink = forwardRef<HTMLElement, MobileNavLinkProps>(function ListLink(
  { current, match, icon, className, children, ...props },
  ref,
) {
  const { levels } = useNav("MobileNavLink");
  const onClick = useFollow(props.onClick);
  const { links, reveal } = useList("MobileNavLink");
  const trail = useContext(TrailContext);
  const { isCurrent } = useCurrentLink(links, { href: props.href, current, match });
  // Until all have spoken, several may think that they are.
  const isChosen = isCurrent && links.winner !== null;
  useIsomorphicLayoutEffect(
    () => (isChosen ? reveal(trail) : undefined),
    [isChosen, trail, reveal],
  );
  if (levels === "drill") {
    return (
      <NavLevelsLink
        {...props}
        ref={ref}
        data-slot="mobile-nav-link"
        icon={icon}
        current={isCurrent}
        className={cn(rowClasses, className)}
        onClick={onClick}
      >
        {children}
      </NavLevelsLink>
    );
  }
  return (
    <li data-slot="mobile-nav-item" className={itemClasses(trail.length)}>
      <LooseLink
        {...props}
        ref={ref}
        icon={icon}
        current={isCurrent}
        className={cn(rowClasses, trail.length > 0 && innerClasses, className)}
      >
        <span data-slot="mobile-nav-text" className="min-w-0 flex-1">
          {children}
        </span>
      </LooseLink>
    </li>
  );
});

export interface MobileNavGroupOwnProps {
  /** Its name. */
  label: ReactNode;
  /** What tells it from the other groups, for `levels="drill"`. Default: an id of its own. */
  value?: string | undefined;
  /** The address of its own page, which is then the first link in it. */
  href?: string | undefined;
  /** Stands before the name, hidden from screen readers. */
  icon?: ReactNode | undefined;
}
export type MobileNavGroupProps = MobileNavGroupOwnProps & {
  className?: string | undefined;
  /** Its links, and other groups. */
  children?: ReactNode | undefined;
};

/** Links under a name: a row that unfolds, or with `levels="drill"` one that opens the next level. */
export const MobileNavGroup = forwardRef<HTMLButtonElement, MobileNavGroupProps>(
  function MobileNavGroup({ label, value, href, icon, className, children }, ref) {
    const id = useId();
    const name = value ?? id;
    const { levels } = useNav("MobileNavGroup");
    const { trail: current, host, overviewLabel, settled } = useList("MobileNavGroup");
    const around = useContext(TrailContext);
    const trail = useMemo(() => [...around, name], [around, name]);
    const holds = current.includes(name);
    const depth = around.length;

    const [open, setOpen] = useState(false);
    // Unfolds when the page in it becomes the current one, and may be folded again.
    const [held, setHeld] = useState(false);
    if (held !== holds) {
      setHeld(holds);
      if (holds) setOpen(true);
    }

    const inside = (
      <TrailContext.Provider value={trail}>
        {href !== undefined && (
          <MobileNavLink href={href} match="exact">
            {overviewLabel}
          </MobileNavLink>
        )}
        {children}
      </TrailContext.Provider>
    );

    if (levels === "drill") {
      return (
        <>
          <NavLevelsTrigger
            ref={ref}
            value={name}
            icon={icon}
            current={holds}
            className={cn(rowClasses, className)}
          >
            {label}
          </NavLevelsTrigger>
          {/* The levels stand side by side, while the groups are written in each other. */}
          {host &&
            createPortal(
              <NavLevelsPanel value={name}>
                <NavLevelsBack className="min-h-12 rounded-none px-5 text-sm pointer-coarse:min-h-12" />
                <NavLevelsTitle className="rounded-none border-border border-b px-5 pb-3 text-lg">
                  {label}
                </NavLevelsTitle>
                <NavLevelsList>{inside}</NavLevelsList>
              </NavLevelsPanel>,
              host,
            )}
        </>
      );
    }
    return (
      <li data-slot="mobile-nav-group" className={itemClasses(depth)}>
        <Collapsible open={open} onOpenChange={setOpen}>
          <CollapsibleTrigger
            ref={ref}
            data-slot="mobile-nav-group-trigger"
            aria-current={holds && !open ? "true" : undefined}
            className={cn(rowClasses, depth > 0 && innerClasses, className)}
          >
            <Mark>{icon}</Mark>
            <span data-slot="mobile-nav-text" className="min-w-0 flex-1">
              {label}
            </span>
            <ChevronDownIcon
              aria-hidden="true"
              data-slot="mobile-nav-chevron"
              className={cn(
                "h-lh! w-5 text-muted-foreground transition-[rotate] duration-200 motion-reduce:transition-none",
                open && "rotate-180",
              )}
            />
          </CollapsibleTrigger>
          {/* Kept in the page, or nobody would know that the current page is in it. */}
          <CollapsibleContent
            hiddenUntilFound
            className={cn("text-base duration-200", !settled && "transition-none")}
          >
            <ul
              data-slot="mobile-nav-group-items"
              className={cn("m-0 list-none p-0 pb-2", depth > 0 && "ps-4 pb-0")}
            >
              {inside}
            </ul>
          </CollapsibleContent>
        </Collapsible>
      </li>
    );
  },
);

export type MobileNavFooterProps = PartProps<"div">;

/** Buttons at the lower end, within reach of a thumb. They stay in view while the links scroll. */
export const MobileNavFooter = forwardRef<HTMLElement, MobileNavFooterProps>(
  function MobileNavFooter(props, ref) {
    const { from } = useNav("MobileNavFooter");
    return usePart(
      "div",
      "mobile-nav-footer",
      cn(
        "sticky bottom-0 z-1 flex shrink-0 flex-wrap gap-2 border-border border-t px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] *:max-w-full *:flex-auto",
        // With large text a button is wider than a phone, and so is a link that looks like one.
        "[&>.glowyx:not([data-slot=icon-button])]:h-auto [&>.glowyx:not([data-slot=icon-button])]:min-h-11 [&>.glowyx:not([data-slot=icon-button])]:py-1.5",
        "[&>.glowyx:not([data-slot=icon-button])]:wrap-anywhere [&>.glowyx:not([data-slot=icon-button])]:whitespace-normal [&>.glowyx:not([data-slot=icon-button])]:text-center",
        from === "side" ? "bg-popover" : "bg-background",
      ),
      props,
      ref,
    );
  },
);
