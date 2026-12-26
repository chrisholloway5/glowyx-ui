"use client";

import { cn } from "cn";
import {
  Children,
  createContext,
  type FocusEvent,
  forwardRef,
  isValidElement,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  type CurrentLinks,
  useCurrentLink,
  useCurrentLinks,
} from "../../hooks/use-current-link.js";
import { useEdgeInset } from "../../hooks/use-edge-inset.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useScrollState } from "../../hooks/use-scroll-state.js";
import { barFocusTop } from "../../lib/bar-focus.js";
import { navItemClasses } from "../../lib/nav-item-classes.js";
import { Container, type ContainerOwnProps } from "./container.js";

export interface NavbarOwnProps {
  /**
   * The address of the page people are on, such as "/docs/start". Each NavbarLink finds out from it
   * whether it is the current one; of several that fit, the longest wins.
   */
  path?: string | null | undefined;
  /** "sticky" stays at the top of the window, "static" scrolls away with the page. Default "sticky". */
  position?: "static" | "sticky" | undefined;
  /** Leaves while people scroll down, and comes back when they turn round. Default false. */
  hideOnScroll?: boolean | undefined;
  /**
   * "plain" gets a line below once the page has scrolled, "line" always has it. "floating" is a rounded
   * bar with room around it. "clear" lies over the top of the page and is see-through until it
   * scrolls. Default "plain".
   */
  variant?: "plain" | "line" | "floating" | "clear" | undefined;
  /** The least height: "sm" 3rem, "md" 3.5rem, "lg" 4rem. It grows with what is in it. Default "md". */
  height?: "sm" | "md" | "lg" | undefined;
  /** How wide its content gets, as Container has it. Default "lg", 72rem. */
  width?: ContainerOwnProps["size"] | undefined;
  /**
   * The text and buttons of a "clear" one while it is see-through: "light" for a dark picture, "dark"
   * for a light one, "auto" as on the rest of the page. Default "auto".
   */
  tone?: "auto" | "light" | "dark" | undefined;
  /** The element that scrolls, when it isn't the page. */
  target?: RefObject<HTMLElement | null> | undefined;
}
export type NavbarProps = NavbarOwnProps & PartProps<"header">;

const LinksContext = createContext<CurrentLinks | null>(null);

/** The links stand one level down, in the parts. The brand's own address isn't one of them. */
const insideParts = (children: ReactNode) =>
  Children.toArray(children).flatMap((part) =>
    isValidElement<{ children?: ReactNode }>(part) ? Children.toArray(part.props.children) : [],
  );

/** For a bar that doesn't follow the scrolling: nothing to listen to. */
const nowhere = { current: null };

/** Whether something in the bar is open, such as a menu, which would be left hanging in the page. */
function useHoldsOpen(root: RefObject<HTMLElement | null>, enabled: boolean): boolean {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const element = root.current;
    if (!enabled || !element) return;
    const look = () => setOpen(element.querySelector("[aria-expanded=true]") !== null);
    const observer = new MutationObserver(look);
    observer.observe(element, { subtree: true, attributeFilter: ["aria-expanded"] });
    look();
    return () => observer.disconnect();
  }, [root, enabled]);
  return enabled && open;
}

/**
 * A bar that has left comes back when the browser jumps up to a link or to what gets the focus, and would
 * lie on it. So its room is kept in the page's scroll padding, and only there.
 */
function useKeptRoom(
  bar: RefObject<HTMLElement | null>,
  target: RefObject<HTMLElement | null> | undefined,
  away: boolean,
) {
  useIsomorphicLayoutEffect(() => {
    if (!away || !bar.current) return;
    const { style } = target?.current ?? document.documentElement;
    const before = style.scrollPaddingTop;
    // The gap of a floating one is its margin.
    const gap = Number.parseFloat(getComputedStyle(bar.current).marginTop) || 0;
    style.setProperty(
      "scroll-padding-top",
      `calc(${before || "0px"} + ${bar.current.offsetHeight + gap}px + 0.5rem)`,
    );
    const kept = style.scrollPaddingTop;
    return () => {
      // Another bar may have written its own meanwhile.
      if (style.scrollPaddingTop === kept) style.setProperty("scroll-padding-top", before);
    };
  }, [bar, target, away]);
}

