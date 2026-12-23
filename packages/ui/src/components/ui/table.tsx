"use client";

import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon } from "lucide-react";
import { createContext, forwardRef, useContext, useEffect, useRef, useState } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";

export type TableProps = PartProps<"table">;

/**
 * A semantic table in a box that scrolls sideways when the table is wider than it. `className`,
 * `ref`, `render` and the other props go to the `table`. While the box overflows it joins the Tab
 * order, so keyboard users can scroll it.
 */
export const Table = forwardRef<HTMLElement, TableProps>(function Table(props, ref) {
  const container = useRef<HTMLDivElement>(null);
  const [overflows, setOverflows] = useState(false);

  useEffect(() => {
    const box = container.current;
    if (!box) return;
    const measure = () => setOverflows(box.scrollWidth > box.clientWidth);
    measure();
    // Not every environment has ResizeObserver (jsdom, for one): the first measure still stands.
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    if (box.firstElementChild) observer.observe(box.firstElementChild);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={container}
      data-slot="table-container"
      tabIndex={overflows ? 0 : undefined}
      className="relative w-full overflow-x-auto rounded-md focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      {usePart("table", "table", "w-full border-collapse text-start text-sm", props, ref)}
    </div>
  );
});

export type TableHeaderProps = PartProps<"thead">;

export const TableHeader = forwardRef<HTMLElement, TableHeaderProps>(
  function TableHeader(props, ref) {
    return usePart("thead", "table-header", "", props, ref);
  },
);

export type TableBodyProps = PartProps<"tbody">;

export const TableBody = forwardRef<HTMLElement, TableBodyProps>(function TableBody(props, ref) {
  return usePart("tbody", "table-body", "[&>tr:last-child]:border-b-0", props, ref);
});

export type TableFooterProps = PartProps<"tfoot">;

export const TableFooter = forwardRef<HTMLElement, TableFooterProps>(
  function TableFooter(props, ref) {
    return usePart(
      "tfoot",
      "table-footer",
      "border-border border-t bg-muted/50 font-medium [&>tr:last-child]:border-b-0",
      props,
      ref,
    );
  },
);

export type TableRowProps = PartProps<"tr">;

export const TableRow = forwardRef<HTMLElement, TableRowProps>(function TableRow(props, ref) {
  return usePart("tr", "table-row", "border-border border-b", props, ref);
});

export interface TableHeadOwnProps {
  /** How this column is sorted, when it is the sorted one. Sets aria-sort; leave it out on every other column. */
  sort?: "ascending" | "descending" | undefined;
}
export type TableHeadProps = TableHeadOwnProps & PartProps<"th">;

/** The sort of the TableHead around a TableSortButton. */
const SortContext = createContext<TableHeadOwnProps["sort"]>(undefined);

/** A header cell. Only the sorted column carries `sort`, which sets `aria-sort`. */
export const TableHead = forwardRef<HTMLElement, TableHeadProps>(function TableHead(
  { sort, ...props },
  ref,
) {
  return (
    <SortContext.Provider value={sort}>
      {usePart(
        "th",
        "table-head",
        "h-10 whitespace-nowrap px-3 text-start align-middle font-medium text-muted-foreground",
        props,
        ref,
        { "aria-sort": sort },
      )}
    </SortContext.Provider>
  );
});

export type TableCellProps = PartProps<"td">;

export const TableCell = forwardRef<HTMLElement, TableCellProps>(function TableCell(props, ref) {
  return usePart("td", "table-cell", "px-3 py-2.5 align-middle", props, ref);
});

export type TableCaptionProps = PartProps<"caption">;

export const TableCaption = forwardRef<HTMLElement, TableCaptionProps>(
  function TableCaption(props, ref) {
    return usePart("caption", "table-caption", "pb-3 text-start font-medium", props, ref);
  },
);

export type TableSortButtonProps = PartProps<"button">;

const sortIcons = {
  ascending: ArrowUpIcon,
  descending: ArrowDownIcon,
  none: ArrowUpDownIcon,
};

/**
 * The button in a sortable column's TableHead. It is named by its text alone, so the name holds
 * still as the sort changes; the arrow after it is hidden from screen readers. Sorting the data
 * is up to you.
 */
export const TableSortButton = forwardRef<HTMLElement, TableSortButtonProps>(
  function TableSortButton({ children, ...props }, ref) {
    const sort = useContext(SortContext);
    const Icon = sortIcons[sort ?? "none"];
    return usePart(
      "button",
      "table-sort-button",
      "-mx-2 inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-2 font-medium focus-visible:outline-hidden transition-[color,background-color,box-shadow] duration-150 hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 data-sort:text-foreground motion-reduce:transition-none [&>svg]:size-3.5 [&>svg]:shrink-0",
      {
        ...props,
        children: (
          <>
            {children}
            <Icon aria-hidden="true" />
          </>
        ),
      },
      ref,
      { type: "button", "data-sort": sort },
    );
  },
);
