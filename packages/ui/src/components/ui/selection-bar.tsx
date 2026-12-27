"use client";

import { Toolbar } from "@base-ui/react/toolbar";
import { cn } from "cn";
import { EllipsisIcon, LoaderCircleIcon, XIcon } from "lucide-react";
import {
  Children,
  type ComponentPropsWithoutRef,
  createContext,
  type FocusEvent,
  forwardRef,
  isValidElement,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useEdgeInset } from "../../hooks/use-edge-inset.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useOverflowItems } from "../../hooks/use-overflow-items.js";
import { buttonVariants } from "../../lib/button-variants.js";
import { coverEdge } from "../../lib/cover-edge.js";
import { isEditable } from "../../lib/hotkey.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { isFocusable, tabbableIn } from "../../lib/tabbable.js";
import { Menu, MenuContent, MenuItem, MenuShortcut, MenuTrigger } from "./menu.js";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip.js";
import { TooltipShortcut } from "./tooltip-extras.js";

/** The words of a SelectionBar. `format` writes a number in the bar's `locale`. */
export interface SelectionBarLabels {
  /** How many are selected, which is also said aloud. Default `"3 selected"`, and `"Nothing selected"` for 0. */
  count: (count: number, format: (value: number) => string) => string;
  /** The button that selects the rest. Default `"Select all 1,240"`. */
  selectAll: (total: number, format: (value: number) => string) => string;
  /** The name of the button with the cross. Default `"Clear selection"`. */
  clear: string;
  /** The name of the button for the actions that don't fit. Default `"More actions"`. */
  more: string;
}

const words: SelectionBarLabels = {
  count: (count, format) => (count > 0 ? `${format(count)} selected` : "Nothing selected"),
  selectAll: (total, format) => `Select all ${format(total)}`,
  clear: "Clear selection",
  more: "More actions",
};

export interface SelectionBarOwnProps {
  /** How many are selected. The bar is there from 1 on. */
  count: number;
  /** How many there are, for `onSelectAll`. */
  total?: number | undefined;
  /** Selects all of them. Its button shows while fewer than `total` are selected. */
  onSelectAll?: (() => void) | undefined;
  /** Clears the selection: for SelectionBarClear and the Escape key. */
  onClear?: (() => void) | undefined;
  /**
   * `floating` is a pill over the list, `replace` a tinted row that takes the place of `head`. Default
   * `"floating"`.
   */
  variant?: "floating" | "replace" | undefined;
  /**
   * The edge a floating bar keeps to. At the bottom it goes after the list, at the top before it.
   * Default `"bottom"`.
   */
  side?: "bottom" | "top" | undefined;
  /**
   * How a floating bar stays in view: `sticky` within the box that holds the list, `fixed` in the
   * window, `absolute` at the edge of a positioned box whose content scrolls. Default `"sticky"`.
   */
  strategy?: "sticky" | "fixed" | "absolute" | undefined;
  /** What stands there while nothing is selected, for the variant `replace`. It keeps its height. */
  head?: ReactNode | undefined;
  /**
   * Whether actions with an icon show their name too. Where the bar has little room they show the icon
   * alone in any case, and the name stays for screen readers. Default `true`.
   */
  showLabels?: boolean | undefined;
  /** The height of the buttons: 28 or 32px. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** Names the bar for screen readers. Default `"Actions for the selection"`. */
  label?: string | undefined;
  /** The words, for another language. */
  labels?: Partial<SelectionBarLabels> | undefined;
  /** For the numbers. Default the visitor's own. */
  locale?: Intl.LocalesArgument | undefined;
  /**
   * The list, where Escape clears the selection and to which the focus goes back. Default: the element
   * around the bar.
   */
  target?: RefObject<HTMLElement | null> | undefined;
}

export type SelectionBarProps = SelectionBarOwnProps & Toolbar.Root.Props;

interface Bar {
  count: number;
  total: number | undefined;
  onSelectAll: (() => void) | undefined;
  onClear: (() => void) | undefined;
  format: (value: number) => string;
  words: SelectionBarLabels;
  showLabels: boolean;
  size: "sm" | "md";
  side: "bottom" | "top";
}

