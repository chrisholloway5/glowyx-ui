"use client";

import { cn } from "cn";
import { ChevronDownIcon } from "lucide-react";
import {
  Children,
  createContext,
  type EffectCallback,
  type ForwardedRef,
  Fragment,
  forwardRef,
  isValidElement,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  type CurrentLinks,
  useCurrentLink,
  useCurrentLinks,
} from "../../hooks/use-current-link.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useOverflowItems } from "../../hooks/use-overflow-items.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useScrollSpy } from "../../hooks/use-scroll-spy.js";
import { useScrollState } from "../../hooks/use-scroll-state.js";
import { useTightRow } from "../../hooks/use-tight-row.js";
import { Badge } from "./badge.js";
import { Menu, MenuContent, MenuItem, MenuLinkItem, MenuTrigger } from "./menu.js";

export interface TabNavLabels {
  /** What the button says that opens the links without room. Default "More". */
  more: string;
  /** Its name for screen readers, which holds the word on it. Default: "More, 3 pages". */
  moreName: (count: number) => string;
}

export interface TabNavOwnProps {
  /** The name of the landmark, such as "Project". Screen readers list it beside the page's others. */
  label: string;
  /**
   * The address of the page people are on, such as "/project/activity". Each link finds out from it
   * whether it is the current one; of several that fit, the longest wins.
   */
  path?: string | null | undefined;
  /**
   * For links to the sections of one long page: the ids of the sections, in their order. The link to
   * the one that people are reading is then the current one.
   */
  spy?: readonly string[] | undefined;
  /**
   * How it looks: "line" underlines the current link on a thin line, "pill" raises it on a grey
   * track, "ghost" fills it and has no track. Default "line".
   */
  variant?: "line" | "pill" | "ghost" | undefined;
  /** The height, as Button's: 32, 40 or 44px. Default "md". */
  size?: "sm" | "md" | "lg" | undefined;
  /**
   * What happens to links without room: "scroll" lets the row scroll, "menu" puts the last ones in a
   * menu, never the current one. Default "scroll".
   */
  overflow?: "scroll" | "menu" | undefined;
  /** Shares the whole width out among the links. Default false. */
  fullWidth?: boolean | undefined;
  /** The words that it writes itself, with `overflow="menu"`. */
  labels?: Partial<TabNavLabels> | undefined;
}
export type TabNavProps = TabNavOwnProps & PartProps<"nav">;

interface Nav {
  variant: "line" | "pill" | "ghost";
  size: "sm" | "md" | "lg";
  fullWidth: boolean;
  links: CurrentLinks;
  /** With `spy`: the section people are reading, `null` above the first. */
  section: string | null | undefined;
}
const NavContext = createContext<Nav | null>(null);

function useNav(): Nav {
  const nav = useContext(NavContext);
  if (!nav) throw new Error("A TabNavLink goes inside a <TabNav>.");
  return nav;
}

/** Where a link is drawn, and whom it tells that it has become the current one. */
interface Place {
  as: "row" | "menu";
  /** For the item around it, in a row that hides some. */
  itemRef?: ((element: HTMLElement | null) => void) | undefined;
  itemClass?: string | undefined;
  /** Returns how it is taken back. */
  onCurrent?: ((item: HTMLElement) => ReturnType<EffectCallback>) | undefined;
}
const PlaceContext = createContext<Place>({ as: "row" });

const rowClasses = {
  // It lies on the line under the row, and the mark of the current link covers that.
  line: "-mb-px gap-1",
  pill: "gap-1 rounded-(--glowyx-tab-nav-radius,var(--glowyx-radius-control,calc(var(--radius)*4))) bg-muted p-1 forced-colors:border forced-colors:border-[CanvasText]",
  ghost: "gap-1",
};

const row = ({ variant, fullWidth }: Nav) =>
  cn(
    // `isolate` keeps the mark, which is below every text, above the track.
    "relative isolate m-0 flex min-w-0 max-w-full list-none items-center p-0",
    rowClasses[variant],
    fullWidth ? "w-full" : variant === "pill" && "w-fit",
  );

/** The children, out of their fragments. */
function flatten(children: ReactNode): ReactNode[] {
  return Children.toArray(children).flatMap<ReactNode>((child) =>
    isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment
      ? flatten(child.props.children).map((inner, i) => (
          <Fragment key={`${child.key}${isValidElement(inner) ? inner.key : i}`}>{inner}</Fragment>
        ))
      : [child],
  );
}

