"use client";

import { cn } from "cn";
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon } from "lucide-react";
import { createContext, forwardRef, useContext, useEffect, useId, useRef, useState } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";

export type TableProps = PartProps<"table">;

/** The id a TableCaption takes when it has none of its own, so that it can name the table's box. */
const CaptionContext = createContext<string | undefined>(undefined);

/**
 * A semantic table in a box that scrolls sideways when the table is wider than it. `className`,
 * `ref`, `render` and the other props go to the `table`. While the box overflows it joins the Tab
 * order, so keyboard users can scroll it, as a group with the table's name.
 */
export const Table = forwardRef<HTMLElement, TableProps>(function Table(props, ref) {
  const container = useRef<HTMLDivElement>(null);
  const [overflows, setOverflows] = useState(false);
  const ownCaptionId = useId();
  const [captionId, setCaptionId] = useState<string>();
  const { "aria-label": label, "aria-labelledby": labelledBy } = props;

  useEffect(() => {
    const box = container.current;
    if (!box) return;
    const measure = () => {
      const wide = box.scrollWidth > box.clientWidth;
      setOverflows(wide);
      if (wide)
        setCaptionId((box.firstElementChild as HTMLTableElement | null)?.caption?.id || undefined);
    };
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
      // A screen reader that stops here has something to say.
      {...(overflows && {
        tabIndex: 0,
        role: "group",
        "aria-label": label,
        "aria-labelledby": labelledBy ?? (label ? undefined : captionId),
      })}
      className="relative w-full overflow-x-auto rounded-md focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <CaptionContext.Provider value={ownCaptionId}>
        {usePart("table", "table", "w-full border-collapse text-start text-sm", props, ref)}
      </CaptionContext.Provider>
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
  // React writes data-selected={false} out as "false", which the classes would take for selected.
  const { "data-selected": selected } = props as { "data-selected"?: unknown };
  const marked = selected === false ? { ...props, "data-selected": undefined } : props;
  return usePart(
    "tr",
    "table-row",
    cn(
      // Not muted: an avatar, a skeleton or a secondary badge would disappear in the row.
      "border-border border-b data-selected:bg-primary/12 aria-selected:bg-primary/12",
      // What code written for shadcn/ui sets, as in TanStack Table's examples.
      "data-[state=selected]:bg-primary/12 forced-colors:data-[state=selected]:outline-2",
      // Forced colours draw no fill of ours. A frame does it there and not Highlight behind the row,
      // which would leave the links, badges and muted text in its cells hard to read.
      "forced-colors:data-selected:outline-2 forced-colors:aria-selected:outline-2",
      "forced-colors:-outline-offset-2 forced-colors:outline-[Highlight]",
    ),
    marked,
    ref,
  );
});

export interface TableHeadOwnProps {
  /** How this column is sorted, when it is the sorted one. Sets aria-sort; leave it out on every other column. */
  sort?: "ascending" | "descending" | undefined;
}
export type TableHeadProps = TableHeadOwnProps & PartProps<"th">;

/**
 * A checkbox in a cell stands in the middle of the line, where the text is. It stays inline, so
 * words can follow it and it goes where the cell's text goes.
 */
const checkboxInLine =
  "[&>[data-slot=checkbox]]:my-[calc((1lh-1rem)/2)] [&>[data-slot=checkbox]]:align-top";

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
        cn(
          "h-10 whitespace-nowrap px-3 text-start align-middle font-medium text-muted-foreground",
          checkboxInLine,
        ),
        props,
        ref,
        { "aria-sort": sort },
      )}
    </SortContext.Provider>
  );
});

export type TableCellProps = PartProps<"td">;

export const TableCell = forwardRef<HTMLElement, TableCellProps>(function TableCell(props, ref) {
  return usePart("td", "table-cell", cn("px-3 py-2.5 align-middle", checkboxInLine), props, ref);
});

export type TableCaptionProps = PartProps<"caption">;

export const TableCaption = forwardRef<HTMLElement, TableCaptionProps>(
  function TableCaption(props, ref) {
    return usePart("caption", "table-caption", "px-3 pb-3 text-start font-medium", props, ref, {
      id: useContext(CaptionContext),
    });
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
