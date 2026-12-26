"use client";

import { cn } from "cn";
import {
  Children,
  type CSSProperties,
  createContext,
  Fragment,
  forwardRef,
  isValidElement,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type RefObject,
  useCallback,
  useContext,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import {
  type CurrentLinks,
  useCurrentLink,
  useCurrentLinks,
} from "../../hooks/use-current-link.js";
import { useIsCut } from "../../hooks/use-is-cut.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { isCurrentPath } from "../../lib/nav-item-classes.js";
import { Badge } from "./badge.js";
import { BottomNav, BottomNavItem } from "./bottom-nav.js";
import { ScrollFade } from "./scroll-fade.js";
import { Sidebar, type SidebarProps, SidebarRail, useSidebar } from "./sidebar.js";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip.js";

export interface NavRailOwnProps {
  /** The name of the navigation, and of the drawer on a phone. Default "Main". */
  label?: string | undefined;
  /**
   * The address of the page people are on, such as "/mail/inbox". Items find out from it whether they
   * are the current one, and an area whose `value` is an address shows its panel.
   */
  path?: string | null | undefined;
  /** The area whose panel shows, when you hold that yourself. `null` for none. */
  value?: string | null | undefined;
  /** The area whose panel shows at first, where `path` doesn't tell. */
  defaultValue?: string | null | undefined;
  /** Called with the `value` of the area that somebody chose. */
  onValueChange?: ((value: string) => void) | undefined;
  /** "always" has the names below the icons, "tooltip" shows them beside the pointer. Default "always". */
  labels?: "always" | "tooltip" | undefined;
  /** How wide the column of icons is: "md" 4rem, "lg" 5rem. Default "md". */
  size?: "md" | "lg" | undefined;
  /** The side of the page it stands at. Default "start". */
  side?: "start" | "end" | undefined;
  /** Whether the second column is there, when you hold that yourself. */
  panelOpen?: boolean | undefined;
  /** Whether the second column is there at first. Default true. */
  defaultPanelOpen?: boolean | undefined;
  /** Called when somebody folds the second column or brings it back. */
  onPanelOpenChange?: ((open: boolean) => void) | undefined;
  /** How wide the second column is. Default "15rem". */
  panelWidth?: `${number}rem` | undefined;
  /** Whether people can drag the edge of the second column. Default false. */
  resizable?: boolean | undefined;
  /** What dragging that edge does, for screen readers. Default "Resize panel". */
  resizeLabel?: string | undefined;
  /**
   * What it is in a narrow window: "drawer" is opened by a `SidebarTrigger`. "bottom" adds a Bottom Nav
   * with its items; those with a panel open the drawer. Default "drawer".
   */
  phone?: "drawer" | "bottom" | undefined;
  /** Below which width of the window that is: "md" is 48rem, "lg" 64rem. Default "md". */
  drawerBelow?: "md" | "lg" | undefined;
  /** Tells several sidebars of one page apart, as Sidebar has it. Default "main". */
  name?: string | undefined;
  /** For `phone="bottom"`: the element that scrolls, when it isn't the page. */
  target?: RefObject<HTMLElement | null> | undefined;
}
export type NavRailProps = NavRailOwnProps &
  Omit<
    SidebarProps,
    keyof NavRailOwnProps | "variant" | "folds" | "width" | "minWidth" | "maxWidth" | "peek"
  >;

interface Rail {
  label: string;
  path: string | null | undefined;
  links: CurrentLinks;
  /** The chosen area, whether or not its panel is there. */
  area: string | null;
  /** The area whose panel is seen. */
  shown: string | null;
  /** The areas that have a panel. */
  panels: readonly string[];
  labels: "always" | "tooltip";
  size: "md" | "lg";
  side: "start" | "end";
  /** In a drawer without a panel there is room for the names beside the icons. */
  rows: boolean;
  /** Whether this is the second drawing of the children, as a Bottom Nav. */
  bar: boolean;
  drawerBelow: "md" | "lg";
  resizable: boolean;
  target: RefObject<HTMLElement | null> | undefined;
  panelId: (value: string) => string;
  press: (value: string) => void;
  addPanel: (value: string) => () => void;
}
const RailContext = createContext<Rail | null>(null);
const InListContext = createContext(false);

function useRail(part: string): Rail {
  const rail = useContext(RailContext);
  if (!rail) throw new Error(`${part} goes inside a <NavRail>.`);
  return rail;
}

/** The panels written straight into the rail: a server draws it before any of them can speak. */
function panelsIn(nodes: ReactNode): string[] {
  return Children.toArray(nodes).flatMap((child) => {
    if (!isValidElement<{ value?: unknown; children?: ReactNode }>(child)) return [];
    if (child.type === Fragment) return panelsIn(child.props.children);
    return typeof child.props.value === "string" ? [child.props.value] : [];
  });
}

/** The items stand one level down, in the parts. */
const insideParts = (nodes: ReactNode): ReactNode[] =>
  Children.toArray(nodes).flatMap((part) =>
    isValidElement<{ children?: ReactNode }>(part) ? Children.toArray(part.props.children) : [],
  );

const isAddress = (value: string | undefined) => value?.startsWith("/") === true;

/** The area the page is in: of several that fit, the longest address wins. */
const areaOf = (panels: readonly string[], path: string | null | undefined) =>
  panels
    .filter((value) => isAddress(value) && isCurrentPath(value, path))
    .sort((a, b) => b.length - a.length)[0];

const railWidth = { md: 4, lg: 5 };

/**
 * A slim column of icons with short names, and a second column for the chosen area. It is a Sidebar, so
 * it goes into a SidebarProvider or the body of an App Shell.
 */
export const NavRail = forwardRef<HTMLElement, NavRailProps>(function NavRail(
  {
    label = "Main",
    path,
    value,
    defaultValue = null,
    onValueChange,
    labels = "always",
    size = "md",
    side = "start",
    panelOpen,
    defaultPanelOpen = true,
    onPanelOpenChange,
    panelWidth = "15rem",
    resizable = false,
    resizeLabel = "Resize panel",
    phone = "drawer",
    drawerBelow = "md",
    name = "main",
    target,
    style,
    children,
    ...props
  },
  ref,
) {
  const id = useId();
  const sidebar = useSidebar(name);
  const items = insideParts(children);
  const links = useCurrentLinks(path, items);
  // The bar has the same items once more, and only one of each two can win.
  const barLinks = useCurrentLinks(path, items);

  const [told, setTold] = useState<readonly string[] | null>(null);
  const panels = told ?? panelsIn(children);
  const addPanel = useCallback((next: string) => {
    setTold((last) => [...(last ?? []), next]);
    return () => setTold((last) => (last ?? []).filter((each) => each !== next));
  }, []);

  // What somebody pressed holds until the page is another one.
  const [chosen, setChosen] = useState<string | null>(null);
  const [seen, setSeen] = useState(path);
  const fromPath = areaOf(panels, path);
  if (seen !== path) {
    setSeen(path);
    if (chosen !== null && (fromPath !== undefined || isAddress(chosen))) setChosen(null);
  }
  const area = value === undefined ? (chosen ?? fromPath ?? defaultValue) : value;
  const [isOpen, setOpen] = useControllableState({
    value: panelOpen,
    defaultValue: defaultPanelOpen,
    onValueChange: onPanelOpenChange,
    name: "panelOpen",
  });
  const shown = area !== null && isOpen && panels.includes(area) ? area : null;

  const choose = (next: string) => {
    if (next === area) return;
    if (value === undefined) setChosen(next);
    onValueChange?.(next);
  };
  const press = useStableCallback((next: string) => {
    if (next === area && panels.includes(next)) return setOpen(!isOpen);
    choose(next);
    if (panels.includes(next) && !isOpen) setOpen(true);
  });
  const pressInBar = useStableCallback((next: string) => {
    choose(next);
    if (!panels.includes(next)) return;
    if (!isOpen) setOpen(true);
    sidebar.setOpen(true);
  });

  const rows = sidebar.drawer && shown === null;
  const known = panels.join("\n");
  // biome-ignore lint/correctness/useExhaustiveDependencies: `known` stands for the panels, a new list each time.
  const rail = useMemo<Rail>(
    () => ({
      label,
      path,
      links,
      area,
      shown,
      panels,
      labels,
      size,
      side,
      rows,
      bar: false,
      drawerBelow,
      resizable,
      target,
      // An id has no white space, or aria-controls would name several.
      panelId: (each) => `${id}${each.replace(/\s/g, "_")}`,
      press,
      addPanel,
    }),
    // eslint-disable-next-line -- `known` stands for the panels, which are a new list each time
    [
      label,
      path,
      links,
      area,
      shown,
      known,
      labels,
      size,
      side,
      rows,
      drawerBelow,
      resizable,
      target,
      id,
      press,
      addPanel,
    ],
  );

  const slim = railWidth[size];
  const wide = Number.parseFloat(panelWidth);
  const canDrag = resizable && shown !== null;
  return (
    <TooltipProvider>
      <Sidebar
        ref={ref}
        {...props}
        name={name}
        label={label}
        side={side}
        folds="never"
        variant="flush"
        drawerBelow={drawerBelow}
        width={`${shown === null ? slim : slim + wide}rem`}
        minWidth={`${slim + Math.min(wide, 12)}rem`}
        maxWidth={`${slim + Math.max(wide, 24)}rem`}
        resizable={canDrag}
        style={
          {
            "--glowyx-sidebar-drawer": "20rem",
            "--glowyx-nav-rail": `${slim}rem`,
            "--glowyx-nav-rail-panel": panelWidth,
            ...style,
          } as CSSProperties
        }
      >
        <div
          data-slot="nav-rail"
          data-size={size}
          data-labels={labels}
          data-side={side}
          data-panel-open={shown === null ? undefined : ""}
          data-rows={rows ? "" : undefined}
          className={cn(
            "grid min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)_auto] overflow-clip",
            // The shade of the first column, behind its three parts.
            "before:pointer-events-none before:row-[1/-1] before:bg-muted/70",
            rows
              ? "grid-cols-[minmax(0,1fr)] before:hidden"
              : side === "start"
                ? "grid-cols-[var(--glowyx-nav-rail)_minmax(0,1fr)] before:col-start-1"
                : "grid-cols-[minmax(0,1fr)_var(--glowyx-nav-rail)] before:col-start-2",
          )}
        >
          <RailContext.Provider value={rail}>{children}</RailContext.Provider>
        </div>
        {canDrag && <SidebarRail label={resizeLabel} />}
      </Sidebar>
      {phone === "bottom" && (
        <RailContext.Provider value={{ ...rail, links: barLinks, bar: true, press: pressInBar }}>
          {children}
        </RailContext.Provider>
      )}
    </TooltipProvider>
  );
});

/** Which column the parts of the rail stand in. */
const columnOf = ({ side, rows }: Rail) =>
  side === "start" || rows ? "col-start-1" : "col-start-2";

export type NavRailHeaderProps = PartProps<"div">;

/** Stays above the items: a logo, or a switch between workspaces. */
export const NavRailHeader = forwardRef<HTMLElement, NavRailHeaderProps>(
  function NavRailHeader(props, ref) {
    const rail = useRail("A NavRailHeader");
    const header = usePart(
      "div",
      "nav-rail-header",
      cn(
        "row-start-1 flex min-w-0 flex-col gap-2 py-3",
        rail.rows ? "items-start px-4" : "items-center",
        columnOf(rail),
      ),
      props,
      ref,
    );
    return rail.bar ? null : header;
  },
);

export type NavRailContentProps = PartProps<"nav">;

/** The navigation itself, for the `NavRailItem`s. It scrolls when they don't fit the height. */
export const NavRailContent = forwardRef<HTMLElement, NavRailContentProps>(function NavRailContent(
  { children, ...props },
  ref,
) {
  const rail = useRail("A NavRailContent");
  const nav = usePart(
    "nav",
    "nav-rail-content",
    cn(
      // A scrollbar would take a quarter of the room.
      "row-start-2 min-w-0 overscroll-contain [scrollbar-width:none]",
      columnOf(rail),
    ),
    {
      ...props,
      children: (
        <InListContext.Provider value={true}>
          <ul data-slot="nav-rail-list" className="m-0 flex list-none flex-col gap-1 p-0 py-2">
            {children}
          </ul>
        </InListContext.Provider>
      ),
    },
    ref,
    { "aria-label": rail.label },
  );
  if (rail.bar) {
    return (
      <BottomNav
        label={rail.label}
        path={rail.path}
        hideFrom={rail.drawerBelow}
        target={rail.target}
        // It stands beside the page and not at its end, where something sticky would have to be.
        className="inset-x-0 data-sticky:fixed"
      >
        {children}
      </BottomNav>
    );
  }
  return <ScrollFade size={6} render={nav} />;
});

export type NavRailFooterProps = PartProps<"div">;

/** Stays below the items: settings and the account. `NavRailItem`s go here too. */
export const NavRailFooter = forwardRef<HTMLElement, NavRailFooterProps>(
  function NavRailFooter(props, ref) {
    const rail = useRail("A NavRailFooter");
    const footer = usePart(
      "div",
      "nav-rail-footer",
      cn(
        "row-start-3 flex min-w-0 flex-col gap-1 py-2",
        rail.rows ? "items-start px-4 *:data-[slot=nav-rail-item]:-mx-4" : "items-center",
        columnOf(rail),
      ),
      props,
      ref,
    );
    return rail.bar ? null : footer;
  },
);

export interface NavRailItemOwnProps {
  /** Its name, short enough for two lines. Read out also where only the icon shows. */
  label: string;
  /** Its icon, hidden from screen readers. Without one it shows the first two letters of its name. */
  icon?: ReactNode | undefined;
  /** Its address, which makes it a link. */
  href?: string | undefined;
  /**
   * The area it stands for: it is then a button that shows the `NavRailPanel` with the same value. Such as
   * "/mail", which also finds the area from `path`, or any word.
   */
  value?: string | undefined;
  /** Whether the page belongs to it. It wins over the rail's `path`. */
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
export type NavRailItemProps = NavRailItemOwnProps &
  Omit<PartProps<"a">, keyof NavRailItemOwnProps | "children">;

const itemClasses = cn(
  "group/nav-rail-item relative box-border flex w-full min-w-0 shrink-0 cursor-(--glowyx-cursor-action,pointer) select-none font-medium text-muted-foreground no-underline",
  "transition-colors duration-150 motion-reduce:transition-none hover:text-foreground aria-expanded:text-foreground [&[aria-current]:not([aria-current=false])]:text-foreground",
  // Inside it: the rail cuts off what is outside.
  "rounded-md focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-inset focus-visible:ring-ring",
  "[&_svg:not([class*='size-'])]:size-5.5 [&_svg]:pointer-events-none [&_svg]:shrink-0",
);

const letters = (label: string) => [...label.trim()].slice(0, 2).join("");

/**
 * One place in the rail: a link with an `href`, or with a `value` a button that shows the panel of its
 * area and folds it when it is pressed again. Pass `render` to use your router's link.
 */
export const NavRailItem = forwardRef<HTMLElement, NavRailItemProps>(function NavRailItem(
  { label, icon, href, value, current, match, badge, badgeLabel, onClick, ...props },
  forwardedRef,
) {
  const rail = useRail("A NavRailItem");
  const inList = useContext(InListContext);
  const isLink = href !== undefined;
  const { isCurrent } = useCurrentLink(rail.links, {
    href: isLink ? href : isAddress(value) ? value : undefined,
    current,
    match,
  });
  const hasPanel = !isLink && value !== undefined && rail.panels.includes(value);
  const isShown = hasPanel && value === rail.shown;
  // Without a panel and without an address, the chosen one is where people are.
  const isHere = isCurrent || (!isLink && !hasPanel && value !== undefined && value === rail.area);
  const isFilled = isShown || (isHere && rail.shown === null);
  const isIconOnly = rail.labels === "tooltip" && !rail.rows;
  const { ref: name, cut } = useIsCut({ axis: "block", disabled: isIconOnly || rail.rows });
  const count = typeof badge === "number" && badge > 0 ? badge : undefined;
  const hasBadge = badge === true || count !== undefined;
  const sign = icon ?? (
    <span data-slot="nav-rail-letters" className="font-semibold text-sm">
      {letters(label)}
    </span>
  );

  const press = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (event.defaultPrevented || isLink || value === undefined) return;
    // In the bar this is for the rail to do, and not for Bottom Nav.
    event.preventDefault();
    rail.press(value);
  };

  const item = usePart(
    // One of the two; the props that both take are the same.
    (isLink ? "a" : "button") as "a",
    "nav-rail-item",
    cn(
      itemClasses,
      rail.rows
        ? "min-h-11 flex-row items-center gap-2 px-2 py-1 text-start text-sm/5"
        : cn(
            "flex-col items-center justify-center gap-0.5 px-1 py-1 text-center",
            rail.size === "md" ? "text-[0.6875rem]/3.5" : "text-xs/4",
          ),
      isFilled && "font-semibold",
    ),
    {
      ...props,
      ...(isLink ? { href } : {}),
      onClick: press,
      children: (
        <>
          {isHere && (
            <span
              aria-hidden="true"
              data-slot="nav-rail-mark"
              className={cn(
                "pointer-events-none absolute w-0.75 bg-(--glowyx-nav-rail-fill,--theme(--color-primary)) shadow-[0_0_8px_color-mix(in_oklab,var(--glow-1,transparent)_calc(var(--glow-dark,0)*80%),transparent)] forced-colors:bg-[Highlight]",
                rail.rows ? "inset-y-3" : "top-2 h-6",
                rail.side === "start" ? "start-0 rounded-e-full" : "end-0 rounded-s-full",
              )}
            />
          )}
          <span
            data-slot="nav-rail-icon"
            className={cn(
              "relative inline-flex h-8 shrink-0 items-center justify-center rounded-[calc(var(--radius)*1.25)] transition-colors duration-150 motion-reduce:transition-none",
              rail.size === "md" ? "w-11" : "w-14",
              isFilled
                ? "bg-[color-mix(in_oklab,var(--glowyx-nav-rail-fill,--theme(--color-primary))_14%,transparent)] text-primary forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:forced-color-adjust-none"
                : "group-hover/nav-rail-item:bg-foreground/6",
            )}
          >
            <span aria-hidden="true" data-slot="nav-rail-glyph" className="inline-flex">
              {sign}
            </span>
            {hasBadge &&
              (count === undefined ? (
                <span
                  aria-hidden="true"
                  data-slot="nav-rail-dot"
                  className="absolute start-[calc(50%+0.375rem)] top-0.5 size-2.5 rounded-full border-2 border-background bg-primary forced-colors:bg-[CanvasText]"
                />
              ) : (
                <Badge
                  aria-hidden="true"
                  data-slot="nav-rail-badge"
                  className="absolute start-[calc(50%+0.125rem)] -top-0.5 h-4 min-w-4 justify-center px-1 py-0 text-[0.625rem]/4"
                >
                  {count > 99 ? "99+" : count}
                </Badge>
              ))}
          </span>
          <span
            ref={name}
            data-slot="nav-rail-label"
            className={
              isIconOnly
                ? "sr-only"
                : cn("max-w-full hyphens-auto wrap-anywhere", !rail.rows && "line-clamp-2")
            }
          >
            {label}
          </span>
          {hasBadge && (
            <span data-slot="nav-rail-badge-name" className="sr-only">
              , {badgeLabel ?? (count === undefined ? "new" : `${count} new`)}
            </span>
          )}
        </>
      ),
    },
    forwardedRef,
    {
      "aria-current": isHere ? (isLink ? "page" : "true") : undefined,
      "data-shown": isShown ? "" : undefined,
      ...(isLink ? {} : { type: "button" }),
      ...(hasPanel ? { "aria-expanded": isShown, "aria-controls": rail.panelId(value) } : {}),
    },
  );

  if (rail.bar) {
    return (
      <BottomNavItem
        {...props}
        // An id stands in the page once, and the looks are those of the bar.
        id={undefined}
        className={undefined}
        style={undefined}
        label={label}
        icon={sign}
        current={isHere || (hasPanel && value === rail.area && rail.path == null)}
        badge={badge}
        badgeLabel={badgeLabel}
        match={match}
        onClick={press}
        {...(isLink ? { href } : {})}
        {...(hasPanel ? { "aria-haspopup": "dialog" as const } : {})}
      />
    );
  }
  const named = (
    <Named name={label} side={rail.side} disabled={!isIconOnly && !cut}>
      {item}
    </Named>
  );
  return inList ? (
    <li data-slot="nav-rail-place" className="flex min-w-0 list-none">
      {named}
    </li>
  ) : (
    named
  );
});

/** Repeats a name that isn't seen, or not all of it, beside the pointer. */
function Named({
  name,
  side,
  disabled,
  children,
}: {
  name: string;
  side: "start" | "end";
  disabled: boolean;
  children: ReactElement;
}) {
  return (
    <Tooltip disabled={disabled}>
      <TooltipTrigger render={children} data-slot={undefined} />
      <TooltipContent side={side === "start" ? "inline-end" : "inline-start"}>
        {name}
      </TooltipContent>
    </Tooltip>
  );
}

const panelMin = {
  md: "md:min-w-(--glowyx-nav-rail-panel)",
  lg: "lg:min-w-(--glowyx-nav-rail-panel)",
};

export interface NavRailPanelOwnProps {
  /** The area it belongs to: the `value` of its `NavRailItem`. */
  value: string;
  /** Its name for screen readers, and its title. */
  label: string;
  /** What stands above it. `null` leaves the row out. Default: `label`. */
  title?: ReactNode | undefined;
  /** What stands at the end of the title's row, such as a button for something new. */
  actions?: ReactNode | undefined;
}
export type NavRailPanelProps = NavRailPanelOwnProps &
  Omit<PartProps<"section">, keyof NavRailPanelOwnProps>;

/**
 * The second column of one area, with a Nav List, an inbox or files. All panels stay in the page, so each
 * keeps its place in the scrolling and its open branches. Put them straight into the NavRail.
 */
export const NavRailPanel = forwardRef<HTMLElement, NavRailPanelProps>(function NavRailPanel(
  { value, label, title = label, actions, children, ...props },
  forwardedRef,
) {
  const rail = useRail("A NavRailPanel");
  const { bar, addPanel } = rail;
  const root = useRef<HTMLElement | null>(null);
  const ref = useMergedRefs<HTMLElement>(root, forwardedRef);
  useIsomorphicLayoutEffect(() => (bar ? undefined : addPanel(value)), [bar, addPanel, value]);
  const isShown = rail.shown === value;
  // Folded with nothing in its place, it is seen until the column is gone.
  const isFolding = rail.shown === null && rail.area === value && !rail.rows;
  const id = rail.panelId(value);
  // Before the browser draws: it takes the focus from what can't be seen any more, and nobody knows then
  // where it was.
  useIsomorphicLayoutEffect(() => {
    // What was in use in it goes with it, so the focus goes to what brings it back.
    if (isShown || !root.current?.matches(":focus-within")) return;
    root.current.parentElement
      ?.querySelector<HTMLElement>(`[aria-controls="${CSS.escape(id)}"]`)
      ?.focus();
  }, [isShown, id]);

  const panel = usePart(
    "section",
    "nav-rail-panel",
    cn(
      "row-[1/-1] flex min-h-0 w-full flex-col border-border",
      rail.side === "start" ? "justify-self-start border-s" : "justify-self-end border-e",
      rail.rows || rail.side === "end" ? "col-start-1" : "col-start-2",
      !isShown && "invisible",
      // So nothing in it wraps anew while the column slides. One that is dragged has no fixed width.
      (!isShown || !rail.resizable) && panelMin[rail.drawerBelow],
      isFolding && "transition-[visibility] duration-200 motion-reduce:transition-none",
    ),
    {
      ...props,
      children: (
        <>
          {title !== null && (
            <div
              data-slot="nav-rail-panel-header"
              className="flex min-h-13 shrink-0 items-center gap-2 px-4 py-2"
            >
              <span
                data-slot="nav-rail-panel-title"
                className="min-w-0 flex-1 truncate font-semibold text-foreground text-sm"
              >
                {title}
              </span>
              {actions}
            </div>
          )}
          <ScrollFade
            data-slot="nav-rail-panel-body"
            size={6}
            className={cn(
              "min-w-0 flex-1 overscroll-contain px-2 pb-3 [touch-action:pan-y_pinch-zoom]",
              title === null && "pt-3",
            )}
          >
            {children}
          </ScrollFade>
        </>
      ),
    },
    ref,
    { id, "aria-label": label, "data-shown": isShown ? "" : undefined },
  );
  return bar ? null : panel;
});
