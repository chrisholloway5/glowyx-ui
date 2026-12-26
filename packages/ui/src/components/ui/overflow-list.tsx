"use client";

import { cn } from "cn";
import {
  forwardRef,
  isValidElement,
  type Key,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useOverflowItems } from "../../hooks/use-overflow-items.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useTightRow } from "../../hooks/use-tight-row.js";
import { layoutStyle, type Responsive, type Space } from "../../lib/layout-props.js";
import { unwrapElement } from "../../lib/unwrap-element.js";
import { Badge } from "./badge.js";

/** `useLayoutEffect`, but on a server, where React 18 warns about it. */
const useBrowserLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

export interface OverflowListLabels {
  /** What a screen reader reads for the number in the default Badge. Default: "3 more". */
  more: (count: number) => string;
}

export interface OverflowListOwnProps<Item> {
  /** What the row shows, one after the other. */
  items: readonly Item[];
  /**
   * Draws one item. `hidden` says whether it has no room now: it stays in the page then, out of
   * sight, and keeps its state.
   */
  children: (item: Item, state: { hidden: boolean }) => ReactNode;
  /**
   * Draws what stands for the items that have no room, such as a button that opens a menu of them.
   * Default: a Badge with their number.
   */
  more?: ((hiddenItems: Item[]) => ReactNode) | undefined;
  /** The words that the list writes itself. */
  labels?: Partial<OverflowListLabels> | undefined;
  /**
   * What tells an item from the others. Default: the item itself when it is a text or a number,
   * else its place in the list.
   */
  getKey?: ((item: Item, index: number) => Key) | undefined;
  /** An item's rank: the lowest gives way first, and one with `Infinity` never. Default: all the same. */
  getPriority?: ((item: Item) => number) | undefined;
  /**
   * Where items of the same rank give way: at the `"end"`, at the `"start"`, or in the `"middle"`,
   * after the first one. What stands for them is in that place. Default `"end"`.
   */
  from?: "end" | "middle" | "start" | undefined;
  /** How many items are always shown. When even they have no room, they get narrower. Default 1. */
  min?: number | undefined;
  /** How many lines are filled before anything is hidden. Default 1. */
  maxRows?: number | undefined;
  /** The room between the items, and between the lines. Default 2. */
  gap?: Responsive<Space> | undefined;
}

export interface OverflowListProps<Item = unknown>
  extends OverflowListOwnProps<Item>,
    Omit<PartProps<"div">, keyof OverflowListOwnProps<Item>> {}

type From = NonNullable<OverflowListOwnProps<unknown>["from"]>;

/** The places of the items from the first to give way to the last, as useOverflowItems takes them. */
function leavingOrder(count: number, from: From, rank: (index: number) => number): number[] {
  const order = Array.from({ length: count }, (_, index) => index);
  if (from === "end") order.reverse();
  // The first and the last stay longest.
  if (from === "middle") order.push(...order.splice(0, 1), ...order.splice(-1));
  // Not a - b, which is no number for two that never go.
  return order.sort((a, b) => (rank(a) === rank(b) ? 0 : rank(a) - rank(b)));
}

const none: ReadonlySet<number> = new Set();

const px = (value: string) => Number.parseFloat(value) || 0;

/** The width inside an element as laid out, whatever scales it. */
function widthInside(style: CSSStyleDeclaration): number {
  const edges =
    style.boxSizing === "border-box"
      ? px(style.paddingLeft) +
        px(style.paddingRight) +
        px(style.borderLeftWidth) +
        px(style.borderRightWidth)
      : 0;
  return Number.parseFloat(style.width) - edges;
}

/** How many lines things of these widths fill. */
function linesOf(widths: readonly number[], room: number, gap: number): number {
  let lines = 1;
  let used = -gap;
  for (const width of widths) {
    // 0.1 for how browsers round.
    if (used + gap + width > room + 0.1 && used >= 0) {
      lines += 1;
      used = -gap;
    }
    used += gap + width;
  }
  return lines;
}

interface Lines {
  maxRows: number;
  /** The places in the order in which they give way. */
  order: readonly number[];
  /** Those that never do. */
  kept: ReadonlySet<number>;
  /** Where among the items the "more" stands. */
  morePlace: number;
}

/**
 * Which items have no room in several lines. useOverflowItems counts in one line only, so it is told
 * the answer and does the rest: it hides them, and carries the focus along.
 */
function useLines(root: { current: HTMLElement | null }, lines: Lines | null) {
  const [leaving, setLeaving] = useState(none);
  /** The widest that the "more" has been. "+11" can be narrower than "+9", and each would ask for the other. */
  const widest = useRef({ count: 0, width: 0 });

  // After every render: only that finds an item that came, or another one in its place.
  useBrowserLayoutEffect(() => {
    const box = root.current;
    if (!lines || !box) {
      setLeaving(none);
      return;
    }
    const { maxRows, order, kept, morePlace } = lines;
    const fit = (commit: (update: () => void) => void) => {
      const style = getComputedStyle(box);
      const room = widthInside(style);
      const gap = px(style.columnGap);
      const widths: number[] = [];
      let more = 0;
      for (const element of box.children) {
        const width = Math.min(room, Number.parseFloat(getComputedStyle(element).width));
        if ((element as HTMLElement).dataset.slot === "overflow-list-more") more = width || 0;
        else widths.push(width);
      }
      // Nothing is laid out while it is in something hidden.
      if (Number.isNaN(room) || widths.some(Number.isNaN)) return;
      if (widest.current.count !== order.length) widest.current = { count: order.length, width: 0 };
      widest.current.width = Math.max(widest.current.width, more);

      const gone = new Set<number>();
      const fits = () => {
        const shown = widths.map((width, index) => (gone.has(index) ? -1 : width));
        if (gone.size > 0) shown.splice(morePlace, 0, widest.current.width);
        return (
          linesOf(
            shown.filter((width) => width >= 0),
            room,
            gap,
          ) <= maxRows
        );
      };
      for (const index of order) {
        if (kept.has(index) || fits()) break;
        gone.add(index);
      }
      commit(() =>
        setLeaving((now) =>
          now.size === gone.size && [...gone].every((index) => now.has(index)) ? now : gone,
        ),
      );
    };
    fit((update) => update());
    if (typeof ResizeObserver === "undefined") return;
    const sizes = new ResizeObserver(() => fit(flushSync));
    for (const element of [box, ...box.children]) sizes.observe(element);
    return () => sizes.disconnect();
  });
  return leaving;
}