const heights = {
  sm: "[--glowyx-navbar-height:3rem]",
  md: "[--glowyx-navbar-height:3.5rem]",
  lg: "[--glowyx-navbar-height:4rem]",
};

const solid =
  "bg-background/85 backdrop-blur-md [@media(prefers-reduced-transparency:reduce)]:bg-background";

/** The light on the lower edge, which only dark mode has. */
const sheen =
  "after:pointer-events-none after:absolute after:inset-x-0 after:-bottom-px after:mx-auto after:h-px after:max-w-xl after:bg-[linear-gradient(to_right,transparent,var(--glow-1,transparent),transparent)] after:opacity-[calc(var(--glow-dark,0)*0.7)] forced-colors:after:hidden";

const floating =
  "mx-auto mt-(--glowyx-navbar-gap) w-[calc(100%-1.5rem)] max-w-(--glowyx-navbar-width,--theme(--container-4xl)) rounded-(--glowyx-navbar-radius,calc(var(--radius)*1.5)) border border-border bg-popover/90 shadow-[shadow:var(--popup-shadow,0_12px_32px_oklch(0.18_0.02_265_/_0.2))] backdrop-blur-md [--glowyx-navbar-gap:0.75rem] [@media(prefers-reduced-transparency:reduce)]:bg-popover";

/** The bar on top of a website or an app: a `NavbarBrand`, `NavbarContent` and `NavbarActions`. */
export const Navbar = forwardRef<HTMLElement, NavbarProps>(function Navbar(
  {
    path,
    position = "sticky",
    hideOnScroll = false,
    variant = "plain",
    height = "md",
    width = "lg",
    tone = "auto",
    target,
    children,
    onFocus,
    onBlur,
    ...props
  },
  forwardedRef,
) {
  const links = useCurrentLinks(path, insideParts(children));
  const root = useRef<HTMLElement | null>(null);
  const sticky = position === "sticky";
  const { atStart, direction } = useScrollState({ target: sticky ? target : nowhere });

  // Somebody goes through it with the keys, or types in it. A press leaves the focus behind too, and
  // doesn't count.
  const [focused, setFocused] = useState(false);
  const leaves = sticky && hideOnScroll;
  const holdsOpen = useHoldsOpen(root, leaves);
  const away = leaves && direction === "forward" && !atStart && !focused && !holdsOpen;
  useKeptRoom(root, target, away);
  const edge = useEdgeInset("top", { active: sticky && !away, container: target });

  const over = variant === "clear";
  const isClear = over && atStart;
  const lined = variant === "line" || (variant !== "floating" && sticky && !atStart);

  return usePart(
    "header",
    "navbar",
    cn(
      "z-40 box-border text-foreground print:hidden",
      heights[height],
      variant === "floating" ? floating : "w-full border-b",
      // Over the page it takes no room of its own.
      over
        ? sticky
          ? "fixed inset-x-0"
          : "absolute inset-x-0 top-0"
        : sticky
          ? "sticky"
          : "relative",
      // What is sticky keeps no margin to the window's edge, so the gap of a floating one is there twice.
      sticky && "top-[calc(var(--glowyx-inset-before,0px)+var(--glowyx-navbar-gap,0px))]",
      sticky && barFocusTop,
      variant !== "floating" && [
        isClear ? "bg-transparent forced-colors:bg-[Canvas]" : solid,
        lined ? "border-border" : "border-transparent",
        !isClear && sheen,
      ],
      // The colours of the other mode, for all that is in it.
      isClear && tone === "light" && "dark",
      isClear && tone === "dark" && "light",
      away &&
        "[translate:0_calc(-100%-var(--glowyx-inset-before,0px)-var(--glowyx-navbar-gap,0px)-1.5rem)]",
      "transition-[translate,background-color,border-color] duration-200 ease-out motion-reduce:transition-none",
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
        <LinksContext.Provider value={links}>
          <Container
            size={width}
            data-slot="navbar-row"
            className={cn(
              "group/navbar flex min-h-(--glowyx-navbar-height) items-center gap-x-3 py-1 md:gap-x-5",
              // A side that nobody has filled still takes its half beside a middle.
              "[&:has(>[data-align=center]):not(:has(>[data-slot=navbar-actions]))]:after:flex-[1_1_0] [&:has(>[data-align=center]):not(:has(>[data-slot=navbar-side]))]:before:flex-[1_1_0]",
            )}
          >
            {children}
          </Container>
        </LinksContext.Provider>
      ),
    },
    useMergedRefs<HTMLElement>(root, edge, forwardedRef),
    {
      "data-variant": variant,
      "data-position": position,
      "data-height": height,
      "data-tone": over ? tone : undefined,
      "data-clear": isClear ? "" : undefined,
      "data-away": away ? "" : undefined,
    },
  );
});