const BarContext = createContext<Bar | null>(null);

function useBar(part: string): Bar {
  const bar = useContext(BarContext);
  if (!bar) throw new Error(`Glowyx UI: ${part} must be inside a SelectionBar.`);
  return bar;
}

/** Somebody who ticks a box and takes it back at once sees no bar. In milliseconds. */
const LATE = 100;
/** While boxes are being ticked the count is said once a second at most. */
const PAUSE = 1000;

const pill = "rounded-(--glowyx-radius-control,calc(var(--radius)*4))";

const barClasses = {
  floating: [
    "pointer-events-auto max-w-full border border-border bg-popover text-popover-foreground",
    pill,
    popupClasses.shadow,
    "@max-md/selection-bar:w-full",
    "transition-[opacity,translate] duration-150 ease-out motion-reduce:transition-none",
  ].join(" "),
  replace:
    "w-full rounded-md bg-primary/10 text-foreground forced-colors:outline [grid-area:1/1] starting:opacity-0 transition-opacity duration-150 motion-reduce:transition-none",
};

/** It comes from the edge it stands at. */
const moves = {
  bottom:
    "starting:translate-x-0 starting:translate-y-2 starting:opacity-0 data-ending-style:translate-y-2 data-ending-style:opacity-0",
  top: "starting:translate-x-0 starting:-translate-y-2 starting:opacity-0 data-ending-style:-translate-y-2 data-ending-style:opacity-0",
};

const paddings = {
  floating: { sm: "p-1 ps-3.5", md: "p-1.5 ps-4.5" },
  replace: {
    sm: "min-h-9 py-1 ps-3 pe-1 @max-xs/selection-bar:py-0",
    md: "min-h-10 py-1 ps-3 pe-1 @max-xs/selection-bar:py-0",
  },
};

/** Only the pill takes the pointer, not the empty strip beside it. */
const strip = "pointer-events-none flex w-full justify-center @container/selection-bar";

const places = {
  // `data-…:`, because styles.css leaves the bare word out: it stands in too many comments.
  sticky: {
    // In the flow after the list, so the last row has room above it.
    bottom:
      "data-[strategy=sticky]:sticky bottom-[calc(var(--glowyx-inset-bottom,0px)+env(safe-area-inset-bottom)+1rem)] z-20 pt-4",
    // Without a height, or the rows would move away under the pointer as it comes.
    top: "data-[strategy=sticky]:sticky top-[calc(var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))+0.5rem)] z-20 h-0 items-start",
  },
  fixed: {
    bottom:
      "fixed inset-x-0 bottom-[calc(var(--glowyx-inset-before,0px)+env(safe-area-inset-bottom))] z-40 p-4",
    top: "fixed inset-x-0 top-[calc(var(--glowyx-inset-before,0px)+env(safe-area-inset-top))] z-40 p-4",
  },
  absolute: {
    bottom: "absolute inset-x-0 bottom-0 z-20 p-4",
    top: "absolute inset-x-0 top-0 z-20 p-4",
  },
};

/** The popup an element is in, when the list isn't in it too: Escape and the focus are its own there. */
function popupAround(element: Element | null, list: Element): Element | null {
  const popup = element?.closest(
    "[role=dialog],[role=alertdialog],[role=menu],[role=listbox],[popover]",
  );
  if (!popup || popup.contains(list)) return null;
  // A listbox inside is no popup: its options are what is selected.
  return popup.matches("[role=listbox]") && list.contains(popup) ? null : popup;
}

/** Has something open. In a tree or a table the word says that its branch is unfolded. */
const OPENER = "[aria-expanded=true]:not([role=treeitem],[role=row],[role=gridcell])";

const activeIn = (element: Element) =>
  (element.getRootNode() as Document | ShadowRoot).activeElement;

/** Room beside the bar, in pixels: the gap between it and the edge that it sticks to, and as much again. */
const BESIDE = 32;

