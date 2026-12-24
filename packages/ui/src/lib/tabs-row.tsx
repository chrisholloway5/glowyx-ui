/**
 * What TabsList and its parts are made of: the looks, the row with its arrows or its menu, and the
 * indicator's place. Only client components import it, so it has no "use client" of its own.
 */
import { Tabs as BaseTabs } from "@base-ui/react/tabs";
import { cn } from "cn";
import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import {
  Children,
  createContext,
  type ForwardedRef,
  Fragment,
  forwardRef,
  isValidElement,
  type ReactNode,
  type RefCallback,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import type * as MenuModule from "../components/ui/menu.js";
import { useIsomorphicLayoutEffect } from "../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../hooks/use-merged-refs.js";
import { useOverflowItems } from "../hooks/use-overflow-items.js";
import { useReducedMotion } from "../hooks/use-reduced-motion.js";
import { useScrollState } from "../hooks/use-scroll-state.js";
import { useStableCallback } from "../hooks/use-stable-callback.js";
import { useTightRow } from "../hooks/use-tight-row.js";
import { buttonVariants } from "./button-variants.js";

/** The words that a TabsList writes itself with `overflow="menu"`. */
export interface TabsListLabels {
  /** What the button says that opens the tabs without room. Default: "3 more". */
  more: (count: number) => string;
  /** Its name for screen readers, which begins with the words on it. Default: "3 more tabs". */
  moreName: (count: number) => string;
}

type Variant = "pill" | "line" | "ghost" | "enclosed";
type Size = "sm" | "md" | "lg";

/** What a list tells its tabs about how they look. */
interface TabsLook {
  variant: Variant;
  size: Size;
  isVertical: boolean;
  fullWidth: boolean;
  /** Whether a TabsIndicator draws the mark of the selected tab, so that the tab doesn't. */
  isMarked: boolean;
}

/** Whether the tabs run down. Tabs knows, and its list has to. */
export const TabsVerticalContext = createContext(false);

const LookContext = createContext<TabsLook>({
  variant: "pill",
  size: "md",
  isVertical: false,
  fullWidth: false,
  isMarked: false,
});

/** Takes the indicator's element. */
const IndicatorContext = createContext<((element: HTMLElement | null) => void) | undefined>(
  undefined,
);

type MenuParts = typeof MenuModule;

/** Where a tab is drawn: in the row, or as a line of the menu that holds those without room. */
interface TabPlace {
  as: "row" | "menu";
  /** For the tab in the row, which is measured. */
  ref?: RefCallback<HTMLElement> | undefined;
  className?: string | undefined;
  /** What draws a line of the menu. */
  Item?: MenuParts["MenuItem"] | undefined;
  /** Selects the tab that a line of the menu stands for. */
  choose?: (() => void) | undefined;
}
const PlaceContext = createContext<TabPlace>({ as: "row" });

export const useTabPlace = () => useContext(PlaceContext);

const pillCorners =
  "rounded-(--glowyx-tabs-radius,var(--glowyx-radius-control,calc(var(--radius)*4)))";

/** The short bar under the words of a selected tab that has a fill. */
const shortBar =
  "after:pointer-events-none after:absolute after:inset-x-3 after:bottom-0.5 after:h-(--glowyx-tabs-line,var(--glowyx-line-strong,--spacing(0.5))) after:rounded-full after:bg-primary";
const glow =
  "after:shadow-[0_0_8px_color-mix(in_oklab,var(--glow-1,transparent)_calc(var(--glow-dark,0)*80%),transparent)]";
const lineBar = {
  across: `after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:h-(--glowyx-tabs-line,var(--glowyx-line-strong,--spacing(0.5))) after:bg-primary ${glow}`,
  down: `after:pointer-events-none after:absolute after:inset-y-0 after:start-0 after:w-(--glowyx-tabs-line,var(--glowyx-line-strong,--spacing(0.5))) after:bg-primary ${glow}`,
};
const topBar = {
  across:
    "after:pointer-events-none after:absolute after:inset-x-3 after:top-0 after:h-(--glowyx-tabs-line,var(--glowyx-line-strong,--spacing(0.5))) after:rounded-full after:bg-primary",
  down: "after:pointer-events-none after:absolute after:inset-y-2 after:start-0 after:w-(--glowyx-tabs-line,var(--glowyx-line-strong,--spacing(0.5))) after:rounded-full after:bg-primary",
};

const bars = {
  pill: { across: shortBar, down: shortBar },
  ghost: { across: shortBar, down: shortBar },
  line: lineBar,
  enclosed: topBar,
};

/** The bar of each variant, on the tab or on the indicator. */
const barOf = ({ variant, size, isVertical }: TabsLook) =>
  cn(
    bars[variant][isVertical ? "down" : "across"],
    // It would touch the words of the smallest pill.
    variant === "pill" && size === "sm" && "after:bottom-0",
  );

const barOfSelected = "after:opacity-0 data-active:after:opacity-100";

/** What else marks the selected tab when it does so itself. */
const selected = {
  pill: "data-active:bg-background data-active:shadow-foreground/6 data-active:shadow-xs",
  ghost: "data-active:bg-primary/10",
  line: "",
  enclosed: "data-active:border-border data-active:bg-card",
};
/** The border on the side of the panel takes the panel's colour, and the line between them goes. */
const seam = { across: "data-active:border-b-card", down: "data-active:border-e-card" };

/** The same as an element of its own that lies behind the tabs. */
const indicator = {
  pill: `${pillCorners} bg-background shadow-foreground/6 shadow-xs`,
  ghost: `${pillCorners} bg-primary/10`,
  line: "",
  enclosed: "border border-border bg-card",
};
const indicatorSeam = {
  across: "rounded-t-(--glowyx-tabs-radius,--theme(--radius-md)) border-b-card",
  down: "rounded-s-(--glowyx-tabs-radius,--theme(--radius-md)) border-e-card",
};

const shapes = {
  pill: { across: pillCorners, down: pillCorners },
  ghost: {
    across: `${pillCorners} focus-visible:ring-inset`,
    down: `${pillCorners} focus-visible:ring-inset`,
  },
  line: {
    across: "rounded-t-sm focus-visible:ring-inset",
    down: "rounded-e-sm focus-visible:ring-inset",
  },
  enclosed: {
    // The fill stops short of the border, or a tab under the pointer would cover the panel's edge.
    across:
      "rounded-t-(--glowyx-tabs-radius,--theme(--radius-md)) border border-transparent bg-clip-padding focus-visible:ring-inset",
    down: "rounded-s-(--glowyx-tabs-radius,--theme(--radius-md)) border border-transparent bg-clip-padding focus-visible:ring-inset",
  },
};

const hovered = {
  pill: "",
  line: "",
  ghost: "[:where(&:not(:disabled,[data-disabled],[data-active]))]:hover:bg-muted",
  enclosed: "[:where(&:not(:disabled,[data-disabled],[data-active]))]:hover:bg-muted",
};

const texts = { sm: "text-[0.8125rem]", md: "text-sm", lg: "text-base" };
const sizes = {
  // The tray adds 8px of its own.
  pill: {
    sm: "h-(--glowyx-tabs-height,var(--glowyx-control-xs,--spacing(6))) px-2.5",
    md: "h-(--glowyx-tabs-height,var(--glowyx-control-sm,--spacing(8))) px-3.5",
    lg: "h-(--glowyx-tabs-height,calc(var(--glowyx-control-lg,--spacing(11))-0.5rem)) px-4",
  },
  ghost: {
    sm: "h-(--glowyx-tabs-height,var(--glowyx-control-sm,--spacing(8))) px-2.5",
    md: "h-(--glowyx-tabs-height,var(--glowyx-control-md,--spacing(10))) px-3.5",
    lg: "h-(--glowyx-tabs-height,var(--glowyx-control-lg,--spacing(11))) px-4",
  },
  line: {
    sm: "h-(--glowyx-tabs-height,var(--glowyx-control-sm,--spacing(8))) px-2.5",
    md: "h-(--glowyx-tabs-height,var(--glowyx-control-md,--spacing(10))) px-3",
    lg: "h-(--glowyx-tabs-height,var(--glowyx-control-lg,--spacing(11))) px-4",
  },
  enclosed: {
    sm: "h-(--glowyx-tabs-height,var(--glowyx-control-sm,--spacing(8))) px-3",
    md: "h-(--glowyx-tabs-height,var(--glowyx-control-md,--spacing(10))) px-4",
    lg: "h-(--glowyx-tabs-height,var(--glowyx-control-lg,--spacing(11))) px-5",
  },
};

/** What a tab looks like beside what all of them share. */
export function useTabClasses(): string {
  const look = useContext(LookContext);
  const { variant, size, isVertical, fullWidth, isMarked } = look;
  const run = isVertical ? "down" : "across";
  return cn(
    shapes[variant][run],
    texts[size],
    sizes[variant][size],
    hovered[variant],
    !isMarked && [barOf(look), barOfSelected, selected[variant]],
    !isMarked && variant === "enclosed" && seam[run],
    // As wide as the others, unless its words need more.
    fullWidth && !isVertical && "min-w-max flex-[1_0_0]",
  );
}

/** The line under a row, or beside a column. Drawn inside, so that the bar of a tab can cover it. */
const hairline = {
  across:
    "inset-shadow-[0_-1px_0_0_var(--border)] forced-colors:border-b forced-colors:border-[CanvasText]",
  down: "inset-shadow-[1px_0_0_0_var(--border)] rtl:inset-shadow-[-1px_0_0_0_var(--border)] forced-colors:border-s forced-colors:border-[CanvasText]",
};

const pillTray = [
  "rounded-(--glowyx-tabs-radius,var(--glowyx-radius-control,calc(var(--radius)*4))) bg-muted p-1",
  "data-[orientation=vertical]:rounded-(--glowyx-tabs-radius,--theme(--radius-xl))",
  // Forced colours drop the fill. The padding keeps the edge clear of a tab's focus outline.
  "forced-colors:border forced-colors:border-[CanvasText] forced-colors:p-1.5 forced-colors:scroll-px-1.5",
];

/** What a list looks like beside what all of them share. In a box, the box has the rest. */
function listClasses(variant: Variant, isVertical: boolean, fullWidth: boolean, isBoxed: boolean) {
  const whole = !isVertical && (fullWidth || variant === "line" || variant === "enclosed");
  return cn(
    whole ? "w-full" : "w-fit",
    variant === "pill" && pillTray,
    variant === "line" && !isBoxed && hairline[isVertical ? "down" : "across"],
    // It lies on the panel's edge, which only the selected tab covers.
    variant === "enclosed" && !isBoxed && (isVertical ? "-me-px py-4" : "-mb-px px-4"),
    isBoxed && "min-w-0 shrink",
  );
}

const boxClasses = {
  pill: "",
  ghost: "",
  line: hairline.across,
  // Clear of the panel's round corner.
  enclosed: "-mb-px px-4",
};

const selectedIn = (list: HTMLElement | null) =>
  list?.querySelector<HTMLElement>("[role=tab][aria-selected=true]") ?? null;

/** Brings a tab into view in its list. By hand, as scrollIntoView moves the page too. */
function reveal(list: HTMLElement, tab: HTMLElement, behavior: "smooth" | "instant") {
  const [around, own] = [list.getBoundingClientRect(), tab.getBoundingClientRect()];
  // The room that the focus ring needs.
  const missing = (start: number, end: number, from: number, to: number) =>
    start < from + 4 ? start - from - 4 : Math.max(0, end - to + 4);
  const left =
    list.scrollWidth > list.clientWidth
      ? missing(own.left, own.right, around.left, around.right)
      : 0;
  const top =
    list.scrollHeight > list.clientHeight
      ? missing(own.top, own.bottom, around.top, around.bottom)
      : 0;
  if (left || top) list.scrollBy?.({ left, top, behavior });
}

/**
 * Lays the indicator behind the selected tab. It glides only to another tab: after a resize, or when it
 * comes to be seen, it is simply there. `last` is the tab it was at.
 */
function place(element: HTMLElement, list: HTMLElement, last: { current: Element | null }) {
  const tab = selectedIn(list);
  // Nothing is laid out while it is in something hidden.
  const isShown = !!tab && tab.offsetWidth > 0;
  const glides = isShown && last.current !== null && last.current !== tab;
  last.current = isShown ? tab : null;
  element.hidden = !isShown;
  if (!isShown) return;
  const inside = tab.offsetParent === list;
  const left = tab.offsetLeft - (inside ? 0 : list.offsetLeft + list.clientLeft);
  const top = tab.offsetTop - (inside ? 0 : list.offsetTop + list.clientTop);
  const next = [left, top, tab.offsetWidth, tab.offsetHeight].map((size) => `${size}px`);
  const { style } = element;
  if (next.join() === [style.left, style.top, style.width, style.height].join()) return;
  style.transitionDuration = glides ? "" : "0s";
  [style.left = "", style.top = "", style.width = "", style.height = ""] = next;
}

/** The tabs of a row with a menu that others make room for. */
interface Stay {
  selected: HTMLElement | null;
  /**
   * The one that last came out of the menu. It stays when another tab of the row is selected, or the
   * arrow keys would lose it with their first step.
   */
  brought: HTMLElement | null;
}

export interface TabsRowProps extends BaseTabs.List.Props {
  variant: Variant;
  size: Size;
  fullWidth: boolean;
  overflow: "clip" | "arrows" | "menu";
  labels: Partial<TabsListLabels> | undefined;
  /** What every list has, whatever its variant. */
  shared: (state: BaseTabs.List.State) => string;
}

/** The list of tabs, with what stands beside it when they don't fit. */
export const TabsRow = forwardRef<HTMLDivElement, TabsRowProps>(function TabsRow(
  { variant, size, fullWidth, overflow, labels, shared, className, children, ...props },
  forwardedRef,
) {
  const isVertical = useContext(TabsVerticalContext);
  const [isMenuLost, setMenuLost] = useState(false);
  const crowd = isVertical || (overflow === "menu" && isMenuLost) ? "clip" : overflow;
  const list = useRef<HTMLElement | null>(null);
  const ref = useMergedRefs<HTMLElement>(list, forwardedRef as ForwardedRef<HTMLElement>);
  const isStill = useReducedMotion();

  const [mark, setMark] = useState<HTMLElement | null>(null);
  const markedTab = useRef<Element | null>(null);
  const placeMark = () => {
    if (mark && list.current) place(mark, list.current, markedTab);
  };

  const [stay, setStay] = useState<Stay>({ selected: null, brought: null });
  const latest = useRef<HTMLElement | null>(null);
  const onSelection = useStableCallback((isFirst: boolean) => {
    const tab = selectedIn(list.current);
    if (tab === latest.current) return;
    latest.current = tab;
    if (crowd === "menu") {
      const next = (now: Stay) => ({
        selected: tab,
        brought: tab?.hasAttribute("inert") ? tab : now.brought,
      });
      if (isFirst) setStay(next);
      // At once, or the browser would draw the row without its selected tab.
      else flushSync(() => setStay(next));
    }
    if (tab && list.current && !isFirst) {
      reveal(list.current, tab, isStill ? "instant" : "smooth");
    }
    placeMark();
  });
  // From the page itself, because Base UI tells nobody but its own parts which tab is selected.
  useIsomorphicLayoutEffect(() => {
    latest.current = null;
    onSelection(true);
    if (!list.current || typeof MutationObserver === "undefined") return;
    const observer = new MutationObserver(() => onSelection(false));
    // childList for a selected tab that is drawn anew: another element, but selected from the start.
    observer.observe(list.current, {
      attributeFilter: ["aria-selected"],
      childList: true,
      subtree: true,
    });
    return () => observer.disconnect();
  }, [onSelection, crowd]);

  // After every render, as only that finds a tab that came.
  useIsomorphicLayoutEffect(() => {
    if (!mark || !list.current) return;
    placeMark();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(placeMark);
    for (const element of [list.current, ...list.current.children]) {
      if (element !== mark) observer.observe(element, { box: "border-box" });
    }
    return () => observer.disconnect();
  });

  const look = useMemo<TabsLook>(
    () => ({ variant, size, isVertical, fullWidth, isMarked: mark !== null }),
    [variant, size, isVertical, fullWidth, mark],
  );
  const row = (tabs: ReactNode, own?: string) => (
    <BaseTabs.List
      ref={ref as RefCallback<HTMLDivElement>}
      data-slot="tabs-list"
      data-variant={variant}
      data-size={size}
      className={(state) =>
        cn(
          shared(state),
          listClasses(variant, isVertical, fullWidth, crowd !== "clip"),
          // The indicator is placed in it, and lies behind the words.
          mark && "relative isolate",
          own,
          typeof className === "function" ? className(state) : className,
        )
      }
      {...props}
    >
      <IndicatorContext.Provider value={setMark}>{tabs}</IndicatorContext.Provider>
    </BaseTabs.List>
  );
  return (
    <LookContext.Provider value={look}>
      {crowd === "clip" && row(children)}
      {crowd === "arrows" && (
        <ArrowsBox list={list} row={row} variant={variant} size={size}>
          {children}
        </ArrowsBox>
      )}
      {crowd === "menu" && (
        <MenuBox
          row={row}
          variant={variant}
          fullWidth={fullWidth}
          stay={stay}
          labels={labels}
          onLost={() => setMenuLost(true)}
        >
          {children}
        </MenuBox>
      )}
    </LookContext.Provider>
  );
});

interface BoxProps {
  row: (tabs: ReactNode, own?: string) => ReactNode;
  variant: Variant;
  children: ReactNode;
}

const px = (value: string) => Number.parseFloat(value) || 0;

function ArrowsBox({
  list,
  row,
  variant,
  size,
  children,
}: BoxProps & { list: { current: HTMLElement | null }; size: Size }) {
  const box = useRef<HTMLDivElement | null>(null);
  const { atStart, atEnd } = useScrollState({ target: list, axis: "x" });
  const isStill = useReducedMotion();
  const [isCrowded, setIsCrowded] = useState(false);

  // By the width of the box, not of the list: the arrows take room themselves, and would hold on to it
  // when everything fits without them.
  useIsomorphicLayoutEffect(() => {
    const [around, tabs] = [box.current, list.current];
    if (!around || !tabs) return;
    const measure = () => {
      const style = getComputedStyle(around);
      const room = around.clientWidth - px(style.paddingLeft) - px(style.paddingRight);
      const needed = tabs.scrollWidth + tabs.offsetWidth - tabs.clientWidth;
      setIsCrowded(tabs.scrollWidth > tabs.clientWidth + 1 && needed > room + 1);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    for (const element of [around, ...tabs.children]) {
      observer.observe(element, { box: "border-box" });
    }
    return () => observer.disconnect();
  });

  // The arrows have just taken some of the room that the selected tab was in.
  useEffect(() => {
    const tab = selectedIn(list.current);
    if (isCrowded && tab && list.current) reveal(list.current, tab, "instant");
  }, [isCrowded, list]);

  const arrow = (side: "start" | "end", isLast: boolean) => {
    const Icon = side === "start" ? ChevronLeftIcon : ChevronRightIcon;
    return (
      // The arrow keys do the same, so it is for the pointer alone.
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        data-slot="tabs-arrow"
        data-side={side}
        data-disabled={isLast ? "" : undefined}
        className={cn(
          buttonVariants({ variant: "ghost", size: size === "sm" ? "icon-xs" : "icon-sm" }),
          "text-muted-foreground",
        )}
        // The focus stays where it is.
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => {
          const tabs = list.current;
          if (!tabs) return;
          const isRtl = getComputedStyle(tabs).direction === "rtl";
          const left = tabs.clientWidth * 0.8 * ((side === "end") === isRtl ? -1 : 1);
          tabs.scrollBy?.({ left, behavior: isStill ? "instant" : "smooth" });
        }}
      >
        <Icon aria-hidden="true" data-slot="tabs-arrow-icon" className="rtl:rotate-180" />
      </button>
    );
  };
  return (
    <div
      ref={box}
      data-slot="tabs-list-box"
      data-variant={variant}
      className={cn(
        "flex w-full min-w-0 max-w-full shrink-0 items-center gap-1",
        boxClasses[variant],
      )}
    >
      {row(children)}
      {/* Both beside each other: one at each end would push the tabs aside whenever it came or went. */}
      {isCrowded && (
        <span data-slot="tabs-arrows" className="flex flex-none items-center ps-1 print:hidden">
          {arrow("start", atStart)}
          {arrow("end", atEnd)}
        </span>
      )}
    </div>
  );
}

/** The children, out of their fragments. In each of those the keys begin anew, so theirs goes before. */
function flatten(children: ReactNode, around = ""): { key: string; child: ReactNode }[] {
  return Children.toArray(children).flatMap((child, at) => {
    const key = `${around}${isValidElement(child) ? child.key : at}`;
    return isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment
      ? flatten(child.props.children, key)
      : [{ key, child }];
  });
}

/** Menu, once a row has needed it. It weighs more than the rest of Tabs, so no other row loads it. */
let menuParts: MenuParts | undefined;

interface MoreTabsProps {
  /** For screen readers. */
  name: string;
  text: string;
  className: string;
  finalFocus: () => HTMLElement | boolean;
  /** Called when Menu can't be loaded, as without a network. */
  onLost: () => void;
  /** The lines of the menu. */
  children: (Item: MenuParts["MenuItem"]) => ReactNode;
}

/** Whether the focus has gone on from a menu that closes, such as into a dialog that an entry opened. */
function hasGoneOn(): boolean {
  let element = document.activeElement;
  while (element?.shadowRoot?.activeElement) element = element.shadowRoot.activeElement;
  return element !== null && element !== document.body && !element.closest("[role=menu]");
}

/** The button for the tabs without room, and the menu that it opens. */
function MoreTabs({ name, text, className, finalFocus, onLost, children }: MoreTabsProps) {
  const [parts, setParts] = useState(menuParts);
  const button = useRef<HTMLButtonElement>(null);
  const isPressed = useRef(false);
  const lost = useStableCallback(onLost);
  useEffect(() => {
    if (parts) return;
    let isHere = true;
    import("../components/ui/menu.js").then(
      (loaded) => {
        menuParts = loaded;
        if (!isHere) return;
        const { current } = button;
        // Asked of its own tree: in a shadow root, the document knows only the host.
        const tree = current?.getRootNode() as Document | ShadowRoot | undefined;
        const hadFocus = current !== null && current === tree?.activeElement;
        // Menu's own button takes the place of ours, and gets what was done to it before.
        flushSync(() => setParts(loaded));
        if (hadFocus) button.current?.focus({ preventScroll: true });
        if (isPressed.current) button.current?.click();
      },
      () => {
        if (isHere) lost();
      },
    );
    return () => {
      isHere = false;
    };
  }, [parts, lost]);

  const own = {
    ref: button,
    "data-slot": "tabs-more",
    "aria-label": name,
    className,
    children: (
      <>
        {text}
        <ChevronDownIcon
          aria-hidden="true"
          data-slot="tabs-more-icon"
          className="-me-0.5 size-4 shrink-0"
        />
      </>
    ),
  };
  if (!parts) {
    return (
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded="false"
        onClick={() => {
          isPressed.current = true;
        }}
        {...own}
      />
    );
  }
  const { Menu, MenuContent, MenuItem, MenuTrigger } = parts;
  return (
    <Menu>
      <MenuTrigger {...own} />
      <MenuContent align="end" finalFocus={finalFocus}>
        {children(MenuItem)}
      </MenuContent>
    </Menu>
  );
}

function MenuBox({
  row,
  variant,
  fullWidth,
  stay,
  labels,
  onLost,
  children,
}: BoxProps & {
  fullWidth: boolean;
  stay: Stay;
  labels: TabsRowProps["labels"];
  onLost: () => void;
}) {
  const all = flatten(children);
  const [elements] = useState(() => new Map<string, HTMLElement>());
  const chosen = useRef<HTMLElement | null>(null);
  const box = useRef<HTMLElement | null>(null);
  const { ref, itemRef, moreRef, hidden } = useOverflowItems({
    count: all.length,
    priority(index) {
      // By its key: while rendering, its place may still be that of another tab.
      const tab = elements.get(all[index]?.key ?? "");
      if (!tab) return 0;
      if (tab === stay.selected) return Number.POSITIVE_INFINITY;
      return tab === stay.brought ? 1 : 0;
    },
  });
  const isShort = hidden.size > 0;
  // Only the selected tab is left, and gets narrower itself.
  const isTight = isShort && hidden.size >= elements.size - 1;
  useTightRow(box, "tabs-more-box");
  const count = hidden.size;
  const classes = useTabClasses();
  const text = labels?.more?.(count) ?? `${count} more`;
  return (
    <div
      ref={useMergedRefs<HTMLElement>(box, ref)}
      data-slot="tabs-list-box"
      data-variant={variant}
      className={cn(
        "flex w-full min-w-0 max-w-full shrink-0 items-center gap-1",
        boxClasses[variant],
        // What is measured is the room for the tabs, so the tray's padding hangs over.
        variant === "pill" && "px-1 forced-colors:px-[calc(0.375rem+1px)]",
      )}
    >
      {row(
        all.map(({ key, child }, index) => (
          <RowPlace
            // Its own, so that a tab keeps the focus when one before it comes or goes.
            key={key}
            id={key}
            itemRef={itemRef(index)}
            elements={elements}
            className={cn(
              // Those that have grown fill the row at any width, and no other would ever come back.
              isShort && "flex-none",
              isTight &&
                (hidden.has(index)
                  ? "min-w-(--glowyx-tight-row-hold)"
                  : // Plain words get an ellipsis.
                    "min-w-0 flex-initial [&:not(:has(*))]:block [&:not(:has(*))]:truncate"),
            )}
          >
            {child}
          </RowPlace>
        )),
        cn(
          fullWidth && "flex-1 justify-between",
          variant === "pill" &&
            "-mx-1 forced-colors:-mx-[calc(0.375rem+1px)] max-w-[calc(100%+0.5rem)]",
          variant === "pill" && fullWidth && "w-auto",
        ),
      )}
      {isShort && (
        <span ref={moreRef} data-slot="tabs-more-box" className="flex flex-none ps-1 print:hidden">
          <MoreTabs
            name={labels?.moreName?.(count) ?? `${text} ${count === 1 ? "tab" : "tabs"}`}
            text={text}
            className={cn(
              "relative inline-flex shrink-0 cursor-(--glowyx-cursor-action,pointer) items-center justify-center gap-1 whitespace-nowrap font-medium text-muted-foreground",
              "transition-[color,background-color] duration-150 hover:text-foreground motion-reduce:transition-none data-popup-open:text-foreground",
              "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
              classes,
              "min-w-0 flex-none px-2.5",
            )}
            // To the tab, which says that it is selected now. Its panel is the next stop.
            finalFocus={() => {
              const tab = chosen.current;
              chosen.current = null;
              // An owner may have refused it, and may ask why in a dialog.
              if (hasGoneOn()) return false;
              return tab?.getAttribute("aria-selected") === "true" ? tab : true;
            }}
            onLost={onLost}
          >
            {(Item) =>
              [...hidden].map((index) => (
                <PlaceContext.Provider
                  key={index}
                  value={{
                    as: "menu",
                    Item,
                    choose() {
                      chosen.current = elements.get(all[index]?.key ?? "") ?? null;
                      // The tab itself does the rest, with its own onClick.
                      chosen.current?.click();
                    },
                  }}
                >
                  {all[index]?.child}
                </PlaceContext.Provider>
              ))
            }
          </MoreTabs>
        </span>
      )}
    </div>
  );
}

function RowPlace({
  id,
  itemRef,
  elements,
  className,
  children,
}: {
  id: string;
  itemRef: RefCallback<HTMLElement>;
  elements: Map<string, HTMLElement>;
  className: string;
  children: ReactNode;
}) {
  // The same function each time: another one would let go of the tab, and the row be measured again.
  const ref = useCallback(
    (element: HTMLElement | null) => {
      if (element) elements.set(id, element);
      else elements.delete(id);
      itemRef(element);
    },
    [id, itemRef, elements],
  );
  const place = useMemo<TabPlace>(
    () => ({
      as: "row",
      ref,
      // On paper there is no menu to open, so every tab is there. The hook hides them by their style.
      className: cn("print:static! print:visible!", className),
    }),
    [ref, className],
  );
  return <PlaceContext.Provider value={place}>{children}</PlaceContext.Provider>;
}

/** A tab without room, as a line of the menu. */
export function TabMenuItem({ disabled, children }: { disabled: boolean; children: ReactNode }) {
  const { choose, Item } = useTabPlace();
  if (!Item) return null;
  return (
    <Item data-slot="tabs-menu-item" disabled={disabled} onClick={choose}>
      {children}
    </Item>
  );
}

/** The classes of a list's TabsIndicator, and the ref by which the list finds it. */
export function useTabsIndicator() {
  const look = useContext(LookContext);
  const { variant, isVertical } = look;
  return {
    classes: cn(
      indicator[variant],
      variant === "enclosed" && indicatorSeam[isVertical ? "down" : "across"],
      barOf(look),
    ),
    ref: useContext(IndicatorContext),
  };
}
