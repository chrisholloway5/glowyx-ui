"use client";

import { cn } from "cn";
import {
  type FocusEvent,
  Fragment,
  forwardRef,
  type Key,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefAttributes,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useScrollState } from "../../hooks/use-scroll-state.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { useVirtualRows, type VirtualRow } from "../../hooks/use-virtual-rows.js";
import { observeSize } from "../../lib/observe-size.js";
import { isFocusable } from "../../lib/tabbable.js";
import { Spinner } from "./spinner.js";

export interface VirtualListScrollOptions {
  /** Where in the view the item lands. `"nearest"` moves only as far as it must. Default `"start"`. */
  align?: "start" | "center" | "end" | "nearest" | undefined;
}

/** What `handleRef` gives. */
export interface VirtualListHandle {
  /** Scrolls to an item at once, also to one that has never been drawn. */
  scrollToIndex: (index: number, options?: VirtualListScrollOptions) => void;
  /** The same by an item's key. Does nothing when no item has it. */
  scrollToKey: (key: string | number, options?: VirtualListScrollOptions) => void;
}

export interface VirtualListGroup {
  /** The place of the group's first item in `items`. */
  index: number;
  /** The heading, in one line. */
  label: ReactNode;
}

export interface VirtualListRange {
  /** The place of the first item in view. */
  first: number;
  /** The place of the last one. */
  last: number;
}

export interface VirtualListOwnProps<Item> {
  /** All items, also those that aren't drawn. */
  items: readonly Item[];
  /**
   * What tells an item from the others. It has to stay the same when the item moves: heights and the
   * place in the list are remembered by it.
   */
  getKey: (item: Item, index: number) => string | number;
  /** Draws one item. */
  children: (item: Item, index: number) => ReactNode;
  /** Names the list for screen readers. */
  label: string;
  /**
   * The height of an item that hasn't been drawn yet, in px, or a function that says it. The nearer
   * the truth, the steadier the scrollbar. Default 48.
   */
  estimate?: number | ((item: Item, index: number) => number) | undefined;
  /**
   * `"window"` keeps only the items near the view in the page. `"css"` keeps all of them there and lets
   * the browser skip the work for those out of view, so that its search, copying and printing go on
   * working: good for a few thousand. `"auto"` takes `"css"` for up to 500 items. Default `"auto"`.
   */
  strategy?: "auto" | "window" | "css" | undefined;
  /** The box's height, as a number of px or any CSS length. A class such as `h-96` does the same. */
  height?: number | string | undefined;
  /** The page scrolls, and the list has no box of its own. Default `false`. */
  page?: boolean | undefined;
  /**
   * `"end"` starts at the last item, and follows new ones for as long as the list is scrolled to its
   * end. Default `"start"`.
   */
  anchor?: "start" | "end" | undefined;
  /** Rows drawn above and below those in view. Default 6. */
  overscan?: number | undefined;
  /** The room between items, in px. Default 0. */
  gap?: number | undefined;
  /** `"auto"` puts as many columns side by side as fit. Not together with `groups`. Default 1. */
  columns?: 1 | "auto" | undefined;
  /** With `columns="auto"`, the least width of a column, in px at the normal text size. Default 240. */
  minColumnWidth?: number | undefined;
  /** Scrolls along above the items. */
  header?: ReactNode | undefined;
  /** Scrolls along below the items. */
  footer?: ReactNode | undefined;
  /** Headings between the items, in order. That of the group in view stays at the top. */
  groups?: readonly VirtualListGroup[] | undefined;
  /** What stands in place of the items when there are none. Default "Nothing here yet". */
  empty?: ReactNode | undefined;
  /** More items are on their way: a spinner shows where they will come. Default `false`. */
  loading?: boolean | undefined;
  /** What a screen reader reads for the spinner. Default "Loading". */
  loadingLabel?: string | undefined;
  /** Called when other items come into view, such as to load more near the end. */
  onVisibleRangeChange?: ((range: VirtualListRange) => void) | undefined;
  /** The key of the item to begin at, for coming back to a page. */
  initialKey?: string | number | undefined;
  /** The order counts: an `ol` and not a `ul`. Default `false`. */
  ordered?: boolean | undefined;
  /** Gets the functions that scroll to an item. */
  handleRef?: Ref<VirtualListHandle> | undefined;
}

export interface VirtualListProps<Item = unknown>
  extends VirtualListOwnProps<Item>,
    Omit<PartProps<"div">, keyof VirtualListOwnProps<Item> | "aria-label"> {}