/** Scrolls what has got the focus by keyboard out from under the bar. */
function uncover(element: Element | null, bar: HTMLElement | null) {
  if (!(element instanceof HTMLElement) || !bar || bar.contains(element)) return;
  if (!element.matches(":focus-visible")) return;
  const over = bar.getBoundingClientRect();
  const at = element.getBoundingClientRect();
  // Beside the bar counts too: the box at the start of a row has the focus, and its text is covered.
  // So does the gap between the bar and its edge: only a strip of the row shows there.
  const { side } = bar.dataset;
  const top = over.top - (side === "top" ? BESIDE : 0);
  const bottom = over.bottom + (side === "bottom" ? BESIDE : 0);
  if (at.bottom <= top || at.top >= bottom) return;
  const before = element.style.scrollMarginBlock;
  element.style.scrollMarginBlock = `${over.height + BESIDE}px`;
  element.scrollIntoView({ block: "nearest" });
  element.style.scrollMarginBlock = before;
}

/**
 * Comes up when things are selected, says how many, and holds what can be done with them. It never
 * takes the focus: people go on selecting, and reach it with Tab after the list. It knows nothing of
 * the list but the number.
 */
export const SelectionBar = forwardRef<HTMLDivElement, SelectionBarProps>(function SelectionBar(
  {
    count,
    total,
    onSelectAll,
    onClear,
    variant = "floating",
    side = "bottom",
    strategy = "sticky",
    head,
    showLabels = true,
    size = "md",
    label = "Actions for the selection",
    labels,
    locale: localeProp,
    target,
    className,
    children,
    onFocus,
    ...props
  },
  ref,
) {
  const say = { ...words, ...labels };
  const locale = useFormatLocale(localeProp);
  const format = (value: number) => new Intl.NumberFormat(locale).format(value);
  const { announce, region } = useAnnounce({ delay: PAUSE });

  const selected = count > 0;
  const replaces = variant === "replace";
  const [phase, setPhase] = useState<"closed" | "open" | "closing">(selected ? "open" : "closed");
  /** Stays while the bar fades: "0 selected" would be read in passing. */
  const [last, setLast] = useState(count);
  if (selected && last !== count) setLast(count);

  const anchor = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const setBar = useMergedRefs(ref, bar);
  const headBox = useRef<HTMLDivElement>(null);
  /** What had the focus in the list last. */
  const cameFrom = useRef<HTMLElement | null>(null);
  /** Whether the focus is in the bar, or in a popup that an action has opened. */
  const isInside = useRef(false);

  // In place of the head it doesn't fade out: the head is back at once, and may get the focus back.
  const isOpen = phase !== "closed" && (selected || !replaces);
  const inset = useEdgeInset(side, { active: phase === "open" && strategy === "fixed" });
  const place = useRef<HTMLDivElement>(null);
  const setPlace = useMergedRefs(place, inset);
  const sticks = phase === "open" && strategy === "sticky" && side === "bottom";
  useEffect(() => {
    if (sticks && place.current) return coverEdge(place.current);
  }, [sticks]);

  const getList = useCallback(
    // eslint-disable-next-line -- the compiler may leave this one as it is
    () => target?.current ?? anchor.current?.parentElement ?? null,
    [target],
  );

  useEffect(() => {
    if (selected) {
      if (phase === "open") return;
      const timer = setTimeout(() => setPhase("open"), phase === "closing" ? 0 : LATE);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line -- only an effect knows it
    if (phase === "open") setPhase(replaces ? "closed" : "closing");
    if (phase !== "closing") return;
    let current = true;
    const moving = bar.current?.getAnimations?.() ?? [];
    Promise.allSettled(moving.map(({ finished }) => finished)).then(() => {
      if (current) setPhase("closed");
    });
    return () => {
      current = false;
    };
  }, [selected, phase, replaces]);

  const before = useRef(count);
  const spoken = say.count(count, format);
  useEffect(() => {
    if (before.current === count) return;
    before.current = count;
    announce(spoken);
  }, [count, spoken, announce]);

  // Before the bar leaves the page: the focus in it would be nowhere after that.
  useIsomorphicLayoutEffect(() => {
    if (selected || !isInside.current) return;
    isInside.current = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    /** A question that an action asked may still be on the screen, and give the focus back late. */
    let looks = 40;
    const giveBack = () => {
      const list = getList();
      if (!list) return;
      const active = activeIn(list) ?? list.ownerDocument.activeElement;
      if (popupAround(active, list) && looks > 0) {
        looks -= 1;
        timer = setTimeout(giveBack, 50);
        return;
      }
      const isNowhere = !active || active === list.ownerDocument.body;
      if (!isNowhere && !bar.current?.contains(active)) return;
      const from = cameFrom.current;
      const next =
        from && list.contains(from) && isFocusable(from)
          ? from
          : tabbableIn(list).find((element) => !bar.current?.contains(element));
      if (next) next.focus();
      else {
        if (!list.hasAttribute("tabindex")) {
          // Only for now, or a press on any text in it would focus the whole list.
          list.tabIndex = -1;
          list.addEventListener("blur", () => list.removeAttribute("tabindex"), { once: true });
        }
        list.focus();
      }
    };
    giveBack();
    return () => clearTimeout(timer);
  }, [selected, getList]);

  // The head goes out of sight with what has the focus in it.
  useIsomorphicLayoutEffect(() => {
    if (!isOpen) return;
    const active = headBox.current && activeIn(headBox.current);
    if (active && headBox.current?.contains(active) && bar.current) {
      // Not the Tab stop of the bar: it has none before its buttons have found their order.
      [...bar.current.querySelectorAll("button")].find(isFocusable)?.focus();
    }
    if (anchor.current) uncover(activeIn(anchor.current), bar.current);
  }, [isOpen]);

  const latestClear = useRef(onClear);
  useEffect(() => {
    latestClear.current = onClear;
  });
  useEffect(() => {
    const list = getList();
    if (!list) return;
    const onFocusIn = ({ target }: globalThis.FocusEvent) => {
      const element = target as HTMLElement;
      if (bar.current?.contains(element) || popupAround(element, list)) return;
      cameFrom.current = element;
      isInside.current = false;
      // After the browser has scrolled to it by itself.
      requestAnimationFrame(() => uncover(element, bar.current));
    };
    list.addEventListener("focusin", onFocusIn);
    return () => list.removeEventListener("focusin", onFocusIn);
  }, [getList]);

  // The bar itself is another place, and comes and goes.
  // biome-ignore lint/correctness/useExhaustiveDependencies: isOpen says when
  useEffect(() => {
    const list = getList();
    if (!list || !selected) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const [from] = event.composedPath();
      if (event.key !== "Escape" || event.isComposing) return;
      if (!latestClear.current || !(from instanceof Element)) return;
      const isInBar = bar.current?.contains(from);
      if (!list.contains(from) && !isInBar) return;
      // Base UI swallows every key but Tab on a button that is out of use, and means nothing by it.
      const isSwallowed = isInBar && from.matches("[aria-disabled=true]");
      if (event.defaultPrevented && !isSwallowed) return;
      // Escape belongs to the topmost thing: a popup, an open field, a text being written.
      if (popupAround(from, list) || isEditable(from) || from.matches(OPENER)) return;
      event.preventDefault();
      if (dialog) event.stopPropagation();
      latestClear.current();
    };
    // Late, so that a handler in the list, such as one that ends a drag, comes first. In a dialog it
    // has to be earlier than the dialog's own, or the whole dialog would close.
    const dialog = list.closest("[role=dialog],[role=alertdialog]");
    const places = dialog ? [list, bar.current] : [list.ownerDocument.body];
    for (const place of places) place?.addEventListener("keydown", onKeyDown as EventListener);
    return () => {
      for (const place of places) place?.removeEventListener("keydown", onKeyDown as EventListener);
    };
  }, [getList, selected, isOpen]);

  const toolbar = isOpen && (
    <Toolbar.Root
      aria-label={label}
      {...props}
      ref={setBar}
      data-slot="selection-bar"
      data-variant={variant}
      data-size={size}
      data-side={replaces ? undefined : side}
      data-ending-style={phase === "closing" ? "" : undefined}
      className={mergeClassName(
        cn(
          "flex min-w-0 items-center gap-1 text-sm",
          barClasses[variant],
          !replaces && moves[side],
          paddings[variant][size],
          // On its way out it can't be pressed any more.
          phase === "closing" && "pointer-events-none",
        ),
        className,
      )}
      onFocus={(event: FocusEvent<HTMLDivElement>) => {
        // Also for a popup of an action: React hands its events on along the tree of components.
        isInside.current = true;
        onFocus?.(event as Parameters<NonNullable<typeof onFocus>>[0]);
      }}
    >
      {children}
    </Toolbar.Root>
  );

  return (
    <BarContext.Provider
      value={{
        count: last,
        total,
        onSelectAll,
        onClear,
        format,
        words: say,
        showLabels,
        size,
        side,
      }}
    >
      {replaces ? (
        <div
          data-slot="selection-bar-place"
          className="grid w-full min-w-0 items-stretch @container/selection-bar"
        >
          <div
            ref={headBox}
            data-slot="selection-bar-head"
            className={cn("min-w-0 [grid-area:1/1]", isOpen && "invisible")}
          >
            {head}
          </div>
          {toolbar}
        </div>
      ) : (
        toolbar && (
          <div
            ref={setPlace}
            data-slot="selection-bar-place"
            data-strategy={strategy}
            className={cn(strip, places[strategy][side])}
          >
            {toolbar}
          </div>
        )
      )}
      {!replaces && isOpen && strategy === "fixed" && side === "bottom" && (
        // Room for it under the last row.
        <div aria-hidden="true" data-slot="selection-bar-room" className="h-20" />
      )}
      {/* Always there, or what is said as the bar appears would be missed. Out of the flow. */}
      <span
        ref={anchor}
        data-slot="selection-bar-voice"
        className="absolute size-0 overflow-hidden"
      >
        {region}
      </span>
    </BarContext.Provider>
  );
});

