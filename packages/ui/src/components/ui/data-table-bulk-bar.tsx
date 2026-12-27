"use client";

import { cn } from "cn";
import {
  Children,
  cloneElement,
  type ForwardedRef,
  Fragment,
  forwardRef,
  isValidElement,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  type RefObject,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import type { DataTableModel } from "../../hooks/use-data-table.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { countSelected, tableBeside } from "../../lib/data-table-parts.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import type { DataTableState } from "../../lib/table-model.js";
import {
  SelectionBar,
  SelectionBarActions,
  SelectionBarClear,
  SelectionBarCount,
  type SelectionBarProps,
} from "./selection-bar.js";

/** The words of a DataTableBulkBar. Numbers come as text, written for the reader's language. */
export interface DataTableBulkBarLabels {
  /** How many rows an action is for, which is also said aloud: "14 selected". */
  selected: (count: string) => string;
  /** Said aloud when the selection is gone. Default "Nothing selected". */
  none: string;
  /** All that match are selected, and only the server knows how many. Default "All matching rows selected". */
  allSelected: string;
  /** Selected rows on other pages: "10 on other pages". */
  otherPages: (count: string) => string;
  /** Selected rows that the search or a filter hides: "2 hidden by filters". */
  hidden: (count: string) => string;
  /** Selected rows that a server's table can't place any better: "10 not on this page". */
  elsewhere: (count: string) => string;
  /**
   * The button that selects the other pages too: "Select all 340 that match", or "Select all 340" when
   * nothing is filtered. `count` is `undefined` when only the server knows it.
   */
  selectAll: (count: string | undefined, filtered: boolean) => string;
  /** Some rows failed, and stay selected: "3 of 20 failed". */
  someFailed: (failed: string, count: string | undefined) => string;
  /** The name of the button with the cross. Default "Clear selection". */
  clear: string;
  /** The name of the button for the actions that don't fit. Default "More actions". */
  more: string;
}

const defaultLabels: DataTableBulkBarLabels = {
  selected: (count) => `${count} selected`,
  none: "Nothing selected",
  allSelected: "All matching rows selected",
  otherPages: (count) => `${count} on other pages`,
  hidden: (count) => `${count} hidden by filters`,
  elsewhere: (count) => `${count} not on this page`,
  selectAll: (count, filtered) =>
    ["Select all", count, filtered && "that match"].filter(Boolean).join(" "),
  someFailed: (failed, count) => (count ? `${failed} of ${count} failed` : `${failed} failed`),
  clear: "Clear selection",
  more: "More actions",
};

/** What the actions are for. Send it to a server as it is. */
export interface DataTableBulkSelection {
  /**
   * The ids of the selected rows. Empty when `allMatching` is on in a server's table: only the server
   * knows them, from the filters and the search.
   */
  ids: readonly string[];
  /** Whether everything that matches is selected, also what isn't loaded. */
  allMatching: boolean;
  filters: DataTableState["filters"];
  search: string;
  /** How many rows that is. `undefined` when only the server knows. */
  count: number | undefined;
  /** Clears the selection. */
  clear: () => void;
}

/** What the promise of an action may say: the ids of the rows that it didn't work for. */
export interface DataTableBulkResult {
  failed?: readonly string[] | undefined;
}

export interface DataTableBulkBarOwnProps<Row> {
  /** What `useDataTable` gives, with a `selectionMode`. */
  table: DataTableModel<Row>;
  /**
   * SelectionBarActions' children: each a `SelectionBarAction`. A function gets what is selected. A
   * promise from `onClick` that says `{ failed: ids }` keeps those rows selected, and takes the others out.
   */
  children?: ReactNode | ((selection: DataTableBulkSelection) => ReactNode) | undefined;
  /**
   * `"floating"` is a pill over the bottom of the table, and goes after it. `"toolbar"` takes the place of
   * `head`. `"header"` lies over the table's header row, and goes before the table. Default `"floating"`.
   */
  variant?: "floating" | "toolbar" | "header" | undefined;
  /** The toolbar that the bar takes the place of, for the variant `"toolbar"`. It keeps its height. */
  head?: ReactNode | undefined;
  /** The height of the buttons: 28 or 32px. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** Offers to select the other pages too, once all of this page is selected. Default `true`. */
  showSelectAll?: boolean | undefined;
  /** Takes the rows out of the selection once an action's promise is done. Default `false`. */
  clearAfter?: boolean | undefined;
  /** A short sentence beside the number, such as why something didn't work. It is said aloud. */
  message?: ReactNode | undefined;
  /** Names the bar for screen readers. Default "Actions for the selected rows". */
  label?: string | undefined;
  /** The words, for another language. */
  labels?: Partial<DataTableBulkBarLabels> | undefined;
  /** For the numbers. Default: the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** The table, or the box that scrolls it. Default: the nearest one on the page. */
  target?: RefObject<HTMLElement | null> | undefined;
}

export type DataTableBulkBarProps<Row> = DataTableBulkBarOwnProps<Row> &
  Omit<
    SelectionBarProps,
    keyof DataTableBulkBarOwnProps<Row> | "count" | "total" | "onSelectAll" | "onClear" | "side"
  >;

/** The actions one by one: what doesn't fit goes into a menu, and a fragment would go as a whole. */
function flatten(children: ReactNode, prefix = ""): ReactNode[] {
  return Children.toArray(children).flatMap((child) => {
    if (!isValidElement<{ children?: ReactNode }>(child)) return [child];
    const key = `${prefix}${child.key}`;
    return child.type === Fragment
      ? flatten(child.props.children, key)
      : [cloneElement(child, { key })];
  });
}

/** The table's box, looked for again after each render: an empty table may be another element. */
function useBox(
  mark: RefObject<HTMLElement | null>,
  target: RefObject<HTMLElement | null> | undefined,
) {
  const [box, setBox] = useState<HTMLElement | null>(null);
  useIsomorphicLayoutEffect(() => {
    setBox(target?.current ?? (mark.current && tableBeside(mark.current)));
  });
  const list = useMemo(
    () => ({
      // One that has just left the page can't get the focus back.
      get current() {
        return box?.isConnected ? box : null;
      },
    }),
    [box],
  );
  return { box, list };
}

/**
 * Lays the strip over the header row, but for the box that selects the page. It takes no room, and
 * sticks where a sticky header does.
 */
function useOverHeader(
  strip: RefObject<HTMLElement | null>,
  place: RefObject<HTMLElement | null>,
  box: HTMLElement | null,
) {
  useIsomorphicLayoutEffect(() => {
    const element = strip.current;
    const parent = element?.parentElement;
    const table = box?.matches("table") ? box : box?.querySelector("table");
    const head = (table as HTMLTableElement | null | undefined)?.tHead;
    if (!element || !place.current || !parent || !box || !head) return;
    const { style } = element;
    const inner = place.current.style;

    /** The header's cell with the box that selects the page, while it can be seen. */
    const tickCell = () => {
      const cell = head.rows[0]?.cells[0];
      if (!cell?.querySelector("[role=checkbox],input[type=checkbox]")) return;
      const at = cell.getBoundingClientRect();
      const { left, right } = box.getBoundingClientRect();
      return at.left >= left - 1 && at.right <= right + 1 ? at : undefined;
    };
    const lay = () => {
      const { display, rowGap, direction } = getComputedStyle(parent);
      const gap = /flex|grid/.test(display) ? Number.parseFloat(rowGap) || 0 : 0;
      // Where it would stand by itself, and not where it is stuck now.
      // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
      style.position = "relative";
      style.top = "0";
      style.marginTop = "0";
      style.marginBottom = `${-gap}px`;
      const own = element.getBoundingClientRect();
      const around = box.getBoundingClientRect();
      const body = head.parentElement?.querySelector("tbody")?.getBoundingClientRect();
      // From the body: the header itself may be stuck.
      const top = body ? body.top + box.scrollTop - head.offsetHeight : around.top;
      style.position = "";
      style.top = "";
      style.marginTop = `${top - own.top}px`;
      style.marginBottom = `${own.top - top - gap}px`;
      const tick = tickCell();
      const isBack = direction === "rtl";
      const left = tick && !isBack ? tick.right : around.left;
      const right = tick && isBack ? tick.left : around.right;
      // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
      inner.left = `${left - own.left}px`;
      inner.width = `${right - left}px`;
      inner.setProperty("--glowyx-data-table-bulk-bar-height", `${head.offsetHeight}px`);
      inner.setProperty("--glowyx-data-table-bulk-bar-tick", `${tick?.width ?? 0}px`);
    };
    /** Somebody has come to a covered button with the Tab key: they have to see it. */
    const onFocus = ({ type, target }: FocusEvent) => {
      const isCovered = !head.rows[0]?.cells[0]?.contains(target as Node) || !tickCell();
      element.dataset.aside = String(type === "focusin" && isCovered);
    };

    lay();
    box.addEventListener("scroll", lay, { passive: true });
    head.addEventListener("focusin", onFocus);
    head.addEventListener("focusout", onFocus);
    const sizes = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(lay);
    for (const each of [box, head, parent]) sizes?.observe(each);
    return () => {
      sizes?.disconnect();
      box.removeEventListener("scroll", lay);
      head.removeEventListener("focusin", onFocus);
      head.removeEventListener("focusout", onFocus);
    };
  }, [strip, place, box]);
}

/** Over a header it has to hide what is below, and be as high as that. */
const overHeader = [
  "relative h-(--glowyx-data-table-bulk-bar-height) min-h-0 rounded-none border-border border-b bg-background bg-linear-to-r from-primary/12 to-primary/12 py-0 @max-xs/selection-bar:py-0",
  // The box that selects the page stays uncovered beside it, and has the same tint.
  "before:pointer-events-none before:absolute before:inset-y-0 before:end-full before:w-(--glowyx-data-table-bulk-bar-tick) before:bg-primary/12",
  // A link in the main colour alone is hard to read on a tint of it, with many a colour.
  "[&_[data-slot=selection-bar-select-all]]:text-[color-mix(in_oklab,--theme(--color-primary)_75%,--theme(--color-foreground))]",
  // On a phone there is hardly room for the number, the offer and two buttons. The actions give way first.
  "@max-xs/selection-bar:gap-0 @max-xs/selection-bar:ps-1 @max-xs/selection-bar:pe-0 @max-xs/selection-bar:[&_[data-slot=selection-bar-text]]:min-w-0 @max-xs/selection-bar:[&_[data-slot=selection-bar-text]]:shrink-[0.01] @max-xs/selection-bar:[&_[data-slot=selection-bar-select-all]]:block @max-xs/selection-bar:[&_[data-slot=selection-bar-select-all]]:h-5 @max-xs/selection-bar:[&_[data-slot=selection-bar-select-all]]:max-w-full @max-xs/selection-bar:[&_[data-slot=selection-bar-select-all]]:truncate @max-xs/selection-bar:[&_[data-slot=selection-bar-select-all]]:text-xs",
].join(" ");

const BulkBar = forwardRef(function DataTableBulkBar<Row>(
  {
    table,
    children,
    variant = "floating",
    head,
    size = "md",
    showSelectAll = true,
    clearAfter = false,
    message,
    label = "Actions for the selected rows",
    labels,
    locale: localeProp,
    target,
    className,
    ...props
  }: DataTableBulkBarProps<Row>,
  ref: ForwardedRef<HTMLDivElement>,
) {
  const words = { ...defaultLabels, ...labels };
  const locale = useFormatLocale(localeProp);
  const numbers = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const write = (value: number) => numbers.format(value);

  const mark = useRef<HTMLSpanElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const place = useRef<HTMLDivElement>(null);
  const { box, list } = useBox(mark, target);
  const isOver = variant === "header";
  useOverHeader(strip, place, isOver ? box : null);

  const { state, mode, rowCount, pageRows, matchingRows, pageSelection, isRowSelectable } = table;
  const now = useMemo(() => ({ ...countSelected(table), all: table.state.allMatching }), [table]);
  /** Stays while the bar fades. */
  const [last, setLast] = useState(now);
  if (now.count !== 0 && now !== last) setLast(now);

  const onServer = mode === "server";
  const isEverything = onServer && state.allMatching;
  /** How many could be selected on all pages. */
  const free = useMemo(
    () => (onServer ? rowCount : matchingRows.filter(isRowSelectable).length),
    [onServer, rowCount, matchingRows, isRowSelectable],
  );
  const isPageFull = state.pageSize !== "all" && pageRows.length >= state.pageSize;
  const isMore =
    !isEverything &&
    (free === undefined ? isPageFull || state.page > 1 : now.onPage + now.otherPages < free);
  const offers =
    showSelectAll && table.selectionMode === "multiple" && pageSelection === "all" && isMore;
  const isFiltered = state.filters.length > 0 || state.search !== "";

  const [failure, setFailure] = useState<{ ids: ReadonlySet<string>; text: string }>();
  // Another row that is selected has nothing to do with it.
  const isFailed =
    failure && !state.allMatching && state.selected.every((id) => failure.ids.has(id));
  const news = message ?? (isFailed ? failure.text : undefined);

  const sentence = useRef<HTMLSpanElement>(null);
  const { announce, region } = useAnnounce();
  // By its text: a piece of JSX is another one in every render.
  const said = useRef<string | undefined>(undefined);
  useEffect(() => {
    const text = sentence.current?.textContent || undefined;
    if (text === said.current) return;
    said.current = text;
    if (text) announce(text);
  });

  const latest = useRef({ table, words, write, clearAfter });
  useEffect(() => {
    latest.current = { table, words, write, clearAfter };
  });

  /** The action, and after it what became of its rows. */
  const run = (action: (event: MouseEvent<HTMLElement>) => unknown) => {
    // What was selected at the press. Somebody may go on selecting while it runs.
    const { selected } = state;
    const { count } = now;
    return (event: MouseEvent<HTMLElement>) => {
      setFailure(undefined);
      const answer = action(event);
      if (typeof (answer as PromiseLike<unknown> | undefined)?.then !== "function") return answer;
      return Promise.resolve(answer).then((result) => {
        const { table, words, write, clearAfter } = latest.current;
        const failed = new Set((result as DataTableBulkResult | undefined)?.failed);
        if (failed.size === 0 && !clearAfter) return;
        const done = new Set(selected.filter((id) => !failed.has(id)));
        table.setState({
          selected: isEverything ? [...failed] : table.state.selected.filter((id) => !done.has(id)),
          allMatching: false,
        });
        if (failed.size === 0) return;
        const text = words.someFailed(
          write(failed.size),
          count === undefined ? count : write(count),
        );
        setFailure({ ids: failed, text });
      });
    };
  };

  const actions =
    typeof children === "function"
      ? children({
          ids: state.selected,
          allMatching: state.allMatching,
          filters: state.filters,
          search: state.search,
          count: now.count,
          clear: table.clearSelection,
        })
      : children;

  const whole = last.count === undefined ? words.allSelected : words.selected(write(last.count));
  const where = [
    // Of all of them it goes without saying.
    !last.all && last.otherPages > 0 && words.otherPages(write(last.otherPages)),
    !last.all && last.elsewhere > 0 && words.elsewhere(write(last.elsewhere)),
    last.hidden > 0 && words.hidden(write(last.hidden)),
  ].filter((part) => part !== false);

  const bar = (
    <SelectionBar
      {...props}
      ref={ref}
      // Any number will do for one that nobody knows: the words don't use it.
      count={now.count ?? Math.max(1, now.onPage)}
      // The button goes by whether this is more than `count`, and stays while it has the focus.
      total={offers ? Number.POSITIVE_INFINITY : 0}
      onSelectAll={() => table.selectAllMatching()}
      onClear={table.clearSelection}
      variant={variant === "floating" ? "floating" : "replace"}
      head={isOver ? undefined : head}
      size={size}
      label={label}
      labels={{
        clear: words.clear,
        more: words.more,
        count: (count) => (count > 0 ? [whole, ...where].join(", ") : words.none),
        selectAll: () => words.selectAll(free === undefined ? free : write(free), isFiltered),
      }}
      locale={localeProp}
      target={list}
      className={mergeClassName(cn("print:hidden", isOver && overHeader), className)}
    >
      <SelectionBarCount className="flex items-baseline gap-x-2 @max-xl/selection-bar:flex-col @max-xl/selection-bar:leading-4">
        {() => (
          <>
            <span data-slot="data-table-bulk-bar-count" suppressHydrationWarning>
              {whole}
            </span>
            {where.length > 0 && news == null && (
              <span
                data-slot="data-table-bulk-bar-where"
                className="font-normal text-muted-foreground @max-xl/selection-bar:text-xs/4"
                suppressHydrationWarning
              >
                {where.join(", ")}
              </span>
            )}
            {news != null && (
              <span
                ref={sentence}
                data-slot="data-table-bulk-bar-message"
                className="font-normal text-destructive @max-xl/selection-bar:text-xs/4"
              >
                {news}
              </span>
            )}
          </>
        )}
      </SelectionBarCount>
      <SelectionBarActions>
        {/* eslint-disable-next-line -- only a press reads the ref, and not the render */}
        {flatten(actions).map((child) =>
          isValidElement<{ onClick?: unknown }>(child) && typeof child.props.onClick === "function"
            ? cloneElement(child, {
                onClick: run(child.props.onClick as (event: MouseEvent<HTMLElement>) => unknown),
              })
            : child,
        )}
      </SelectionBarActions>
      <SelectionBarClear />
    </SelectionBar>
  );

  return (
    <>
      <span
        ref={mark}
        data-slot="data-table-bulk-bar-voice"
        className="absolute size-0 overflow-hidden"
      >
        {region}
      </span>
      {isOver ? (
        <div
          ref={strip}
          data-slot="data-table-bulk-bar-strip"
          className="sticky top-[var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))] z-30 h-0 transition-opacity duration-150 data-[aside=true]:pointer-events-none data-[aside=true]:opacity-0 motion-reduce:transition-none"
        >
          <div ref={place} data-slot="data-table-bulk-bar-place" className="absolute top-0">
            {bar}
          </div>
        </div>
      ) : (
        bar
      )}
    </>
  );
});

/**
 * Comes up when rows of a `useDataTable` are selected, says how many, also of those out of sight, and
 * holds what can be done with them. It is a SelectionBar that knows the table.
 */
export const DataTableBulkBar = BulkBar as unknown as <Row>(
  props: DataTableBulkBarProps<Row> & RefAttributes<HTMLDivElement>,
) => ReactElement;