/** What may stand in the element that `render` names. */
function itemTag(render: OverflowListProps["render"]): "li" | "div" {
  const element = unwrapElement(render);
  const type = isValidElement(element) ? element.type : undefined;
  return type === "ul" || type === "ol" || type === "menu" ? "li" : "div";
}

const isCallersKey = (item: unknown): item is string | number =>
  typeof item === "string" || typeof item === "number";

// On paper there is no button to press, so every item is there. The hook hides them by their style.
const onPaper = "print:static! print:visible!";

const List = forwardRef<HTMLElement, OverflowListProps>(function OverflowList(
  {
    items,
    children,
    more,
    labels,
    getKey,
    getPriority,
    from = "end",
    min = 1,
    maxRows = 1,
    gap,
    style,
    ...props
  },
  forwardedRef,
) {
  const count = items.length;
  const rank = (index: number) => getPriority?.(items[index]) ?? 0;
  const order = leavingOrder(count, from, rank);
  const kept = new Set(order.filter((index, i) => i >= count - min || rank(index) === Infinity));
  const morePlace = from === "start" ? 0 : from === "middle" ? 1 : count;
  const severalRows = maxRows > 1;

  const root = useRef<HTMLElement | null>(null);
  useImperativeHandle(forwardedRef, () => root.current as HTMLElement, []);
  const leaving = useLines(root, severalRows ? { maxRows, order, kept, morePlace } : null);
  useTightRow(root, "overflow-list-more");
  const { ref, itemRef, moreRef, hidden } = useOverflowItems({
    count,
    direction: from,
    priority: (index) => {
      if (severalRows) return leaving.has(index) ? 0 : Infinity;
      return kept.has(index) ? Infinity : rank(index);
    },
  });
  const setRoot = useCallback(
    (element: HTMLElement | null) => {
      root.current = element;
      ref(element);
    },
    [ref],
  );

  const hydrated = useHydrated();
  const Tag = itemTag(props.render);
  // Nobody is left to give way, so those that stay get narrower.
  const tight = hidden.size > 0 && hidden.size >= count - kept.size;
  const box = layoutStyle({ gap }, { gap: 2 });

  const cells: ReactNode[] = items.map((item, index) => (
    <Tag
      key={getKey?.(item, index) ?? (isCallersKey(item) ? item : index)}
      ref={itemRef(index)}
      data-slot="overflow-list-item"
      className={cn(
        "max-w-full list-none",
        onPaper,
        tight && kept.has(index)
          ? // Text gets an ellipsis: bare, or alone in an element such as a Badge.
            "min-w-0 flex-initial [&:not(:has(*))]:truncate [&>*]:max-w-full [&>:not(:has(*))]:block [&>:not(:has(*))]:content-center [&>:not(:has(*))]:truncate"
          : cn("flex-none", tight && "min-w-(--glowyx-tight-row-hold)"),
      )}
    >
      {children(item, { hidden: hidden.has(index) })}
    </Tag>
  ));
  if (hidden.size > 0) {
    const gone = items.filter((_, index) => hidden.has(index));
    cells.splice(
      morePlace,
      0,
      // A key that no item has: theirs may be any text.
      // eslint-disable-next-line -- it is a tag that the caller names, not a component made here
      <Tag
        key="glowyx:more"
        ref={moreRef}
        data-slot="overflow-list-more"
        className="flex-none list-none print:hidden"
      >
        {more ? (
          more(gone)
        ) : (
          <Badge variant="outline">
            {/* Or a page from right to left writes "3+". */}
            <span aria-hidden="true" dir="ltr">{`+${gone.length}`}</span>
            <span data-slot="overflow-list-more-label" className="sr-only">
              {labels?.more?.(gone.length) ?? `${gone.length} more`}
            </span>
          </Badge>
        )}
      </Tag>,
    );
  }

  const list = usePart(
    "div",
    "overflow-list",
    cn(
      "relative flex min-w-0 list-none items-center gap-2 p-0",
      box.className,
      // What sticks out for a frame while the window is dragged must not make the page scroll. Six
      // pixels are left for the ring of what has the focus, in the browsers that can.
      severalRows
        ? "flex-wrap"
        : "[overflow-clip-margin:6px] noscript:flex-wrap noscript:overflow-visible print:flex-wrap print:overflow-visible",
      !severalRows &&
        (hydrated ? "supports-[overflow-clip-margin:6px]:overflow-clip" : "overflow-clip"),
    ),
    { ...props, children: cells },
    setRoot,
    { "data-from": from, "data-max-rows": maxRows, style: { ...box.style, ...style } },
  );
  return count === 0 ? null : list;
});

/**
 * A row that shows as many items as fit and puts something in the place of the others, such as their
 * number or a button that opens them. It goes by its own width, not by the window's.
 */
export const OverflowList = List as <Item>(
  props: OverflowListProps<Item> & RefAttributes<HTMLElement>,
) => ReactElement;