export interface SelectionBarCountProps extends Omit<ComponentPropsWithoutRef<"span">, "children"> {
  /** Writes the text from the number. Default: the bar's `labels.count`, which is also what is said aloud. */
  children?: ((count: number) => ReactNode) | undefined;
}

/** "3 selected", and the button that selects all the others. Goes first. */
export const SelectionBarCount = forwardRef<HTMLSpanElement, SelectionBarCountProps>(
  function SelectionBarCount({ children, className, ...props }, ref) {
    const { count, total, onSelectAll, format, words, size } = useBar("SelectionBarCount");
    const isRest = total !== undefined && count < total;
    /** While it has the focus the button stays, out of use, or its own press would lose the focus. */
    const [isFocused, setIsFocused] = useState(false);
    const selectAll = useRef<HTMLButtonElement>(null);
    /** Somebody presses something. */
    const isPress = useRef(false);
    // A press on an action takes the focus from the button. If the button went at once, the action would
    // move from under the pointer and miss its click, so the button stays until the press is over.
    useEffect(() => {
      if (!isFocused) return;
      const begin = () => {
        isPress.current = true;
      };
      const end = () =>
        setTimeout(() => {
          isPress.current = false;
          const button = selectAll.current;
          if (button && !button.matches(":focus")) setIsFocused(false);
        });
      window.addEventListener("pointerdown", begin, true);
      window.addEventListener("pointerup", end, true);
      window.addEventListener("pointercancel", end, true);
      return () => {
        isPress.current = false;
        window.removeEventListener("pointerdown", begin, true);
        window.removeEventListener("pointerup", end, true);
        window.removeEventListener("pointercancel", end, true);
      };
    }, [isFocused]);
    return (
      <>
        {/* On the narrowest phones one over the other, or a long number would push out the cross. */}
        <span
          data-slot="selection-bar-text"
          className="flex shrink-0 items-center gap-1 @max-xs/selection-bar:flex-col @max-xs/selection-bar:items-start @max-xs/selection-bar:gap-0"
        >
          <span
            ref={ref}
            data-slot="selection-bar-count"
            className={cn(
              "whitespace-nowrap font-medium tabular-nums @max-xs/selection-bar:leading-4",
              size === "sm" && "text-[0.8125rem]",
              className,
            )}
            suppressHydrationWarning
            {...props}
          >
            {children ? children(count) : words.count(count, format)}
          </span>
          {onSelectAll && total !== undefined && (isRest || isFocused) && (
            <Toolbar.Button
              ref={selectAll}
              data-slot="selection-bar-select-all"
              className={cn(
                buttonVariants({ variant: "link", size: "sm" }),
                "h-7 px-2 @max-xs/selection-bar:h-6 @max-xs/selection-bar:px-0",
                size === "sm" && "text-xs",
              )}
              disabled={!isRest}
              onFocus={() => setIsFocused(true)}
              onBlur={() => {
                if (!isPress.current) setIsFocused(false);
              }}
              onClick={onSelectAll}
              suppressHydrationWarning
            >
              {words.selectAll(total, format)}
            </Toolbar.Button>
          )}
        </span>
        <span
          aria-hidden="true"
          data-slot="selection-bar-line"
          className="mx-1.5 h-5 w-px shrink-0 bg-border @max-xs/selection-bar:hidden forced-colors:bg-[CanvasText]"
        />
      </>
    );
  },
);