/** So many rows are no work for anybody. */
const FEW = 30;
/** Up to here `"auto"` keeps every item in the page. */
const SOME = 500;
/** The height of a group's heading in px, as `h-8` at the normal text size. Only a first guess. */
const HEADING = 32;

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function warnOfHeight() {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  console.warn(
    'Glowyx UI: a VirtualList is as tall as all of its items, so it doesn\'t scroll. Give it a height, as in height={400} or className="h-96", or set `page` when the page is what scrolls.',
  );
}

/** The last group that begins at or before a place, or -1. `offset` is what each group adds to the places. */
function groupAt(groups: readonly VirtualListGroup[], place: number, offset: 0 | 1): number {
  let low = 0;
  let high = groups.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if ((groups[middle]?.index ?? 0) + middle * offset <= place) low = middle + 1;
    else high = middle;
  }
  return low - 1;
}

/** The first of some elements in the page's order for which `test` holds, as it does for all after it. */
function firstWhere(elements: ArrayLike<Element>, test: (box: DOMRect) => boolean): number {
  let low = 0;
  let high = elements.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (test((elements[middle] as Element).getBoundingClientRect())) high = middle;
    else low = middle + 1;
  }
  return low;
}

/** How many columns the browser has made. */
const columnsOf = (list: Element) =>
  Math.max(1, getComputedStyle(list).gridTemplateColumns.split(" ").filter(Boolean).length);

const boxClasses = [
  "min-h-0 flex-auto overflow-y-auto overflow-x-hidden rounded-[inherit] focus-visible:outline-hidden [scrollbar-color:var(--input)_transparent] [scrollbar-width:thin]",
  // What sticks inside the box sticks to the box, not below the page's header.
  "[--glowyx-sticky-top:0px]",
  // The second layer leaves the scrollbar alone, which stands on the left from right to left.
  "[mask-image:linear-gradient(rgb(0_0_0/var(--glowyx-virtual-list-above)),#000_1.25rem,#000_calc(100%-1.25rem),rgb(0_0_0/var(--glowyx-virtual-list-below))),linear-gradient(#000,#000)]",
  "[mask-position:0_0,100%_0] [mask-repeat:no-repeat] [mask-size:100%_100%,var(--glowyx-virtual-list-bar,0px)_100%] rtl:[mask-position:0_0]",
  "[--glowyx-virtual-list-above:1] [--glowyx-virtual-list-below:1] data-more-above:[--glowyx-virtual-list-above:0.4] data-more-below:[--glowyx-virtual-list-below:0.4]",
  "forced-colors:[mask-image:none] print:overflow-visible print:[mask-image:none]",
];

// Above its place, which is held by the row that is measured: something that sticks is no measure of
// where the list is. By its lower edge it stays in its section, so the next heading pushes it out.
const headingClasses =
  "sticky top-[var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))] z-10 -mt-8 flex h-8 items-center bg-background px-3 font-medium text-muted-foreground text-xs print:static";