/*
 * The middle. With content in the middle, brand and actions share what is left in equal parts, so that
 * it stands in the middle of the bar whatever their widths are. Neither gets narrower than what is in
 * it: where one would touch the middle, that moves over, and then wraps.
 */
const sideClasses = cn(
  "md:group-has-[>[data-align=center]:not([data-show-from=lg])]/navbar:min-w-fit md:group-has-[>[data-align=center]:not([data-show-from=lg])]/navbar:flex-[1_1_0]",
  "lg:group-has-[>[data-align=center]]/navbar:min-w-fit lg:group-has-[>[data-align=center]]/navbar:flex-[1_1_0]",
);

export interface NavbarBrandOwnProps {
  /** Where it leads. Default "/". */
  href?: string | undefined;
  /** The name for screen readers, for a logo without words. */
  name?: string | undefined;
  /** What screen readers hear after the name: where the link leads. `null` leaves it out. Default "Home". */
  homeLabel?: string | null | undefined;
}
export type NavbarBrandProps = NavbarBrandOwnProps & PartProps<"a">;

/** The link to the first page, with a logo, a name or both. A name that is too long is cut. */
export const NavbarBrand = forwardRef<HTMLElement, NavbarBrandProps>(function NavbarBrand(
  { href = "/", name, homeLabel = "Home", children, ...props },
  ref,
) {
  const spoken = [name, homeLabel].filter(Boolean).join(", ");
  const link = usePart(
    "a",
    "navbar-brand",
    "relative inline-flex min-h-8 min-w-0 max-w-full items-center gap-2 rounded-sm font-semibold text-foreground no-underline focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring [&_svg]:shrink-0",
    {
      ...props,
      href,
      children: (
        <>
          {Children.map(children, (child) =>
            typeof child === "string" ? (
              <span data-slot="navbar-brand-name" className="min-w-0 truncate md:max-w-[30vw]">
                {child}
              </span>
            ) : (
              child
            ),
          )}
          {spoken && (
            <span data-slot="navbar-brand-label" className="sr-only">
              {name ? spoken : `, ${spoken}`}
            </span>
          )}
        </>
      ),
    },
    ref,
  );
  // A box of its own, since the link shouldn't be pressed in the room beside it. It keeps the room of a mark.
  return (
    <div data-slot="navbar-side" className={cn("flex min-w-8 shrink", sideClasses)}>
      {link}
    </div>
  );
});

export interface NavbarContentOwnProps {
  /**
   * The name of the navigation, such as "Main". With it, it is a landmark with a list, for
   * `NavbarLink`s. Without it, it is a plain place, such as for a search field.
   */
  label?: string | undefined;
  /**
   * Where it stands: "center" is the middle of the bar, between the brand and the actions.
   * Default "start".
   */
  align?: "start" | "center" | "end" | undefined;
  /** From which width of the window on it is there: "md" is 48rem, "lg" 64rem. Default: always. */
  showFrom?: "md" | "lg" | undefined;
}
export type NavbarContentProps = NavbarContentOwnProps & PartProps<"div">;