/** What an action knows of its place among the others. */
interface Item {
  place: "bar" | "menu";
  /** It doesn't fit, and is in the menu. */
  isHidden: boolean;
  /** This one runs. */
  works: boolean;
  /** Another one runs. */
  waits: boolean;
  run: (action: () => unknown) => void;
  report: (loading: boolean) => void;
}

const ItemContext = createContext<Item | null>(null);

function withKey(keys: ReadonlySet<string>, key: string, isIn: boolean): ReadonlySet<string> {
  if (keys.has(key) === isIn) return keys;
  const next = new Set(keys);
  if (isIn) next.add(key);
  else next.delete(key);
  return next;
}

const buttonClasses = (size: "sm" | "md", isIcon: boolean) =>
  cn(
    buttonVariants({ variant: "ghost", size: isIcon ? "icon-sm" : "sm" }),
    !isIcon && "px-3",
    size === "sm" && (isIcon ? "size-7" : "h-7 px-2.5 text-xs"),
  );

const spinner = (
  <LoaderCircleIcon
    aria-hidden="true"
    data-slot="selection-bar-spinner"
    className="animate-spin motion-reduce:animate-none"
  />
);

export interface SelectionBarActionsProps extends ComponentPropsWithoutRef<"div"> {
  /** SelectionBarActions, the most wanted first. Straight inside: a fragment counts as one. */
  children?: ReactNode | undefined;
}