const List = forwardRef<HTMLElement, VirtualListProps>(function VirtualList(
  {
    items,
    getKey,
    children,
    label,
    estimate = 48,
    strategy = "auto",
    height,
    page = false,
    anchor = "start",
    overscan,
    gap = 0,
    columns = 1,
    minColumnWidth = 240,
    header,
    footer,
    groups = [],
    empty = "Nothing here yet",
    loading = false,
    loadingLabel,
    onVisibleRangeChange,
    initialKey,
    ordered = false,
    handleRef,
    style,
    ...props
  },
  ref,
) {
  const count = items.length;
  const grouped = groups.length > 0;
  const grid = columns === "auto" && !grouped;
  const [across, setAcross] = useState(1);
  const perRow = grid ? across : 1;
  const all = count < FEW || strategy === "css" || (strategy === "auto" && count <= SOME);

  const id = useId();
  const box = useRef<HTMLElement>(null);
  const list = useRef<HTMLElement | null>(null);
  const keyAt = (index: number) => getKey(items[index], index);

  // ---- Rows are what the hook knows: an item, several side by side, or a heading.

  const rowOf = (index: number) =>
    grouped ? index + groupAt(groups, index, 0) + 1 : Math.floor(index / perRow);
  /** What stands in a row: a group's heading, or the first item. */
  const at = (row: number): { group: number; index: number | null } => {
    if (!grouped) return { group: -1, index: row * perRow };
    const group = groupAt(groups, row, 1);
    const heading = (groups[group]?.index ?? -1) + group === row;
    return { group, index: heading ? null : row - group - 1 };
  };
  const startsGroup = (index: number) => {
    const group = grouped ? groupAt(groups, index, 0) : -1;
    return index === 0 || groups[group]?.index === index;
  };
  const roomAbove = (index: number) => (index < perRow || startsGroup(index) ? 0 : gap);
  const guess = (index: number) =>
    typeof estimate === "number" ? estimate : estimate(items[index], index);

  // The row with the focus stays, and with it its neighbours, so that Tab finds the next one there.
  const [focused, setFocused] = useState<{ key: Key; index: number } | null>(null);
  const keep: number[] = [];
  if (focused) {
    const { key, index } = focused;
    const now =
      index < count && keyAt(index) === key
        ? index
        : items.findIndex((item, place) => getKey(item, place) === key);
    if (now >= 0) keep.push(rowOf(now) - 1, rowOf(now), rowOf(now) + 1);
  }

  const {
    items: rows,
    before,
    after,
    scrollToIndex: scrollToRow,
  } = useVirtualRows({
    count: grouped ? count + groups.length : Math.ceil(count / perRow),
    getKey: (row) => {
      const { group, index } = at(row);
      return index === null ? `glowyx:heading:${group}` : keyAt(index);
    },
    estimate:
      typeof estimate === "number" && !grouped && gap === 0
        ? estimate
        : (row) => {
            const { index } = at(row);
            return index === null ? HEADING : guess(index) + roomAbove(index);
          },
    scroller: page ? "page" : box,
    overscan: all ? Number.POSITIVE_INFINITY : overscan,
    initialCount: all ? Number.POSITIVE_INFINITY : undefined,
    keep,
    anchor,
  });

  // ---- Going to an item.

  /** Where to, until something of it was seen: with other columns the same item is in another row. */
  const asked = useRef<{ index: number; options: VirtualListScrollOptions } | null>(null);
  const scrollToIndex = useStableCallback(
    (index: number, options: VirtualListScrollOptions = {}) => {
      asked.current = { index, options };
      const { align = "start" } = options;
      // A box keeps room for the heading that sticks. The page doesn't, so go to the heading itself.
      const toHeading = page && grouped && align === "start" && startsGroup(index);
      scrollToRow(rowOf(index) - (toHeading ? 1 : 0), options);
    },
  );
  const scrollToKey = useStableCallback(
    (key: string | number, options?: VirtualListScrollOptions) => {
      const index = items.findIndex((item, place) => getKey(item, place) === key);
      if (index >= 0) scrollToIndex(index, options);
    },
  );
  useImperativeHandle(handleRef, () => ({ scrollToIndex, scrollToKey }), [
    scrollToIndex,
    scrollToKey,
  ]);

  const began = useRef(false);
  useIsomorphicLayoutEffect(() => {
    if (began.current || count === 0) return;
    began.current = true;
    if (initialKey !== undefined) scrollToKey(initialKey);
  }, [count, initialKey, scrollToKey]);

  // ---- What is in view.

  const range = useRef<VirtualListRange | null>(null);
  const watches = grid || onVisibleRangeChange !== undefined;
  const look = useStableCallback(() => {
    const element = list.current;
    if (!watches || !element?.getClientRects().length) return;
    // The width has just changed, and the rows are still those from before: the next render looks again.
    if (grid && columnsOf(element) !== across) return;
    const frame = box.current?.getBoundingClientRect();
    const top = frame?.top ?? 0;
    const bottom = frame?.bottom ?? window.innerHeight;
    const drawn = element.querySelectorAll<HTMLElement>("[data-virtual-index]");
    // Half a pixel in view is a rounding.
    const from = firstWhere(drawn, (rect) => rect.bottom > top + 0.5);
    const to = firstWhere(drawn, (rect) => rect.top >= bottom - 0.5) - 1;
    if (from > to) return;
    const first = Number(drawn[from]?.dataset.virtualIndex);
    const last = Number(drawn[to]?.dataset.virtualIndex);
    if (range.current?.first === first && range.current.last === last) return;
    asked.current = null;
    range.current = { first, last };
    onVisibleRangeChange?.({ first, last });
  });
  // After every render, since any may have brought other items.
  useEffect(() => look());
  useEffect(() => {
    if (!watches) return;
    let frame = 0;
    const wake = () => {
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        look();
      });
    };
    window.addEventListener("scroll", wake, { capture: true, passive: true });
    window.addEventListener("resize", wake);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", wake, { capture: true });
      window.removeEventListener("resize", wake);
    };
  }, [watches, look]);

  // ---- Columns: the browser says how many fit, by the same rule that lays them out.

  const none = count === 0;
  useIsomorphicLayoutEffect(() => {
    const element = list.current;
    if (!grid || none || !element) return;
    setAcross(columnsOf(element));
    // Before it is painted, or the rows would be broken in the wrong place for a frame.
    return observeSize(element, () => flushSync(() => setAcross(columnsOf(element))));
  }, [grid, none]);
  const drawnAcross = useRef(perRow);
  useIsomorphicLayoutEffect(() => {
    if (drawnAcross.current === perRow) return;
    drawnAcross.current = perRow;
    // Other rows have other keys, so the place is found again by the item that was at the top.
    const { index, options } = asked.current ?? { index: range.current?.first ?? 0, options: {} };
    if (index > 0) scrollToIndex(index, options);
  }, [perRow, scrollToIndex]);

  // ---- The box.

  const { atStart, atEnd, overflowing } = useScrollState({ target: box });
  const [hasStops, setHasStops] = useState(true);
  // eslint-disable-next-line -- what it depends on is chosen on purpose
  useEffect(() => {
    const element = box.current;
    // Whoever is on the box stays there when something in it can take the focus as well.
    if (!element || element === element.ownerDocument.activeElement) return;
    setHasStops(
      [
        ...element.querySelectorAll<HTMLElement>("a[href],button,input,select,textarea,[tabindex]"),
      ].some((stop) => stop.tabIndex >= 0 && isFocusable(stop)),
    );
  });
  useEffect(() => {
    const element = box.current;
    // 0 where the scrollbar lies over the content, as on a phone.
    const bar = element ? element.offsetWidth - element.clientWidth : 0;
    element?.style.setProperty("--glowyx-virtual-list-bar", `${bar}px`);
  });
  const warned = useRef(false);
  useEffect(() => {
    const element = box.current;
    if (warned.current || !element || rows.length < FEW) return;
    if (element.clientHeight > window.innerHeight && element.scrollHeight <= element.clientHeight) {
      warned.current = true;
      warnOfHeight();
    }
  });

  // ---- Drawing.

  const Tag = (ordered ? "ol" : "ul") as "ul";
  // Safari takes a list without the browser's own marks for no list.
  const listRole = { role: "list" };
  const listClasses = "m-0 list-none p-0";

  const item = (index: number, row: VirtualRow, first: boolean, group: number) => {
    const from = groups[group]?.index ?? 0;
    const to = groups[group + 1]?.index ?? count;
    const above = roomAbove(index);
    return (
      <li
        key={keyAt(index)}
        ref={first ? row.measure : undefined}
        data-slot="virtual-list-item"
        data-virtual-index={index}
        // In a group the list is the group's.
        aria-setsize={grouped ? to - from : count}
        aria-posinset={index - (grouped ? from : 0) + 1}
        className={cn(
          "min-w-0",
          // The margin leaves a focus ring at the edge of an item whole.
          all && count >= FEW && "[content-visibility:auto] [overflow-clip-margin:4px]",
        )}
        style={{
          ...(row.gap > 0 && { marginTop: row.gap }),
          ...(above > 0 && { paddingTop: above }),
          ...(all && count >= FEW && { containIntrinsicBlockSize: `auto ${guess(index)}px` }),
        }}
      >
        {children(items[index], index)}
      </li>
    );
  };

  const space = { paddingTop: before, paddingBottom: after };
  const setList = (element: HTMLElement | null) => {
    list.current = element;
  };

  let content: ReactNode;
  if (none) {
    content = !loading && empty !== null && empty !== undefined && empty !== false && (
      <div
        data-slot="virtual-list-empty"
        className="flex flex-col items-center justify-center p-6 text-center text-muted-foreground text-sm"
      >
        {empty}
      </div>
    );
  } else if (grouped) {
    const sections: { group: number; heading?: VirtualRow; rows: [number, VirtualRow][] }[] = [];
    for (const row of rows) {
      const { group, index } = at(row.index);
      let section = sections[sections.length - 1];
      if (section?.group !== group) {
        section = { group, rows: [] };
        sections.push(section);
      }
      if (index === null) section.heading = row;
      else section.rows.push([index, row]);
    }
    content = (
      <div
        ref={setList}
        data-slot="virtual-list-groups"
        // The browser would hold on to a row as well, and move the list twice.
        className="[overflow-anchor:none]"
        style={space}
      >
        {sections.map(({ group, heading, rows }) => (
          // flow-root, or the margins inside would move the section itself.
          <div key={group} data-slot="virtual-list-group" className="flow-root">
            {heading && (
              <div
                ref={heading.measure}
                aria-hidden="true"
                data-slot="virtual-list-group-space"
                className="h-8"
                style={{ marginTop: heading.gap }}
              />
            )}
            {group >= 0 && (
              <div
                id={`${id}-${group}`}
                data-slot="virtual-list-group-label"
                className={cn(headingClasses, !heading && "print:mt-0")}
              >
                <span data-slot="virtual-list-group-text" className="truncate">
                  {groups[group]?.label}
                </span>
              </div>
            )}
            {rows.length > 0 && (
              <Tag
                {...listRole}
                aria-labelledby={group >= 0 ? `${id}-${group}` : undefined}
                data-slot="virtual-list-items"
                className={listClasses}
              >
                {rows.map(([index, row]) => item(index, row, true, group))}
              </Tag>
            )}
          </div>
        ))}
      </div>
    );
  } else {
    content = (
      <Tag
        ref={setList as Ref<HTMLUListElement>}
        {...listRole}
        aria-label={page ? label : undefined}
        aria-busy={loading || undefined}
        data-slot="virtual-list-items"
        className={cn(listClasses, grid && "grid")}
        style={{
          ...space,
          ...(grid && {
            columnGap: gap,
            gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${minColumnWidth / 16}rem), 1fr))`,
          }),
        }}
      >
        {rows.map((row) => {
          const from = row.index * perRow;
          if (perRow === 1) return item(from, row, true, -1);
          const cells: ReactNode[] = [];
          for (let index = from; index < Math.min(count, from + perRow); index += 1) {
            // Cells of a row are equally tall, so the first one's height is the row's.
            cells.push(item(index, row, index === from, -1));
          }
          return <Fragment key={row.key}>{cells}</Fragment>;
        })}
      </Tag>
    );
  }

  const spinner = loading && (
    <div
      data-slot="virtual-list-loading"
      className={cn(
        "flex justify-center text-muted-foreground",
        // Older items come in at the top. A row for the spinner there would move what is being read.
        anchor === "end" && !none
          ? "sticky top-[calc(var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))+0.5rem)] z-20 h-0"
          : "p-3",
      )}
    >
      <span
        data-slot="virtual-list-spinner"
        className={cn(
          "flex h-fit",
          anchor === "end" &&
            !none &&
            "rounded-full border border-border bg-popover p-1.5 shadow-sm",
        )}
      >
        <Spinner label={loadingLabel} />
      </span>
    </div>
  );
  const inside = (
    <>
      {header}
      {anchor === "end" && spinner}
      {content}
      {anchor !== "end" && spinner}
      {footer}
    </>
  );

  return usePart(
    "div",
    "virtual-list",
    cn(
      // isolate: the headings lie over the items and over nothing else.
      "relative isolate min-w-0 text-foreground",
      !page &&
        "flex min-h-0 flex-col has-[>:focus-visible]:ring-(length:--glowyx-ring-width,3px) has-[>:focus-visible]:ring-ring print:h-auto! print:max-h-none!",
    ),
    {
      ...props,
      children: page ? (
        inside
      ) : (
        <section
          ref={box}
          aria-label={label}
          tabIndex={overflowing && !hasStops ? 0 : undefined}
          data-slot="virtual-list-box"
          // A heading that sticks is an edge of its own.
          data-more-above={!atStart && !grouped ? "" : undefined}
          data-more-below={atEnd ? undefined : ""}
          className={cn(boxClasses, grouped && "scroll-pt-8")}
        >
          {inside}
        </section>
      ),
    },
    ref,
    {
      ...(page && grouped && { role: "group", "aria-label": label }),
      "data-strategy": all ? "css" : "window",
      style: { height, ...style },
      onFocus: (event: FocusEvent<HTMLElement>) => {
        const row = event.target.closest<HTMLElement>("[data-virtual-index]");
        const index = Number(row?.dataset.virtualIndex);
        setFocused(row && index < count ? { key: keyAt(index), index } : null);
      },
      onBlur: ({ target, currentTarget, relatedTarget }: FocusEvent<HTMLElement>) => {
        // On its way to the neighbour the focus is nowhere, and without it that one would be gone.
        if (currentTarget.contains(relatedTarget)) return;
        // When the whole window loses the focus, the element has it again afterwards.
        if (target !== target.ownerDocument.activeElement) setFocused(null);
      },
    },
  );
});

/**
 * A list of any length that draws only the items near the view, or lets the browser skip the others.
 * Items may have any height and may change it: what is on screen stays where it is.
 */
export const VirtualList = List as <Item>(
  props: VirtualListProps<Item> & RefAttributes<HTMLElement>,
) => ReactElement;