const InListContext = createContext(false);

const aligns = {
  start: "flex-auto justify-start",
  center: "flex-auto justify-center md:flex-initial",
  end: "flex-auto justify-end",
};
const shows = { md: "max-md:hidden", lg: "max-lg:hidden" };

/** The links of the bar, or whatever else stands between the brand and the actions. */
export const NavbarContent = forwardRef<HTMLElement, NavbarContentProps>(function NavbarContent(
  { label, align = "start", showFrom, children, ...props },
  ref,
) {
  const inList = label !== undefined;
  return usePart(
    // One of the two; the props that both take are the same.
    (inList ? "nav" : "div") as "div",
    "navbar-content",
    cn("flex min-w-0 items-center gap-2", aligns[align], showFrom && shows[showFrom]),
    {
      ...props,
      children: (
        <InListContext.Provider value={inList}>
          {inList ? (
            <ul
              data-slot="navbar-list"
              className={cn(
                "m-0 flex min-w-0 list-none flex-wrap items-center gap-x-1 p-0",
                align === "center" && "justify-center",
                align === "end" && "justify-end",
              )}
            >
              {children}
            </ul>
          ) : (
            children
          )}
        </InListContext.Provider>
      ),
    },
    ref,
    { "aria-label": label, "data-align": align, "data-show-from": showFrom },
  );
});

export interface NavbarLinkOwnProps {
  /** Whether it is the current one. It wins over the bar's `path`. */
  current?: boolean | undefined;
  /**
   * Which pages it is current on: "prefix" takes those under its address too, "exact" only itself.
   * Default "prefix".
   */
  match?: "exact" | "prefix" | undefined;
}
export type NavbarLinkProps = NavbarLinkOwnProps & PartProps<"a">;

/** A link in the bar. Pass `render` to use your router's link, and `href` beside it. */
export const NavbarLink = forwardRef<HTMLElement, NavbarLinkProps>(function NavbarLink(
  { current, match, children, ...props },
  ref,
) {
  const links = useContext(LinksContext);
  if (!links) throw new Error("A NavbarLink goes inside a <Navbar>.");
  const inList = useContext(InListContext);
  const { isCurrent, mark } = useCurrentLink(links, { href: props.href, current, match });
  const link = usePart(
    "a",
    "navbar-link",
    cn(
      navItemClasses({ variant: "plain", size: "md" }),
      "w-auto shrink-0 whitespace-nowrap font-medium [&[aria-current]:not([aria-current=false])]:font-medium",
      // In forced colours the current row has a ::before, and in the row it would push the name aside.
      "forced-colors:before:absolute",
    ),
    {
      ...props,
      children: (
        <>
          {children}
          {/* In every link, for the line to glide from the last one: one that is gone is nowhere. */}
          <span
            ref={mark}
            aria-hidden="true"
            data-slot="navbar-mark"
            className="pointer-events-none absolute start-3 bottom-0.5 h-0.5 w-[calc(100%-1.5rem)] rounded-full bg-primary opacity-0 shadow-[0_0_8px_color-mix(in_oklab,var(--glow-1,transparent)_calc(var(--glow-dark,0)*80%),transparent)] forced-colors:hidden [[aria-current]:not([aria-current=false])>&]:opacity-100"
          />
        </>
      ),
    },
    ref,
    { "aria-current": isCurrent ? "page" : undefined },
  );
  return inList ? (
    <li data-slot="navbar-item" className="flex list-none">
      {link}
    </li>
  ) : (
    link
  );
});

export type NavbarActionsProps = PartProps<"div">;

/** What stands at the end and is always there: buttons, the account, the button of a Mobile Nav. */
export const NavbarActions = forwardRef<HTMLElement, NavbarActionsProps>(
  function NavbarActions(props, ref) {
    return usePart(
      "div",
      "navbar-actions",
      cn("ms-auto flex shrink-0 items-center justify-end gap-2", sideClasses),
      props,
      ref,
    );
  },
);