/** The row of actions. Those that don't fit go into a menu at its end, in the same order. */
export const SelectionBarActions = forwardRef<HTMLDivElement, SelectionBarActionsProps>(
  function SelectionBarActions({ children, className, ...props }, ref) {
    const { words, size, side } = useBar("SelectionBarActions");
    const items = Children.toArray(children);
    /** By key and not by place, since others may come and go while one runs. */
    const keys = items.map((item, at) => String((isValidElement(item) && item.key) || at));
    const { ref: measure, itemRef, moreRef, hidden } = useOverflowItems({ count: items.length });
    const row = useRef<HTMLDivElement>(null);
    const setRow = useMergedRefs(ref, row, measure);
    /** What runs because of a press here, and what the app says is running. */
    const [pressed, setPressed] = useState<ReadonlySet<string>>(() => new Set());
    const [reported, setReported] = useState<ReadonlySet<string>>(() => new Set());
    const works = (at: number) => {
      const key = keys[at] ?? "";
      return pressed.has(key) || reported.has(key);
    };
    const somethingWorks = pressed.size + reported.size > 0;

    // The bar is as wide as what is in it. Items in the menu are out of the row, so by itself it would
    // stay as narrow as it has once been. This tells it how wide all of them are together.
    const hasMenu = hidden.size > 0;
    useIsomorphicLayoutEffect(() => {
      const element = row.current;
      if (!element || typeof ResizeObserver === "undefined") return;
      // With all of them in the row it follows by itself, and at once: were it a frame late, an action
      // whose words get longer wouldn't fit, and would go into the menu with the focus.
      if (!hasMenu) {
        element.style.width = "max-content";
        return;
      }
      const all = [
        ...element.querySelectorAll<HTMLElement>(":scope > [data-slot=selection-bar-item]"),
      ];
      const add = () => {
        const gap = Number.parseFloat(getComputedStyle(element).columnGap) || 0;
        const sum = all.reduce(
          (sum, item) => sum + Number.parseFloat(getComputedStyle(item).width),
          gap * (all.length - 1),
        );
        if (Number.isFinite(sum)) element.style.width = `${Math.ceil(sum)}px`;
      };
      add();
      // Not at once: the row is around the items, and a browser reports it as a loop when their size
      // changes the row's in the same frame.
      let frame = 0;
      const observer = new ResizeObserver(() => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(add);
      });
      for (const item of all) observer.observe(item);
      return () => {
        cancelAnimationFrame(frame);
        observer.disconnect();
      };
    }, [keys.join(), hasMenu]);

    const draw = (at: number, key: string, place: Item["place"]) => (
      <ItemContext.Provider
        value={{
          place,
          isHidden: hidden.has(at),
          works: works(at),
          waits: somethingWorks && !works(at),
          run(action) {
            const answer = action();
            if (typeof (answer as PromiseLike<unknown> | undefined)?.then !== "function") return;
            setPressed((now) => withKey(now, key, true));
            // Not caught: what went wrong is the caller's to hear.
            void Promise.resolve(answer).finally(() =>
              setPressed((now) => withKey(now, key, false)),
            );
          },
          report: (loading) => setReported((now) => withKey(now, key, loading)),
        }}
      >
        {items[at]}
      </ItemContext.Provider>
    );

    return (
      <div
        ref={setRow}
        data-slot="selection-bar-actions"
        className={cn("flex min-w-8 items-center gap-0.5", className)}
        {...props}
      >
        {keys.map((key, at) => (
          <span
            key={key}
            ref={itemRef(at)}
            data-slot="selection-bar-item"
            className="flex shrink-0"
          >
            {draw(at, key, "bar")}
          </span>
        ))}
        {hasMenu && (
          <Menu>
            <Toolbar.Button
              ref={moreRef}
              data-slot="selection-bar-more"
              aria-label={words.more}
              aria-busy={[...hidden].some(works) || undefined}
              className={cn(buttonClasses(size, true), "shrink-0")}
              render={<MenuTrigger />}
            >
              {[...hidden].some(works) ? spinner : <EllipsisIcon aria-hidden="true" />}
            </Toolbar.Button>
            <MenuContent align="end" side={side === "bottom" ? "top" : "bottom"} sideOffset={10}>
              {keys.map(
                (key, at) =>
                  hidden.has(at) && <MenuPart key={key}>{draw(at, key, "menu")}</MenuPart>,
              )}
            </MenuContent>
          </Menu>
        )}
      </div>
    );
  },
);