/** Reads along with the page. A part of its own, so that only a row with `spy` watches the page. */
function Spy({
  ids,
  onSection,
}: {
  ids: readonly string[];
  onSection: (section: string | null) => void;
}) {
  const { active } = useScrollSpy({ ids });
  useIsomorphicLayoutEffect(() => onSection(active), [active, onSection]);
  return null;
}

/**
 * A landmark with a row of links that look like tabs, for the pages of one thing. Tabs swap panels in
 * a page; these change the address. Put `TabNavLink`s in it.
 */
export const TabNav = forwardRef<HTMLElement, TabNavProps>(function TabNav(
  {
    label,
    path,
    spy,
    variant = "line",
    size = "md",
    overflow = "scroll",
    fullWidth = false,
    labels,
    children,
    ...props
  },
  ref,
) {
  const links = useCurrentLinks(path, children);
  const [active, setActive] = useState<string | null>(null);
  const section = spy ? active : undefined;
  const nav = useMemo<Nav>(
    () => ({ variant, size, fullWidth, links, section }),
    [variant, size, fullWidth, links, section],
  );
  return usePart(
    "nav",
    "tab-nav",
    cn("min-w-0 max-w-full", variant === "line" && "border-border border-b"),
    {
      ...props,
      children: (
        <NavContext.Provider value={nav}>
          {spy && <Spy ids={spy} onSection={setActive} />}
          {overflow === "menu" ? (
            <MenuRow labels={labels}>{children}</MenuRow>
          ) : (
            <ScrollRow>{children}</ScrollRow>
          )}
        </NavContext.Provider>
      ),
    },
    ref,
    { "aria-label": label, "data-variant": variant, "data-size": size },
  );
});

/** The room that the fading edge takes, and what a link is kept clear of it. In px. */
const FADE = 32;

