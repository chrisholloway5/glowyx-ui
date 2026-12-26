"use client";

import { cn } from "cn";
import {
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type RefAttributes,
  type RefObject,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { DataTableModel } from "../../hooks/use-data-table.js";
import { useEdgeInset } from "../../hooks/use-edge-inset.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { barFocusBottom } from "../../lib/bar-focus.js";
import { countSelected, tableBeside } from "../../lib/data-table-parts.js";
import { findScroller, pageOf } from "../../lib/scroll-range.js";
import { Pager, PagerJump, type PagerLabels, type PagerProps } from "./pager.js";
import {
  Select,
  SelectContent,
  SelectFieldLabel,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./select.js";

/** The words of a DataTablePagination. Numbers come as text, written for the reader's language. */
export interface DataTablePaginationLabels extends PagerLabels {
  /** Which rows are shown, when nobody knows how many there are: "51 to 75". */
  openRange: (from: string, to: string) => string;
  /** The page size that shows every row. Default "All". */
  all: string;
  /** How many rows are selected: "14 selected". */
  selected: (count: string) => string;
  /** Every row that matches is selected. Default "All selected". */
  allSelected: string;
  /** Selected rows on other pages: "10 on other pages". */
  otherPages: (count: string) => string;
  /** Selected rows that the search or a filter hides: "2 hidden by filters". */
  hidden: (count: string) => string;
  /** Selected rows that a server's table can't place any better: "10 not on this page". */
  elsewhere: (count: string) => string;
}

const ownLabels: Omit<DataTablePaginationLabels, keyof PagerLabels> &
  Pick<PagerLabels, "range" | "empty" | "pageSize"> = {
  range: (from, to, total) => `${from} to ${to} of ${total}`,
  openRange: (from, to) => `${from} to ${to}`,
  empty: "0 rows",
  pageSize: "Rows per page",
  all: "All",
  selected: (count) => `${count} selected`,
  allSelected: "All selected",
  otherPages: (count) => `${count} on other pages`,
  hidden: (count) => `${count} hidden by filters`,
  elsewhere: (count) => `${count} not on this page`,
};

export interface DataTablePaginationOwnProps<Row> {
  /** What `useDataTable` gives. */
  table: DataTableModel<Row>;
  /**
   * How many rows a page can hold. `"all"` may be among them, and the present one always is. `false`
   * hides the choice. Default `[10, 25, 50, 100]`.
   */
  pageSizes?: readonly (number | "all")[] | false | undefined;
  /**
   * `"numbers"` has a button for each page, and becomes `"compact"` by itself where it is narrower than
   * 40rem. `"compact"` says "3 of 12" between two arrows. `"simple"` has only Previous and Next.
   * Default `"numbers"`.
   */
  variant?: "numbers" | "compact" | "simple" | undefined;
  /** The height of its buttons: 32, 40 or 44px. Give it the table's. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** Says how many rows are selected, and how many of those are out of sight. Default `true`. */
  showSelected?: boolean | undefined;
  /** Adds a field that goes to a page by its number. Default `false`. */
  jump?: boolean | undefined;
  /** Keeps the line at the bottom of the window while the table is in view. Default `false`. */
  sticky?: boolean | undefined;
  /**
   * Whether there is a next page, for a server that doesn't know how many rows there are. Default: there
   * is one while the page is full.
   */
  hasNext?: boolean | undefined;
  /** The page is on its way. The pressed button is marked and another one can be pressed. Default `false`. */
  loading?: boolean | undefined;
  /** Puts all of it out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** Names the navigation for screen readers. Default "Table pages". */
  label?: string | undefined;
  /** The words, for another language. */
  labels?: Partial<DataTablePaginationLabels> | undefined;
  /** The language of its numbers. Default: the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** The table, or the box that scrolls it. Default: the nearest one on the page. */
  target?: RefObject<HTMLElement | null> | undefined;
}

export type DataTablePaginationProps<Row> = DataTablePaginationOwnProps<Row> &
  Omit<
    PagerProps,
    | keyof DataTablePaginationOwnProps<Row>
    | "children"
    | "page"
    | "defaultPage"
    | "onPageChange"
    | "total"
    | "pageSize"
    | "defaultPageSize"
    | "onPageSizeChange"
    | "pageCount"
    | "hideSingle"
    | "hrefFor"
    | "renderLink"
  >;

/** One line as long as it fits, with the info at its start. Else the buttons go below, to the end. */
const spread =
  "[&_[data-slot=pager-row]]:flex-row [&_[data-slot=pager-row]]:justify-end [&_[data-slot=pager-parts]]:flex-auto [&_[data-slot=pager-parts]]:justify-between";

/** Brings the first row of a new page into sight. Smoothly it would be a long blur. */
function showStart(box: HTMLElement) {
  if (box.scrollTop > 0) box.scrollTo({ top: 0, behavior: "instant" });
  const scroller = findScroller(box, "y");
  const view = scroller ?? pageOf(box);
  const covered = Number.parseFloat(getComputedStyle(view).scrollPaddingTop) || 0;
  const start = (scroller ? scroller.getBoundingClientRect().top : 0) + covered;
  const { top } = box.getBoundingClientRect();
  if (top < start) view.scrollBy({ top: top - start, behavior: "instant" });
}

/**
 * Whether the line is held at the bottom, away from its own place at the end of the box around it. Only
 * then does it cover rows, and other bars have to stand above it.
 */
function useIsHeld(line: RefObject<HTMLElement | null>, active: boolean) {
  const [isHeld, setIsHeld] = useState(false);
  /** What scrolls, when that isn't the page. */
  const scroller = useRef<HTMLElement | null>(null);
  useIsomorphicLayoutEffect(() => {
    const around = line.current?.parentElement;
    if (!active || !around || typeof IntersectionObserver === "undefined") return;
    scroller.current = findScroller(around, "y") as HTMLElement | null;
    // Only the lowest strip of the view counts: the box crosses it while the line is held.
    const observer = new IntersectionObserver(
      ([entry]) => setIsHeld(entry?.isIntersecting ?? false),
      { root: scroller.current, rootMargin: "-99% 0px 0px 0px" },
    );
    observer.observe(around);
    return () => {
      observer.disconnect();
      setIsHeld(false);
    };
  }, [line, active]);
  return { isHeld, scroller };
}

const Pagination = forwardRef(function DataTablePagination<Row>(
  {
    table,
    pageSizes = [10, 25, 50, 100],
    variant,
    size = "md",
    showSelected = true,
    jump = false,
    sticky = false,
    hasNext,
    loading = false,
    disabled = false,
    label = "Table pages",
    labels,
    locale: localeProp,
    target,
    className,
    ...props
  }: DataTablePaginationProps<Row>,
  ref: ForwardedRef<HTMLElement>,
) {
  const words = { ...ownLabels, ...labels };
  const locale = useFormatLocale(localeProp);
  const numbers = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const write = (value: number) => numbers.format(value);

  const { state, rowCount: total, pageCount, pageRows, selectionMode } = table;
  const { page } = state;
  const isAll = state.pageSize === "all";
  const pageSize =
    state.pageSize === "all" ? Math.max(1, total ?? pageRows.length) : state.pageSize;

  const line = useRef<HTMLElement>(null);
  const { isHeld, scroller } = useIsHeld(line, sticky);
  const inset = useEdgeInset("bottom", { active: isHeld, container: scroller });
  const setLine = useMergedRefs(ref, line, inset);

  /** The page that was asked for here. A new filter, or an address, scrolls nothing. */
  const pressed = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (pressed.current !== page) return;
    pressed.current = undefined;
    const box = target?.current ?? (line.current && tableBeside(line.current));
    if (box) showStart(box);
  }, [page, target]);

  const from = (page - 1) * pageSize + 1;
  const range =
    total === 0 || (total === undefined && pageRows.length === 0)
      ? words.empty
      : total === undefined
        ? words.openRange(write(from), write(from + pageRows.length - 1))
        : words.range(write(from), write(Math.min(from + pageSize - 1, total)), write(total));

  const showsSelected = showSelected && selectionMode !== "none";
  const selection = useMemo(
    () => (showsSelected ? countSelected(table) : undefined),
    [showsSelected, table],
  );
  const parts: string[] = [];
  if (selection && selection.count !== 0) {
    const { count, otherPages, hidden, elsewhere } = selection;
    const isEvery = count === undefined || (hidden === 0 && count === total);
    parts.push(isEvery ? words.allSelected : words.selected(write(count)));
    if (!isEvery && otherPages > 0) parts.push(words.otherPages(write(otherPages)));
    if (!isEvery && elsewhere > 0) parts.push(words.elsewhere(write(elsewhere)));
    if (hidden > 0) parts.push(words.hidden(write(hidden)));
  }

  // Without a last page there is nothing to hold a number against.
  const canJump = jump && pageCount !== undefined && pageCount > 1;
  const items = [...new Set([...(pageSizes || []), state.pageSize])]
    // "all" is the largest.
    .sort((a, b) => (a === "all" ? 1 : b === "all" ? -1 : a - b))
    .map((value) => ({ value, label: value === "all" ? words.all : write(value) }));

  return (
    <Pager
      ref={setLine}
      page={page}
      onPageChange={(next, { reason }) => {
        // A page that is gone has been left by the table itself.
        if (reason === "gone") return;
        pressed.current = next;
        table.setPage(next);
      }}
      total={total}
      pageSize={pageSize}
      pageCount={pageCount}
      hasNext={hasNext ?? (!isAll && pageRows.length >= pageSize)}
      hideSingle
      variant={variant}
      size={size}
      loading={loading}
      disabled={disabled}
      label={label}
      labels={labels}
      locale={localeProp}
      data-sticky={sticky ? "" : undefined}
      className={cn(
        spread,
        "print:hidden",
        sticky &&
          "sticky z-20 border-border border-t bg-background/95 py-2 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] backdrop-blur-sm forced-colors:bg-[Canvas]",
        sticky && barFocusBottom,
        sticky &&
          (isHeld
            ? "bottom-[var(--glowyx-inset-before,0px)]"
            : "bottom-[var(--glowyx-inset-bottom,0px)]"),
        className,
      )}
      {...props}
    >
      <span
        data-slot="data-table-pagination-info"
        className="flex flex-wrap items-baseline gap-x-4 gap-y-0.5"
      >
        <span
          dir="auto"
          data-slot="data-table-pagination-range"
          className="tabular-nums"
          suppressHydrationWarning
        >
          {range}
        </span>
        {parts.length > 0 && (
          <span
            dir="auto"
            data-slot="data-table-pagination-selected"
            className="tabular-nums"
            suppressHydrationWarning
          >
            {parts.join(", ")}
          </span>
        )}
      </span>
      {(pageSizes || canJump) && (
        <div
          data-slot="data-table-pagination-choices"
          className="flex flex-wrap items-center gap-x-6 gap-y-2"
        >
          {pageSizes && (
            <div data-slot="data-table-pagination-size" className="flex items-center gap-2">
              <Select<number | "all">
                items={items}
                value={state.pageSize}
                disabled={disabled}
                onValueChange={(next) => {
                  if (next !== null) table.setPageSize(next);
                }}
              >
                <SelectFieldLabel className="whitespace-nowrap font-normal text-inherit">
                  {words.pageSize}
                </SelectFieldLabel>
                <SelectTrigger size={size} className="w-auto tabular-nums">
                  <SelectValue suppressHydrationWarning />
                </SelectTrigger>
                <SelectContent>
                  {items.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          {canJump && <PagerJump />}
        </div>
      )}
    </Pager>
  );
});

/**
 * The line below a table made with `useDataTable`: which rows are shown, how many are selected, rows per
 * page and the pages. Another page begins at the table's top, and the focus stays on the button.
 */
export const DataTablePagination = Pagination as unknown as <Row>(
  props: DataTablePaginationProps<Row> & RefAttributes<HTMLElement>,
) => ReactElement;