/** Only holds a key: a context's provider can't, without being taken for another one each time. */
function MenuPart({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

export interface SelectionBarActionProps
  extends Omit<ComponentPropsWithoutRef<"button">, "onClick" | "type"> {
  /** Stands before the name, or for it where there is little room. */
  icon?: ReactNode | undefined;
  /** `destructive` is red, for an action that removes something. Default `"default"`. */
  variant?: "default" | "destructive" | undefined;
  /** Shows a spinner, and lets the other actions wait. Default `false`. */
  loading?: boolean | undefined;
  /** The keys that do the same, for the tooltip and the menu. It only shows them. */
  shortcut?: ReactNode | undefined;
  /** What it does. With a promise it shows a spinner until that is settled. */
  onClick?: ((event: MouseEvent<HTMLElement>) => unknown) | undefined;
  /** Its name. */
  children?: ReactNode | undefined;
}

/**
 * One thing to do with what is selected. In the menu it is drawn as an item of it. The ref is always
 * the button in the row.
 */
export const SelectionBarAction = forwardRef<HTMLElement, SelectionBarActionProps>(
  function SelectionBarAction(
    {
      icon,
      variant = "default",
      loading = false,
      shortcut,
      disabled = false,
      onClick,
      className,
      children,
      ...props
    },
    ref,
  ) {
    const { showLabels, size } = useBar("SelectionBarAction");
    const item = useContext(ItemContext);
    if (!item) throw new Error("Glowyx UI: SelectionBarAction must be in SelectionBarActions.");
    const { place, isHidden, waits, run, report } = item;
    /** `loading` by itself too: the row hears of it only after the first drawing. */
    const works = item.works || loading;
    const isInBar = place === "bar";
    const name = useRef<HTMLSpanElement>(null);
    const [hint, setHint] = useState(false);

    // The one in the row is always there, also while the one in the menu is drawn.
    const latestReport = useRef(report);
    useEffect(() => {
      latestReport.current = report;
    });
    useEffect(() => {
      if (!isInBar || !loading) return;
      latestReport.current(true);
      return () => latestReport.current(false);
    }, [isInBar, loading]);

    const press = (event: MouseEvent<HTMLElement>) => {
      if (onClick) run(() => onClick(event));
    };

    if (!isInBar) {
      return (
        <MenuItem variant={variant} disabled={disabled || works || waits} onClick={press}>
          {icon}
          <span data-slot="selection-bar-name">{children}</span>
          {shortcut && <MenuShortcut>{shortcut}</MenuShortcut>}
        </MenuItem>
      );
    }

    const iconOnly = !showLabels && icon != null;
    /** Whether the name can't be read: also where the bar is so narrow that the icon stands for it. */
    const isNameless = () => iconOnly || (name.current?.offsetWidth ?? 99) <= 1;
    return (
      <Tooltip
        open={hint}
        onOpenChange={(open) => setHint(open && (Boolean(shortcut) || isNameless()))}
      >
        <TooltipTrigger
          render={
            <Toolbar.Button
              ref={ref as RefObject<HTMLButtonElement>}
              data-slot="selection-bar-action"
              data-variant={variant}
              aria-busy={works || undefined}
              // One that isn't in the row can't be reached with the arrow keys either.
              disabled={disabled || works || waits || isHidden}
              focusableWhenDisabled={!isHidden}
              className={cn(
                buttonClasses(size, iconOnly),
                "[:where(&)]:relative",
                icon != null &&
                  !iconOnly &&
                  (size === "sm"
                    ? "@max-md/selection-bar:w-7 @max-md/selection-bar:px-0"
                    : "@max-md/selection-bar:w-8 @max-md/selection-bar:px-0"),
                variant === "destructive" &&
                  "text-destructive focus-visible:ring-destructive [:where(&:not(:disabled,[data-disabled]))]:hover:bg-destructive/10",
                className,
              )}
              {...props}
              onClick={press}
            />
          }
        >
          {works ? spinner : icon}
          <span
            ref={name}
            data-slot="selection-bar-name"
            className={cn(iconOnly ? "sr-only" : icon != null && "@max-md/selection-bar:sr-only")}
          >
            {children}
          </span>
        </TooltipTrigger>
        <TooltipContent>
          {children}
          {shortcut && <TooltipShortcut>{shortcut}</TooltipShortcut>}
        </TooltipContent>
      </Tooltip>
    );
  },
);

export type SelectionBarClearProps = Omit<ComponentPropsWithoutRef<"button">, "children" | "type">;

/** The cross at the end, which clears the selection. */
export const SelectionBarClear = forwardRef<HTMLButtonElement, SelectionBarClearProps>(
  function SelectionBarClear({ className, onClick, ...props }, ref) {
    const { onClear, words, size } = useBar("SelectionBarClear");
    return (
      <Toolbar.Button
        ref={ref}
        data-slot="selection-bar-clear"
        aria-label={words.clear}
        className={cn(buttonClasses(size, true), "ms-auto text-muted-foreground", className)}
        {...props}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) onClear?.();
        }}
      >
        <XIcon aria-hidden="true" />
      </Toolbar.Button>
    );
  },
);