function ScrollRow({ children }: { children: ReactNode }) {
  const nav = useNav();
  const list = useRef<HTMLUListElement>(null);
  const { atStart, atEnd, overflowing } = useScrollState({ target: list, axis: "x" });
  const still = useReducedMotion();
  // While the page starts, the current link is simply there.
  const settled = useRef(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      settled.current = true;
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const place = useMemo<Place>(
    () => ({
      as: "row",
      // By hand, as scrollIntoView moves the page too.
      onCurrent(item) {
        const box = list.current;
        if (!box) return;
        const [around, own] = [box.getBoundingClientRect(), item.getBoundingClientRect()];
        if (own.left >= around.left + FADE && own.right <= around.right - FADE) return;
        const left = (own.left + own.right - around.left - around.right) / 2;
        const behavior = settled.current && !still ? "smooth" : "instant";
        box.scrollBy?.({ left, behavior });
      },
    }),
    [still],
  );

  return (
    <PlaceContext.Provider value={place}>
      <ul
        ref={list}
        data-slot="tab-nav-list"
        data-overflowing={overflowing ? "" : undefined}
        data-before={atStart ? undefined : ""}
        data-after={atEnd ? undefined : ""}
        className={cn(
          row(nav),
          "overflow-x-auto scroll-px-8 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden print:flex-wrap",
          "[--glowyx-tab-nav-after:0px] [--glowyx-tab-nav-before:0px] data-after:[--glowyx-tab-nav-after:2rem] data-before:[--glowyx-tab-nav-before:2rem]",
          "not-forced-colors:data-overflowing:[mask-image:linear-gradient(to_right,transparent,#000_var(--glowyx-tab-nav-before),#000_calc(100%-var(--glowyx-tab-nav-after)),transparent)] not-forced-colors:data-overflowing:rtl:[mask-image:linear-gradient(to_left,transparent,#000_var(--glowyx-tab-nav-before),#000_calc(100%-var(--glowyx-tab-nav-after)),transparent)]",
        )}
      >
        {children}
      </ul>
    </PlaceContext.Provider>
  );
}

function MenuRow({ labels, children }: { labels: TabNavOwnProps["labels"]; children: ReactNode }) {
  const nav = useNav();
  const all = flatten(children);
  const [current, setCurrent] = useState<number | null>(null);
  const list = useRef<HTMLElement | null>(null);
  useTightRow(list, "tab-nav-more-item");
  const { ref, itemRef, moreRef, hidden } = useOverflowItems({
    count: all.length,
    // The page people are on keeps its place in the row.
    priority: (index) => (index === current ? Infinity : 0),
  });
  const tight = hidden.size > 0 && hidden.size >= all.length - (current === null ? 0 : 1);
  const setList = useCallback(
    (element: HTMLElement | null) => {
      list.current = element;
      ref(element);
    },
    [ref],
  );
  const more = labels?.more ?? "More";
  const count = hidden.size;
  return (
    <ul
      ref={setList}
      data-slot="tab-nav-list"
      className={cn(
        row(nav),
        nav.variant === "pill" && "w-full",
        nav.fullWidth && "justify-between",
        // Until the first measure, and for a frame while the window is dragged.
        "overflow-clip noscript:flex-wrap print:flex-wrap",
      )}
    >
      {all.map((child, index) => (
        <MenuRowItem
          key={isValidElement(child) ? child.key : index}
          index={index}
          itemRef={itemRef(index)}
          itemClass={cn(
            // Those that have grown fill the row at any width, and no other would ever come back.
            count > 0 && "flex-none",
            tight &&
              (index === current ? "min-w-0 flex-initial" : "min-w-(--glowyx-tight-row-hold)"),
          )}
          setCurrent={setCurrent}
        >
          {child}
        </MenuRowItem>
      ))}
      {count > 0 && (
        <li
          ref={moreRef}
          data-slot="tab-nav-more-item"
          className="flex-none list-none print:hidden"
        >
          <Menu>
            <MenuTrigger
              data-slot="tab-nav-more"
              aria-label={
                labels?.moreName?.(count) ?? `${more}, ${count} ${count === 1 ? "page" : "pages"}`
              }
              className={cn(linkClasses(nav), "data-popup-open:text-foreground")}
            >
              {more}
              <ChevronDownIcon
                aria-hidden="true"
                data-slot="tab-nav-more-icon"
                className="-me-1 size-4"
              />
            </MenuTrigger>
            <MenuContent align="end">
              <PlaceContext.Provider value={inMenu}>
                {all.filter((_, index) => hidden.has(index))}
              </PlaceContext.Provider>
            </MenuContent>
          </Menu>
        </li>
      )}
    </ul>
  );
}

const inMenu: Place = { as: "menu" };

function MenuRowItem({
  index,
  itemRef,
  itemClass,
  setCurrent,
  children,
}: {
  index: number;
  itemRef: (element: HTMLElement | null) => void;
  itemClass: string;
  setCurrent: (update: (now: number | null) => number | null) => void;
  children: ReactNode;
}) {
  const onCurrent = useCallback(() => {
    setCurrent(() => index);
    return () => setCurrent((now) => (now === index ? null : now));
  }, [index, setCurrent]);
  const place = useMemo<Place>(
    () => ({
      as: "row",
      itemRef,
      // On paper there is no menu to open, so every link is there.
      itemClass: cn("print:static! print:visible!", itemClass),
      onCurrent,
    }),
    [itemRef, itemClass, onCurrent],
  );
  return <PlaceContext.Provider value={place}>{children}</PlaceContext.Provider>;
}

const sizes = {
  sm: "gap-1.5 text-[0.8125rem]/5",
  md: "gap-2 text-sm/5",
  lg: "gap-2 text-base/6",
};

const heights = {
  line: {
    sm: "min-h-(--glowyx-control-sm,--spacing(8)) px-2.5",
    md: "min-h-(--glowyx-control-md,--spacing(10)) px-3",
    lg: "min-h-(--glowyx-control-lg,--spacing(11)) px-4",
  },
  // The track adds 8px of its own.
  pill: { sm: "min-h-6 px-2.5", md: "min-h-8 px-3.5", lg: "min-h-9 px-4" },
  ghost: {
    sm: "min-h-(--glowyx-control-sm,--spacing(8)) px-2.5",
    md: "min-h-(--glowyx-control-md,--spacing(10)) px-3.5",
    lg: "min-h-(--glowyx-control-lg,--spacing(11)) px-4",
  },
};

const linkClasses = ({ variant, size }: Nav) =>
  cn(
    "relative box-border flex w-full min-w-0 max-w-full cursor-(--glowyx-cursor-action,pointer) items-center justify-center whitespace-nowrap font-medium text-muted-foreground no-underline pointer-coarse:min-h-11",
    "transition-colors duration-150 motion-reduce:transition-none [:where(&:not([data-disabled]))]:hover:text-foreground aria-[current]:text-foreground",
    // Inside the link, as the row cuts off what is outside of it.
    "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-inset focus-visible:ring-ring",
    "data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-disabled:opacity-50 forced-colors:data-disabled:text-[GrayText] forced-colors:data-disabled:opacity-100",
    "[&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0",
    variant === "line"
      ? "rounded-t-sm"
      : "rounded-(--glowyx-tab-nav-radius,var(--glowyx-radius-control,calc(var(--radius)*4)))",
    variant === "ghost" &&
      "[:where(&:not([data-disabled],[aria-current]))]:hover:bg-muted data-popup-open:bg-muted",
    sizes[size],
    heights[variant][size],
  );

const shortLine =
  "-z-1 inset-0 rounded-[inherit] after:absolute after:inset-x-3 after:bottom-0.5 after:h-0.5 after:rounded-full after:bg-(--glowyx-tab-nav-fill,--theme(--color-primary)) [[data-size=sm]_&]:after:bottom-0 forced-colors:after:bg-[Highlight]";

const markClasses = {
  line: "inset-x-0 bottom-0 h-0.5 bg-(--glowyx-tab-nav-fill,--theme(--color-primary)) shadow-[0_0_8px_color-mix(in_oklab,var(--glow-1,transparent)_calc(var(--glow-dark,0)*80%),transparent)] forced-colors:bg-[Highlight]",
  pill: cn(shortLine, "bg-background shadow-foreground/6 shadow-xs"),
  ghost: cn(shortLine, "bg-primary/10"),
};

export interface TabNavLinkOwnProps {
  /** Whether it is the current page. It wins over the row's `path`. */
  current?: boolean | undefined;
  /**
   * Which pages it is current on: "prefix" takes those under its address too, "exact" only itself.
   * Default "prefix".
   */
  match?: "exact" | "prefix" | undefined;
  /** Stands before the text, hidden from screen readers. */
  icon?: ReactNode | undefined;
  /** Dims it and takes it out of use. It then ignores `render` and `onClick`. */
  disabled?: boolean | undefined;
}
export type TabNavLinkProps = TabNavLinkOwnProps & PartProps<"a">;

/** Bare text in an element of its own, which ends in an ellipsis when there is no room. */
function withText(children: ReactNode): ReactNode[] {
  const nodes: ReactNode[] = [];
  let text = "";
  const endText = () => {
    if (text.trim()) {
      nodes.push(
        <span key={`text-${nodes.length}`} data-slot="tab-nav-text" className="min-w-0 truncate">
          {text}
        </span>,
      );
    }
    text = "";
  };
  for (const child of Children.toArray(children)) {
    if (typeof child === "string" || typeof child === "number") text += child;
    else {
      endText();
      nodes.push(child);
    }
  }
  endText();
  return nodes;
}

/** Whether a link leads to the section of the page. */
function leadsTo(href: string | undefined, section: string | null): boolean {
  const hash = href?.split("#")[1];
  return !!hash && section !== null && (hash === section || hash === encodeURIComponent(section));
}

/**
 * A link to a page, or with `spy` to a section. Pass `render` to use your router's link, and `href`
 * beside it, which finds out whether it is current.
 */
export const TabNavLink = forwardRef<HTMLElement, TabNavLinkProps>(function TabNavLink(props, ref) {
  return useContext(PlaceContext).as === "menu" ? (
    <MenuLink {...props} ref={ref} />
  ) : (
    <RowLink {...props} ref={ref} />
  );
});

const content = (icon: ReactNode, children: ReactNode) => (
  <>
    {icon != null && icon !== false && (
      <span aria-hidden="true" data-slot="tab-nav-icon" className="inline-flex shrink-0">
        {icon}
      </span>
    )}
    {withText(children)}
  </>
);

const RowLink = forwardRef<HTMLElement, TabNavLinkProps>(function RowLink(
  { current, match, icon, disabled = false, render, onClick, href, children, ...props },
  ref,
) {
  const nav = useNav();
  const { itemRef, itemClass, onCurrent } = useContext(PlaceContext);
  const spied = nav.section !== undefined;
  const { isCurrent, mark } = useCurrentLink(nav.links, {
    href,
    match,
    current: current ?? (nav.section === undefined ? undefined : leadsTo(href, nav.section)),
  });
  const item = useRef<HTMLLIElement | null>(null);
  const setItem = useCallback(
    (element: HTMLLIElement | null) => {
      item.current = element;
      itemRef?.(element);
    },
    [itemRef],
  );
  useIsomorphicLayoutEffect(() => {
    if (isCurrent && item.current) return onCurrent?.(item.current);
  }, [isCurrent, onCurrent]);

  // Out of use it is always our own <a>: a router's link would bring its address along.
  const inUse = {
    ...(render === undefined ? {} : { render }),
    ...(onClick === undefined ? {} : { onClick }),
    ...(href === undefined ? {} : { href }),
  };
  const outOfUse = { role: "link", tabIndex: -1, "aria-disabled": true, "data-disabled": "" };
  const link = usePart(
    "a",
    "tab-nav-link",
    linkClasses(nav),
    {
      ...props,
      ...(disabled ? outOfUse : inUse),
      children: (
        <>
          <span
            ref={mark}
            aria-hidden="true"
            data-slot="tab-nav-mark"
            className={cn(
              "pointer-events-none absolute opacity-0 [[aria-current]>&]:opacity-100",
              markClasses[nav.variant],
            )}
          />
          {content(icon, children)}
        </>
      ),
    },
    ref,
    { "aria-current": isCurrent ? (spied ? "location" : "page") : undefined },
  );
  return (
    <li
      ref={setItem}
      data-slot="tab-nav-item"
      className={cn("list-none", nav.fullWidth ? "flex-[1_0_auto]" : "flex-none", itemClass)}
    >
      {link}
    </li>
  );
});

/** The current page is never in the menu, so nobody has to ask whether it is this one. */
const MenuLink = forwardRef<HTMLElement, TabNavLinkProps>(function MenuLink(
  // eslint-disable-next-line -- it is only kept out of the rest
  { current: _current, match: _match, icon, disabled, className: _tab, children, ...props },
  ref,
) {
  if (disabled) {
    return (
      <MenuItem disabled data-slot="tab-nav-menu-link" ref={ref as ForwardedRef<HTMLDivElement>}>
        {content(icon, children)}
      </MenuItem>
    );
  }
  return (
    <MenuLinkItem
      {...(props as object)}
      data-slot="tab-nav-menu-link"
      ref={ref as ForwardedRef<HTMLAnchorElement>}
    >
      {content(icon, children)}
    </MenuLinkItem>
  );
});

export interface TabNavCountOwnProps {
  /** The count. 0 is shown, `null` isn't. */
  value: number | null | undefined;
  /** The highest number that is written out: above it stands "99+", read out in full. Default 99. */
  max?: number | undefined;
  /** What a screen reader reads for it, such as "12 open". Default: the count in full. */
  label?: string | undefined;
  /** The language of the number. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
}
export type TabNavCountProps = TabNavCountOwnProps & Omit<PartProps<"span">, "value" | "children">;

/** A count after the text of a `TabNavLink`. */
export const TabNavCount = forwardRef<HTMLElement, TabNavCountProps>(function TabNavCount(
  { value, max = 99, label, locale: ownLocale, className, ...props },
  ref,
) {
  const locale = useFormatLocale(ownLocale);
  const inMenu = useContext(PlaceContext).as === "menu";
  if (value === null || value === undefined) return null;
  const format = new Intl.NumberFormat(locale);
  return (
    <Badge
      ref={ref}
      data-slot="tab-nav-count"
      variant="secondary"
      className={cn(
        "min-w-5 justify-center bg-foreground/8 px-1.5 py-0 text-inherit [[aria-current]_&]:bg-primary/12 [[aria-current]_&]:text-[color-mix(in_oklab,--theme(--color-primary)_75%,--theme(--color-foreground))]",
        inMenu && "ms-auto",
        className,
      )}
      {...props}
    >
      <span aria-hidden="true" suppressHydrationWarning>
        {value > max ? `${format.format(max)}+` : format.format(value)}
      </span>
      <span data-slot="tab-nav-count-name" className="sr-only" suppressHydrationWarning>
        , {label ?? format.format(value)}
      </span>
    </Badge>
  );
});
