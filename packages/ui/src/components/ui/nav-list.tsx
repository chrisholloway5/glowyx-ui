"use client";

import { cn } from "cn";
import { ChevronDownIcon, LoaderCircleIcon } from "lucide-react";
import {
  Children,
  createContext,
  type FocusEvent,
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useId,
  useInsertionEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { NavCollapsedContext } from "../../lib/nav-collapsed.js";
import { isCurrentPath, navItemClasses } from "../../lib/nav-item-classes.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { Badge, type BadgeOwnProps } from "./badge.js";
import { Collapsible, CollapsibleContent } from "./collapsible.js";
import { Menu, MenuContent, MenuGroup, MenuItem, MenuLinkItem, MenuTrigger } from "./menu.js";
import { Skeleton } from "./skeleton.js";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip.js";

/** `useLayoutEffect`, but on a server, where React 18 warns about it. */
const useBrowserLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

export interface NavListOwnProps {
  /** The name of the landmark, such as "Settings". Screen readers list it beside the page's others. */
  label: string;
  /**
   * The address of the page people are on, such as "/settings/team". Each link finds out from it
   * whether it is the current one; of several that fit, the longest wins.
   */
  path?: string | null | undefined;
  /** The smallest height of a row: sm 32px, md 36px, lg 40px, and 44px under a finger. Default "md". */
  size?: "sm" | "md" | "lg" | undefined;
  /**
   * How the current row stands out: "soft" fills it, "line" lights up its piece of a line along the
   * list, "plain" sets it in heavier text. Default "soft".
   */
  variant?: "soft" | "line" | "plain" | undefined;
  /** Shows icons only, with names in tooltips. Default: what the Sidebar around it says, or false. */
  collapsed?: boolean | undefined;
  /** Cuts long names after one line, where they wrap otherwise. The whole name is in a `title`. */
  truncate?: boolean | undefined;
  /** The values of the open branches and groups. */
  openGroups?: readonly string[] | undefined;
  /** The values of those that are open at first. The one with the current page opens by itself. */
  defaultOpenGroups?: readonly string[] | undefined;
  /** Called with all open values, when somebody opens or closes one and when the page changes. */
  onOpenGroupsChange?: ((openGroups: string[]) => void) | undefined;
}
export type NavListProps = NavListOwnProps & PartProps<"nav">;

interface List {
  path: string | null | undefined;
  size: "sm" | "md" | "lg";
  variant: "soft" | "line" | "plain";
  truncate: boolean;
  /** Which of the links that fit the path is the current one. `null` until they are known. */
  winner: string | null;
  /** A link says that it fits the path, and how well. Returns how it takes that back. */
  claim: (link: string, length: number) => () => void;
  /** Opens or closes some branches and groups. */
  change: (values: readonly string[], open: boolean) => void;
}
const ListContext = createContext<List | null>(null);

function useList(): List {
  const list = useContext(ListContext);
  if (!list) throw new Error("The parts of a NavList go inside a <NavList>.");
  return list;
}

/** Which branches are open. Apart from the rest, so that opening one doesn't draw every link again. */
interface Openness {
  open: readonly string[];
  /** False while the page starts: a branch that opens then does so at once, without motion. */
  settled: boolean;
}
const OpennessContext = createContext<Openness>({ open: [], settled: true });

/** Where in the list a part is. */
interface Place {
  /** As rows, as icons in a collapsed list, or in the menu that opens beside such an icon. */
  as: "rows" | "icons" | "menu";
  level: number;
  /** The values of the branches and groups around it, from the outside in. */
  trail: readonly string[];
}
const PlaceContext = createContext<Place>({ as: "rows", level: 0, trail: [] });

/** What the parts of an item with pages under it share. `null` in an item without. */
interface Branch {
  value: string;
  open: boolean;
  /** Whether the current page is known to be in it. */
  holdsCurrent: boolean;
  textId: string;
  panelId: string;
  menuOpen: boolean;
  /** What the link of its own page is known by when it says that it fits the path. */
  linkId: string;
  /** Whether this is the second of two copies of that link, which lets the first one say it. */
  again?: boolean | undefined;
}
const BranchContext = createContext<Branch | null>(null);

function useBranch(part: string): Branch {
  const branch = useContext(BranchContext);
  if (!branch) throw new Error(`${part} goes inside a <NavListItem> with a \`value\`.`);
  return branch;
}

const listVars = {
  sm: "[--nav-list-pad:var(--glowyx-nav-list-pad,--spacing(2.5))] [--nav-list-row:var(--glowyx-nav-list-height,--spacing(8))]",
  md: "[--nav-list-pad:var(--glowyx-nav-list-pad,--spacing(3))] [--nav-list-row:var(--glowyx-nav-list-height,--spacing(9))]",
  lg: "[--nav-list-pad:var(--glowyx-nav-list-pad,--spacing(3.5))] [--nav-list-row:var(--glowyx-nav-list-height,--spacing(10))]",
};

const stackClasses = (variant: List["variant"]) =>
  cn("m-0 flex list-none flex-col p-0", variant !== "line" && "gap-0.5");

/** The items around an element, from the inside out. */
function itemsAround(element: Element): Element[] {
  const item = element.closest("[data-slot=nav-list] li");
  return item?.parentElement ? [item, ...itemsAround(item.parentElement)] : [];
}

/** A landmark with a list of links. Put `NavListItem`s in it, or `NavListGroup`s of them. */
export const NavList = forwardRef<HTMLElement, NavListProps>(function NavList(
  {
    label,
    path,
    size = "md",
    variant = "soft",
    collapsed: ownCollapsed,
    truncate = false,
    openGroups,
    defaultOpenGroups = [],
    onOpenGroupsChange,
    children,
    onFocus,
    onBlur,
    ...props
  },
  ref,
) {
  const around = useContext(NavCollapsedContext);
  const collapsed = ownCollapsed ?? around;

  const claims = useRef(new Map<string, number>());
  const [winner, setWinner] = useState<string | null>(null);
  const claim = useCallback((link: string, length: number) => {
    const choose = () => {
      let best: string | null = null;
      for (const [id, each] of claims.current) {
        if (best === null || each > (claims.current.get(best) ?? 0)) best = id;
      }
      setWinner(best);
    };
    claims.current.set(link, length);
    choose();
    return () => {
      claims.current.delete(link);
      choose();
    };
  }, []);

  const [ownOpen, setOwnOpen] = useState<readonly string[]>(defaultOpenGroups);
  const open = openGroups ?? ownOpen;
  // What was asked for in this turn: several branches may open at once, each from its own effect.
  const asked = useRef<readonly string[] | null>(null);
  const change = (values: readonly string[], opens: boolean) => {
    const before = asked.current ?? open;
    const rest = before.filter((value) => !values.includes(value));
    const next = opens ? [...before, ...values.filter((value) => !before.includes(value))] : rest;
    if (next.length === before.length) return;
    asked.current = next;
    queueMicrotask(() => {
      asked.current = null;
    });
    if (openGroups === undefined) setOwnOpen(next);
    onOpenGroupsChange?.(next);
  };
  // The effects that open the current page's branch must not run again when something else opens. An
  // insertion effect comes before theirs.
  const latest = useRef(change);
  useInsertionEffect(() => {
    latest.current = change;
  });
  const stableChange = useCallback<List["change"]>(
    (values, opens) => latest.current(values, opens),
    [],
  );

  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setSettled(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  // Rows and icons are different elements, so folding the list takes the focused one away. The
  // focus then goes to what stands in its place, or the next Tab would start at the top of the page.
  const focused = useRef<Element[]>([]);
  useBrowserLayoutEffect(() => {
    const item = focused.current.find((each) => each.isConnected);
    const active = (item?.getRootNode() as Document | ShadowRoot | undefined)?.activeElement;
    // Nothing had the focus here, or something has it again.
    if (!item || (active && active !== item.ownerDocument.body)) return;
    item.querySelector<HTMLElement>("a, button")?.focus();
  }, [collapsed]);

  const list = useMemo<List>(
    () => ({ path, size, variant, truncate, winner, claim, change: stableChange }),
    [path, size, variant, truncate, winner, claim, stableChange],
  );
  const openness = useMemo<Openness>(() => ({ open, settled }), [open, settled]);
  const place = useMemo<Place>(
    () => ({ as: collapsed ? "icons" : "rows", level: 1, trail: [] }),
    [collapsed],
  );

  return usePart(
    "nav",
    "nav-list",
    cn(
      "[--glowyx-nav-list-control:1.75rem] pointer-coarse:[--glowyx-nav-list-control:2.25rem] pointer-coarse:[--nav-list-row:max(--spacing(11),var(--glowyx-nav-list-height,0px))]",
      listVars[size],
      collapsed ? "w-fit" : "w-full min-w-0",
    ),
    {
      ...props,
      onFocus: (event: FocusEvent<HTMLElement>) => {
        focused.current = itemsAround(event.target);
        onFocus?.(event);
      },
      onBlur: (event: FocusEvent<HTMLElement>) => {
        focused.current = [];
        onBlur?.(event);
      },
      children: (
        <ListContext.Provider value={list}>
          <OpennessContext.Provider value={openness}>
            <PlaceContext.Provider value={place}>
              <TooltipProvider>
                <ul
                  data-slot="nav-list-items"
                  // One line along all of the list. The mark of the current row lies on it.
                  className={cn(
                    stackClasses(variant),
                    variant === "line" && "border-border border-s",
                  )}
                >
                  {children}
                </ul>
              </TooltipProvider>
            </PlaceContext.Provider>
          </OpennessContext.Provider>
        </ListContext.Provider>
      ),
    },
    ref,
    {
      "aria-label": label,
      "data-variant": variant,
      "data-size": size,
      "data-collapsed": collapsed ? "" : undefined,
    },
  );
});

/** Whether a branch is open, and that it opens when the page changes to one in it. */
function useOpenness(value: string, opens = true) {
  const { path, change } = useList();
  const { open, settled } = useContext(OpennessContext);
  const { trail } = useContext(PlaceContext);
  const holdsCurrent = opens && value.startsWith("/") && isCurrentPath(value, path);
  // `path` is there so that on another page in it, it opens again.
  useBrowserLayoutEffect(() => {
    if (holdsCurrent) change([...trail, value], true);
  }, [holdsCurrent, path, trail, value, change]);
  return {
    holdsCurrent,
    // On a server no effect runs, and the page should come with the branch open.
    open: open.includes(value) || (holdsCurrent && !settled),
    setOpen: (next: boolean) => change([value], next),
  };
}

interface Group {
  labelId: string;
  /** Only in a group that opens and closes. */
  panel?: { id: string; open: boolean; setOpen: (open: boolean) => void } | undefined;
}
const GroupContext = createContext<Group | null>(null);

export interface NavListGroupOwnProps {
  /** Its heading: a text, or a `NavListLabel` of your own when there is more to it, such as a button. */
  label?: ReactNode | undefined;
  /** Whether the heading is a button that opens and closes the group. Default false. */
  collapsible?: boolean | undefined;
  /** Its name in `openGroups`, for a group that is `collapsible`. */
  value?: string | undefined;
}
export type NavListGroupProps = NavListGroupOwnProps & Omit<PartProps<"li">, "value">;

/** Links that belong together, under a heading. Without any link in it, it isn't shown. */
export const NavListGroup = forwardRef<HTMLElement, NavListGroupProps>(function NavListGroup(
  { label, collapsible = false, value, children, ...props },
  ref,
) {
  const id = useId();
  const { variant } = useList();
  const place = useContext(PlaceContext);
  const { settled } = useContext(OpennessContext);
  const name = value ?? id;
  const { open, setOpen } = useOpenness(name, collapsible);
  const icons = place.as === "icons";
  const inside = useMemo<Place>(
    () => (collapsible ? { ...place, trail: [...place.trail, name] } : place),
    [place, collapsible, name],
  );
  const labelId = `${id}-label`;
  const panel = collapsible && !icons ? { id: `${id}-panel`, open, setOpen } : undefined;
  const items = (
    <ul
      data-slot="nav-list-group-items"
      aria-labelledby={label == null ? undefined : labelId}
      className={stackClasses(variant)}
    >
      <PlaceContext.Provider value={inside}>{children}</PlaceContext.Provider>
    </ul>
  );
  return usePart(
    "li",
    "nav-list-group",
    cn("not-has-[li]:hidden", !icons && "mt-4 first:mt-0"),
    {
      ...props,
      children: (
        <GroupContext.Provider value={{ labelId, panel }}>
          {typeof label === "string" ? <NavListLabel>{label}</NavListLabel> : label}
          {collapsible ? (
            // Folded to icons, there is no heading to open it with.
            <Collapsible open={open || icons} onOpenChange={setOpen}>
              <CollapsibleContent
                id={`${id}-panel`}
                hiddenUntilFound
                className={cn(!settled && "transition-none")}
              >
                {items}
              </CollapsibleContent>
            </Collapsible>
          ) : (
            items
          )}
        </GroupContext.Provider>
      ),
    },
    ref,
  );
});

export interface NavListLabelOwnProps {
  /** A `NavListAction` at the end of the heading, such as one that adds an entry. */
  action?: ReactNode | undefined;
}
export type NavListLabelProps = NavListLabelOwnProps & PartProps<"div">;

/** The heading of a `NavListGroup`, for its `label`. In a list of icons it is a line. */
export const NavListLabel = forwardRef<HTMLElement, NavListLabelProps>(function NavListLabel(
  { action, children, ...props },
  ref,
) {
  const group = useContext(GroupContext);
  if (!group) throw new Error("A NavListLabel is the `label` of a <NavListGroup>.");
  const icons = useContext(PlaceContext).as === "icons";
  const { labelId, panel } = group;
  let content: ReactNode;
  if (panel) {
    content = (
      <button
        type="button"
        id={labelId}
        data-slot="nav-list-label-trigger"
        aria-expanded={panel.open}
        aria-controls={panel.id}
        onClick={() => panel.setOpen(!panel.open)}
        className="-mx-1 flex min-h-7 min-w-0 cursor-(--glowyx-cursor-action,pointer) items-center gap-1 rounded-[calc(var(--radius)*0.5)] px-1 text-start wrap-anywhere focus-visible:outline-hidden hover:text-foreground focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-inset focus-visible:ring-ring"
      >
        {children}
        <Chevron open={panel.open} className="size-3.5" />
      </button>
    );
  } else {
    content = (
      <span id={labelId} data-slot="nav-list-label-text" className={icons ? "sr-only" : "min-w-0"}>
        {children}
      </span>
    );
  }
  return usePart(
    "div",
    "nav-list-label",
    icons
      ? "pointer-events-none relative mx-auto my-2 h-px w-5 bg-border forced-colors:bg-[CanvasText] [li:first-child>&]:my-0 [li:first-child>&]:h-0"
      : "flex min-h-8 items-center justify-between gap-2 ps-(--nav-list-pad) pe-1 pb-0.5 font-medium text-muted-foreground text-xs wrap-anywhere",
    {
      ...props,
      children: (
        <>
          {content}
          {!icons && action}
        </>
      ),
    },
    ref,
  );
});

/** The arrow of what opens and closes: to the side while it is closed, down while it is open. */
function Chevron({ open, className }: { open: boolean; className?: string }) {
  return (
    <ChevronDownIcon
      aria-hidden="true"
      data-slot="nav-list-chevron"
      className={cn(
        "size-4 shrink-0 transition-[rotate] duration-150 motion-reduce:transition-none",
        !open && "-rotate-90 rtl:rotate-90",
        className,
      )}
    />
  );
}

export interface NavListItemOwnProps {
  /**
   * Only for an item with a `NavListSub`: its name in `openGroups`. Best the address that its pages
   * share, such as "/docs/guides": it is then open in the server's HTML too when `path` is under it,
   * and a list of icons can show which one holds the current page.
   */
  value?: string | undefined;
}
export type NavListItemProps = NavListItemOwnProps & Omit<PartProps<"li">, "value">;

const itemClasses = [
  "relative [--glowyx-nav-list-end:var(--nav-list-pad)]",
  // Room at the row's end for the button or two that lie over it.
  "has-[>[data-nav-end]]:[--glowyx-nav-list-end:calc(var(--glowyx-nav-list-control)_+_0.5rem)]",
  "has-[>[data-nav-end]~[data-nav-end]]:[--glowyx-nav-list-end:calc(var(--glowyx-nav-list-control)*2_+_0.5rem)]",
].join(" ");

/** One entry: a `NavListLink`, and what belongs to it. */
export const NavListItem = forwardRef<HTMLElement, NavListItemProps>(function NavListItem(
  { value, ...props },
  ref,
) {
  const { as } = useContext(PlaceContext);
  if (as === "menu") return <MenuBranch value={value}>{props.children}</MenuBranch>;
  if (value !== undefined) return <BranchItem value={value} {...props} ref={ref} />;
  return <LeafItem {...props} ref={ref} />;
});

const LeafItem = forwardRef<HTMLElement, PartProps<"li">>(function LeafItem(
  { children, ...props },
  ref,
) {
  const item = <BranchContext.Provider value={null}>{children}</BranchContext.Provider>;
  return usePart("li", "nav-list-item", itemClasses, { ...props, children: item }, ref);
});

const BranchItem = forwardRef<HTMLElement, { value: string } & Omit<PartProps<"li">, "value">>(
  function BranchItem({ value, children, ...props }, ref) {
    const id = useId();
    const place = useContext(PlaceContext);
    const { open, holdsCurrent } = useOpenness(value);
    const [menuOpen, setMenuOpen] = useState(false);
    const inMenu = useMemo<Place>(() => ({ ...place, as: "menu", level: 0 }), [place]);
    const linkId = `${id}-link`;
    const branch: Branch = {
      value,
      open,
      holdsCurrent,
      textId: `${id}-text`,
      panelId: `${id}-panel`,
      menuOpen,
      linkId,
    };
    const parts = <BranchContext.Provider value={branch}>{children}</BranchContext.Provider>;
    return usePart(
      "li",
      "nav-list-item",
      itemClasses,
      {
        ...props,
        children:
          place.as === "icons" ? (
            // The same parts twice: the first makes a button of them, the second the entries of its menu.
            <Menu open={menuOpen} onOpenChange={setMenuOpen}>
              {parts}
              <MenuContent
                side="inline-end"
                align="start"
                sideOffset={8}
                className="max-w-[min(18rem,var(--available-width))]"
              >
                <PlaceContext.Provider value={inMenu}>
                  <MenuBranch value={value} linkId={linkId}>
                    {children}
                  </MenuBranch>
                </PlaceContext.Provider>
              </MenuContent>
            </Menu>
          ) : (
            parts
          ),
      },
      ref,
    );
  },
);

/** An item in a menu, where every branch is open: there is nothing to unfold in there. */
function MenuBranch({
  value,
  linkId,
  children,
}: {
  value?: string | undefined;
  /** From the icon that opens the menu, where the same link stands already. */
  linkId?: string | undefined;
  children: ReactNode;
}) {
  const id = useId();
  const branch: Branch | null =
    value === undefined
      ? null
      : {
          value,
          open: true,
          holdsCurrent: false,
          textId: `${id}-text`,
          panelId: "",
          menuOpen: false,
          linkId: linkId ?? `${id}-link`,
          again: linkId !== undefined,
        };
  return <BranchContext.Provider value={branch}>{children}</BranchContext.Provider>;
}

const slot = (name: string) => `nav-list-${name}`;

const letterSizes = { sm: "text-[0.8125rem]", md: "text-sm", lg: "text-base" };

/** The children of a row with their text in an element of its own, and its name. */
function useRow(children: ReactNode, textId?: string, label?: string) {
  const { truncate, size } = useList();
  const icons = useContext(PlaceContext).as === "icons";
  const texts: string[] = [];
  const nodes: ReactNode[] = [];
  let run = "";
  const endRun = () => {
    const text = run.trim();
    run = "";
    if (!text) return;
    texts.push(text);
    nodes.push(
      <span
        key={`text-${texts.length}`}
        id={texts.length === 1 ? textId : undefined}
        data-slot={slot("text")}
        title={truncate && !icons ? text : undefined}
        className={cn(icons ? "sr-only" : "min-w-0 flex-1", truncate && !icons && "truncate")}
      >
        {text}
      </span>,
    );
  };
  for (const child of Children.toArray(children)) {
    if (typeof child === "string" || typeof child === "number") run += child;
    else {
      endRun();
      nodes.push(child);
    }
  }
  endRun();
  const text = texts.join(" ");
  const name = label ?? text;
  if (icons) {
    nodes.push(
      // For an item without an icon. With one, it isn't shown.
      <span
        key="letter"
        aria-hidden="true"
        data-slot={slot("letter")}
        className={cn("font-medium [:has(>[data-slot=nav-list-icon])>&]:hidden", letterSizes[size])}
      >
        {name.match(/[\p{L}\p{N}]\p{M}*/u)?.[0].toUpperCase() ?? "·"}
      </span>,
    );
  }
  return { text, name, nodes };
}

export interface NavListLinkOwnProps {
  /** Whether it is the current page. It wins over the list's `path`. */
  current?: boolean | undefined;
  /**
   * Which pages it is current on: "prefix" takes those under its address too, "exact" only itself.
   * Use "exact" for an overview such as /settings beside /settings/team. Default "prefix".
   */
  match?: "exact" | "prefix" | undefined;
  /** Dims it and takes it out of use. It then ignores `render` and `onClick`. */
  disabled?: boolean | undefined;
  /** Whether its page is on the way: a spinner takes the icon's place, if it takes longer than 150ms. */
  pending?: boolean | undefined;
  /** Its name for the tooltip and the first letter in a list of icons, when its children hold no plain text. */
  label?: string | undefined;
}
export type NavListLinkProps = NavListLinkOwnProps & PartProps<"a">;

/** Whether a link is the current one. Opens the branches around it when it is. */
function useCurrent({ href, current, match }: NavListLinkOwnProps & { href?: string | undefined }) {
  const ownId = useId();
  const branch = useContext(BranchContext);
  const id = branch?.linkId ?? ownId;
  const { path, winner, claim, change } = useList();
  const { trail } = useContext(PlaceContext);
  const fits = current ?? (href !== undefined && isCurrentPath(href, path, match));
  const length = current ? Number.POSITIVE_INFINITY : (href?.split(/[?#]/, 1)[0]?.length ?? 0);
  const claims = fits && !branch?.again;
  useBrowserLayoutEffect(
    () => (claims ? claim(id, length) : undefined),
    [claims, claim, id, length],
  );
  const chosen = fits && (current || winner === id);
  // `path` is there so that on another page of it, they open again.
  useBrowserLayoutEffect(() => {
    if (chosen && trail.length > 0) change(trail, true);
  }, [chosen, path, trail, change]);
  // Until all links are known, as on a server, each one that fits is.
  return chosen || (fits && winner === null);
}

/** Whether to show that something is on the way. What comes quickly would only flicker. */
function useLate(pending: boolean) {
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (!pending) return;
    const timer = setTimeout(() => setLate(true), 150);
    return () => {
      clearTimeout(timer);
      setLate(false);
    };
  }, [pending]);
  return pending && late;
}

const waiting = (
  <span
    key="spinner"
    aria-hidden="true"
    data-slot="nav-list-spinner"
    className="inline-flex h-lh items-center [:not(:has(>[data-slot=nav-list-icon]))>&]:order-last"
  >
    <LoaderCircleIcon
      data-slot="nav-list-spinner-icon"
      className="animate-spin motion-reduce:animate-none"
    />
  </span>
);

/** A row's look in the list. */
function useRowClasses() {
  const { size, variant } = useList();
  const collapsed = useContext(PlaceContext).as === "icons";
  return cn(
    navItemClasses({ size, variant, collapsed }),
    // The space above and below follows the height, so that one line stays in the middle.
    "min-h-(--nav-list-row) py-[calc((var(--nav-list-row)-1lh)/2)] pointer-coarse:min-h-(--nav-list-row) pointer-coarse:py-[calc((var(--nav-list-row)-1lh)/2)]",
    collapsed
      ? // What isn't ours, such as a translated name, is a name too: in an element, or as bare text
        // from a component, which only its size can hide.
        "w-(--nav-list-row) pointer-coarse:w-(--nav-list-row) [&>:not([data-slot])]:sr-only [&]:text-[0px]"
      : // Icon, count and arrow stay on the first line of a long name, beside the button of the row.
        "peer/nav-row items-start px-(--nav-list-pad) pe-(--glowyx-nav-list-end)",
    variant === "line" && "border-s-0",
    "data-late:[&>[data-slot=nav-list-icon]]:hidden data-late:[&>[data-slot=nav-list-letter]]:hidden",
  );
}

/**
 * A link to a page. Pass `render` to use your router's link, and `href` beside it, which finds out
 * whether it is current.
 */
export const NavListLink = forwardRef<HTMLElement, NavListLinkProps>(function NavListLink(
  { current, match, disabled = false, pending = false, label, children, ...props },
  ref,
) {
  const { as } = useContext(PlaceContext);
  const branch = useContext(BranchContext);
  const isCurrent = useCurrent({ href: props.href, current, match });
  const { text, name, nodes } = useRow(children, branch?.textId, label);
  const late = useLate(pending);
  const classes = useRowClasses();
  // Without a text of its own, the row itself names its branch.
  const nameId = text ? undefined : branch?.textId;

  if (as === "menu") {
    return (
      <MenuLink id={nameId} {...props} disabled={disabled} current={isCurrent} ref={ref}>
        {nodes}
      </MenuLink>
    );
  }
  if (as === "icons" && branch) {
    return (
      <MenuButton name={name} current={isCurrent}>
        {nodes}
      </MenuButton>
    );
  }
  const { render, onClick, href, ...plain } = props;
  // Out of use it is always our own <a>: a router's link would bring its address along.
  const inUse = {
    ...plain,
    ...(render === undefined ? {} : { render }),
    ...(onClick === undefined ? {} : { onClick }),
    ...(href === undefined ? {} : { href }),
  };
  const outOfUse = { role: "link", tabIndex: -1, "aria-disabled": true, "data-disabled": "" };
  const link = (
    <LinkPart
      data-slot={slot("link")}
      id={nameId}
      aria-current={isCurrent ? "page" : undefined}
      aria-busy={pending || undefined}
      data-late={late ? "" : undefined}
      {...(disabled ? { ...plain, ...outOfUse } : inUse)}
      className={cn(classes, plain.className)}
      ref={ref}
    >
      {late ? [waiting, ...nodes] : nodes}
    </LinkPart>
  );
  return as === "icons" ? <Named name={name}>{link}</Named> : link;
});

/** The link as an element, for a tooltip's `render`: what the tooltip adds comes in as props. */
const LinkPart = forwardRef<HTMLElement, PartProps<"a">>(function LinkPart(props, ref) {
  return usePart("a", "nav-list-link", "", props, ref);
});

/** An icon with its name in a tooltip beside it. */
function Named({
  name,
  disabled,
  children,
}: {
  name: string;
  disabled?: boolean | undefined;
  children: ReactElement;
}) {
  return (
    <Tooltip disabled={disabled || !name}>
      <TooltipTrigger render={children} data-slot={undefined} />
      <TooltipContent side="inline-end">{name}</TooltipContent>
    </Tooltip>
  );
}

/** A branch in a list of icons: a button that opens a menu of its pages. */
function MenuButton({
  name,
  current,
  children,
}: {
  name: string;
  current?: boolean | undefined;
  children: ReactNode;
}) {
  const { menuOpen, holdsCurrent } = useBranch("NavListSubTrigger");
  const classes = useRowClasses();
  return (
    <Named name={name} disabled={menuOpen}>
      <MenuTrigger
        data-slot={slot("menu-trigger")}
        // The current page itself is in the menu.
        aria-current={current || holdsCurrent ? "true" : undefined}
        className={cn(classes, "data-popup-open:bg-muted data-popup-open:text-foreground")}
      >
        {children}
      </MenuTrigger>
    </Named>
  );
}

const menuCurrent =
  "aria-[current=page]:font-medium before:absolute before:inset-y-[30%] before:start-0 before:w-0.5 before:rounded-full before:bg-primary before:opacity-0 aria-[current=page]:before:opacity-100 forced-colors:before:bg-current";

const MenuLink = forwardRef<HTMLElement, PartProps<"a"> & { disabled: boolean; current: boolean }>(
  // eslint-disable-next-line -- it is only kept out of the rest
  function MenuLink({ disabled, current, className: _row, id, children, ...props }, ref) {
    if (disabled) {
      return (
        <MenuItem
          id={id}
          disabled
          data-slot={slot("menu-link")}
          ref={ref as ForwardedRef<HTMLDivElement>}
        >
          {children}
        </MenuItem>
      );
    }
    return (
      <MenuLinkItem
        id={id}
        {...(props as object)}
        ref={ref as ForwardedRef<HTMLAnchorElement>}
        data-slot={slot("menu-link")}
        aria-current={current ? "page" : undefined}
        className={menuCurrent}
      >
        {children}
      </MenuLinkItem>
    );
  },
);

export type NavListIconProps = PartProps<"span">;

/** The icon of a row, hidden from screen readers: the name says it. In a list of icons it is what is seen. */
export const NavListIcon = forwardRef<HTMLElement, NavListIconProps>(
  function NavListIcon(props, ref) {
    return usePart("span", "nav-list-icon", "inline-flex h-lh shrink-0 items-center", props, ref, {
      "aria-hidden": "true",
    });
  },
);

export interface NavListBadgeOwnProps extends BadgeOwnProps {
  /** A count. 0 is shown, `null` isn't, and 1,000 or more is shortened: "1.2K", read out in full. */
  value?: number | null | undefined;
  /** What a screen reader reads for it, such as "12 unread". Default: the count in full, or the word. */
  label?: string | undefined;
  /** The language of the number. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
}
export type NavListBadgeProps = NavListBadgeOwnProps & Omit<PartProps<"span">, "value">;

/** A count at the end of a row, or a word such as "New" as its children. In a list of icons it is a dot. */
export const NavListBadge = forwardRef<HTMLElement, NavListBadgeProps>(function NavListBadge(
  { value, label, locale: ownLocale, variant = "secondary", className, children, ...props },
  ref,
) {
  const locale = useFormatLocale(ownLocale);
  const icons = useContext(PlaceContext).as === "icons";
  const counts = typeof value === "number";
  if (!counts && children == null) return null;
  const long = counts && Math.abs(value) >= 1000;
  const shown = counts
    ? new Intl.NumberFormat(locale, long ? { notation: "compact" } : {}).format(value)
    : children;
  const full = counts ? new Intl.NumberFormat(locale).format(value) : children;
  const spoken = (
    <span data-slot="nav-list-badge-name" className="sr-only">
      , {label ?? full}
    </span>
  );
  if (icons) {
    return (
      <>
        {spoken}
        {value !== 0 && (
          <span
            aria-hidden="true"
            data-slot="nav-list-dot"
            className="absolute end-1 top-1 size-2 rounded-full bg-primary ring-2 ring-background forced-colors:bg-[CanvasText]"
          />
        )}
      </>
    );
  }
  return (
    <Badge
      ref={ref}
      data-slot="nav-list-badge"
      variant={variant}
      className={cn("-my-px ms-auto", className)}
      {...props}
    >
      <span aria-hidden="true" suppressHydrationWarning>
        {shown}
      </span>
      {spoken}
    </Badge>
  );
});

const controlClasses =
  "absolute end-1 top-[calc((var(--nav-list-row)_-_var(--glowyx-nav-list-control))/2)] flex size-(--glowyx-nav-list-control) shrink-0 cursor-(--glowyx-cursor-action,pointer) items-center justify-center rounded-[calc(var(--radius)*0.5)] text-muted-foreground focus-visible:outline-hidden transition-[color,background-color,opacity] duration-150 hover:bg-foreground/10 hover:text-foreground focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-inset focus-visible:ring-ring motion-reduce:transition-none disabled:cursor-(--glowyx-cursor-disabled,not-allowed) disabled:opacity-50 data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-disabled:opacity-50 forced-colors:disabled:text-[GrayText] forced-colors:disabled:opacity-100 [&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0";

export interface NavListActionOwnProps {
  /**
   * "hover" shows it only under a pointer, with the focus on it or on its link, and while its menu
   * is open. On a touch screen it always shows. Default "always".
   */
  showOn?: "always" | "hover" | undefined;
}
export type NavListActionProps = NavListActionOwnProps & PartProps<"button">;

/**
 * A button over the end of a row, after its link. Name it with an `aria-label`. For more than one
 * action, make it the trigger of a Menu. A list of icons has no room for it.
 */
export const NavListAction = forwardRef<HTMLElement, NavListActionProps>(function NavListAction(
  { showOn = "always", ...props },
  ref,
) {
  const { as } = useContext(PlaceContext);
  const button = usePart(
    "button",
    "nav-list-action",
    cn(
      controlClasses,
      "data-popup-open:bg-foreground/10 data-popup-open:text-foreground",
      "[li:has(>[data-nav-end=arrow])>&]:end-[calc(var(--glowyx-nav-list-control)_+_0.25rem)] [[data-slot=nav-list-label]>&]:static",
      showOn === "hover" &&
        "opacity-0 hover:opacity-100 focus-visible:opacity-100 data-popup-open:opacity-100 peer-hover/nav-row:opacity-100 peer-focus-visible/nav-row:opacity-100 pointer-coarse:opacity-100 [[data-slot=nav-list-label]:is(:hover,:focus-within)>&]:opacity-100",
    ),
    props,
    ref,
    { type: "button", "data-nav-end": "action" },
  );
  return as === "rows" ? button : null;
});

export interface NavListSubTriggerOwnProps {
  /**
   * Its whole name, for a button without children, in words of your own: "Show pages in Projects",
   * which is the default with the name of the link. With children that hold no plain text it is their
   * name, as on NavListLink.
   */
  label?: string | undefined;
}
export type NavListSubTriggerProps = NavListSubTriggerOwnProps & PartProps<"button">;

/**
 * Opens and closes the `NavListSub` of its item. With an icon and a name it is the whole row, for a
 * branch without a page of its own. Without children it is a button with an arrow beside a
 * `NavListLink`, for one that has a page.
 */
export const NavListSubTrigger = forwardRef<HTMLElement, NavListSubTriggerProps>(
  function NavListSubTrigger({ label, children, ...props }, ref) {
    const { as } = useContext(PlaceContext);
    const branch = useBranch("NavListSubTrigger");
    const row = children != null;
    if (as === "rows")
      return row ? (
        <SubRow {...props} ref={ref}>
          {children}
        </SubRow>
      ) : (
        <SubArrow {...props} label={label} ref={ref} />
      );
    if (!row) return null;
    if (as === "icons") return <SubIcon label={label}>{children}</SubIcon>;
    return <MenuHeading id={branch.textId}>{children}</MenuHeading>;
  },
);

function useSubTrigger() {
  const { value, open, panelId } = useBranch("NavListSubTrigger");
  const { change } = useList();
  return {
    type: "button",
    "aria-expanded": open,
    "aria-controls": panelId,
    onClick: () => change([value], !open),
  };
}

const SubRow = forwardRef<HTMLElement, PartProps<"button">>(function SubRow(
  { children, ...props },
  ref,
) {
  const { open, holdsCurrent, textId } = useBranch("NavListSubTrigger");
  const { nodes } = useRow(children, textId);
  return usePart(
    "button",
    "nav-list-sub-trigger",
    // Closed over the current page, it says that the page is in there.
    cn(useRowClasses(), holdsCurrent && !open && "font-medium text-foreground"),
    {
      ...props,
      children: (
        <>
          {nodes}
          <Chevron open={open} className="ms-auto h-lh w-4 -me-0.5" />
        </>
      ),
    },
    ref,
    useSubTrigger(),
  );
});

const SubArrow = forwardRef<HTMLElement, NavListSubTriggerProps>(function SubArrow(
  { label, ...props },
  ref,
) {
  const id = useId();
  const { open, textId } = useBranch("NavListSubTrigger");
  return usePart(
    "button",
    "nav-list-sub-trigger",
    controlClasses,
    {
      ...props,
      children: (
        <>
          <span id={id} data-slot="nav-list-sub-trigger-label" className="sr-only">
            {label ?? "Show pages in"}
          </span>
          <Chevron open={open} />
        </>
      ),
    },
    ref,
    {
      ...useSubTrigger(),
      "data-nav-end": "arrow",
      // The link knows its name, and this button only where to find it.
      "aria-labelledby": label || props["aria-label"] ? undefined : `${id} ${textId}`,
    },
  );
});

function SubIcon({ label, children }: NavListSubTriggerOwnProps & { children: ReactNode }) {
  const { name, nodes } = useRow(children, undefined, label);
  return <MenuButton name={name}>{nodes}</MenuButton>;
}

/** The name of a branch that has no page, over its pages in a menu. */
function MenuHeading({ id, children }: { id: string; children: ReactNode }) {
  const { text } = useRow(children);
  return (
    <div
      id={id}
      role="presentation"
      data-slot="nav-list-menu-heading"
      className={popupClasses.groupLabel}
    >
      {text || children}
    </div>
  );
}

export type NavListSubProps = PartProps<"ul">;

/**
 * The pages under an item, as `NavListItem`s, to any depth. From the fifth level on they stand as
 * far in as the fourth. While it is closed its links stay in the page, where the browser's find in
 * page and search engines reach them.
 */
export const NavListSub = forwardRef<HTMLElement, NavListSubProps>(function NavListSub(
  { children, ...props },
  ref,
) {
  const { variant, change } = useList();
  const { settled } = useContext(OpennessContext);
  const place = useContext(PlaceContext);
  const { value, open, textId, panelId } = useBranch("NavListSub");
  const inside = useMemo<Place>(
    () => ({ ...place, level: place.level + 1, trail: [...place.trail, value] }),
    [place, value],
  );
  const items = <PlaceContext.Provider value={inside}>{children}</PlaceContext.Provider>;
  const list = usePart(
    "ul",
    "nav-list-sub",
    cn(
      stackClasses(variant),
      variant !== "line" && "pt-0.5",
      inside.level <= 4 &&
        (variant === "line"
          ? "ms-4 border-border border-s"
          : "ms-[calc(var(--nav-list-pad)_+_0.5rem)] border-border border-s ps-2"),
    ),
    { ...props, children: items },
    ref,
  );
  if (place.as === "icons") return null;
  if (place.as === "menu") {
    return (
      <MenuGroup
        data-slot="nav-list-menu-group"
        aria-labelledby={textId}
        className={
          place.level > 0
            ? "ms-3 border-border border-s ps-1"
            : "[[role=menuitem]+&]:mt-1 [[role=menuitem]+&]:border-border [[role=menuitem]+&]:border-t [[role=menuitem]+&]:pt-1"
        }
      >
        {items}
      </MenuGroup>
    );
  }
  return (
    <Collapsible open={open} onOpenChange={(next) => change([value], next)}>
      <CollapsibleContent
        id={panelId}
        hiddenUntilFound
        className={cn(!settled && "transition-none")}
      >
        {list}
      </CollapsibleContent>
    </Collapsible>
  );
});

export interface NavListSkeletonOwnProps {
  /** How many rows. Default 5. */
  count?: number | undefined;
  /** Whether the rows have a place for an icon. Default true. */
  icons?: boolean | undefined;
  /** What a screen reader reads for it. Default "Loading". */
  label?: string | undefined;
}
export type NavListSkeletonProps = NavListSkeletonOwnProps & Omit<PartProps<"li">, "children">;

// By index and not by chance: a server and a browser would draw different ones.
const barWidths = ["w-3/5", "w-2/5", "w-3/4", "w-1/2", "w-2/3"];

/** Rows that stand for links that are still loading. Goes where the items will go. */
export const NavListSkeleton = forwardRef<HTMLElement, NavListSkeletonProps>(
  function NavListSkeleton({ count = 5, icons = true, label = "Loading", ...props }, ref) {
    const { variant } = useList();
    const collapsed = useContext(PlaceContext).as === "icons";
    return usePart(
      "li",
      "nav-list-skeleton",
      cn("relative", stackClasses(variant)),
      {
        ...props,
        children: (
          <>
            <span data-slot="nav-list-skeleton-label" className="sr-only">
              {label}
            </span>
            {Array.from({ length: count }, (_, i) => (
              <div
                // biome-ignore lint/suspicious/noArrayIndexKey: the rows are all there is to them.
                key={i}
                aria-hidden="true"
                data-slot="nav-list-skeleton-row"
                className={cn(
                  "flex min-h-(--nav-list-row) items-center gap-2.5",
                  collapsed ? "w-(--nav-list-row) justify-center" : "px-(--nav-list-pad)",
                )}
              >
                {(icons || collapsed) && <Skeleton className="size-4.5 shrink-0 rounded-sm" />}
                {!collapsed && (
                  <Skeleton className={cn("h-3.5", barWidths[i % barWidths.length])} />
                )}
              </div>
            ))}
          </>
        ),
      },
      ref,
    );
  },
);
