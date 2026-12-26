"use client";

import { cn } from "cn";
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon } from "lucide-react";
import {
  createContext,
  forwardRef,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { type Tone, toneRing } from "../../lib/tone-styles.js";

type Size = "sm" | "md" | "lg";
type Lines = "rows" | "grid" | "none";

export interface TableOwnProps {
  /** How high the rows are: `sm` 32px, `md` 40px, `lg` 52px, with a line of text in them. Default `"md"`. */
  size?: Size | undefined;
  /** Lines between the rows, between all cells, or none. Default `"rows"`. */
  lines?: Lines | undefined;
  /** Tints every second row of a body. Default `false`. */
  stripes?: boolean | undefined;
  /**
   * Keeps the header in sight. `true`: while the box scrolls, which needs `maxHeight`. `"page"`: while the
   * page scrolls, as long as the table isn't wider than its box. Default `false`.
   */
  stickyHeader?: boolean | "page" | undefined;
  /** The most height the box takes, in px or as CSS. It then scrolls both ways, and is printed whole. */
  maxHeight?: number | string | undefined;
  /** `card` puts the table on a card, with a border. Default `"plain"`. */
  surface?: "plain" | "card" | undefined;
  /** Classes for the box around the table, which scrolls. */
  containerClassName?: string | undefined;
}

export type TableProps = TableOwnProps & PartProps<"table">;

/** The id a TableCaption takes when it has none of its own, so that it can name the table's box. */
const CaptionContext = createContext<string | undefined>(undefined);

interface Look {
  size: Size;
  lines: Lines;
  stripes: boolean;
  sticky: boolean;
  card: boolean;
}

/** From the nearest table, so that one inside another's cell keeps its own look. */
const LookContext = createContext<Look>({
  size: "md",
  lines: "rows",
  stripes: false,
  sticky: false,
  card: false,
});

/**
 * Cells that stay lose the lines of a table whose borders are collapsed. There the borders are separate
 * ones, and since a row then draws none, the cells do. Once for a header that stays, and once for a table
 * that turns out to have a pinned cell, which CSS finds, on a server too.
 *
 * A cell looks for a pinned one along its own row. Asked of the table, a browser would go through all of
 * its cells for each of them, which takes seconds with some thousand. So a row without a pinned cell,
 * such as one whose cell goes over all columns, reads from variables that the others have one.
 */
const separateBorders = {
  sticky: "border-separate border-spacing-0",
  pinned: "has-[>*>tr>[data-pin]]:border-separate has-[>*>tr>[data-pin]]:border-spacing-0",
  stickyLines:
    "[&>*>tr>*]:border-border [&>*>tr>*]:border-b-(length:--glowyx-table-line,var(--glowyx-line,1px)) [&>:is(tbody,tfoot)>tr:last-child>:where(td,th)]:border-b-0 [&>tfoot>tr:first-child>:where(td,th)]:border-t-(length:--glowyx-table-line,var(--glowyx-line,1px))",
  pinnedLines:
    "[&>*>tr>:is(td,th):is([data-pin],[data-pin]~*,:has(~[data-pin]))]:border-border [&>*>tr>:is(td,th):is([data-pin],[data-pin]~*,:has(~[data-pin]))]:border-b-(length:--glowyx-table-line,var(--glowyx-line,1px)) [&>:is(tbody,tfoot)>tr:last-child>:is(td,th):is([data-pin],[data-pin]~*,:has(~[data-pin]))]:border-b-0 [&>tfoot>tr:first-child>:is(td,th):is([data-pin],[data-pin]~*,:has(~[data-pin]))]:border-t-(length:--glowyx-table-line,var(--glowyx-line,1px))",
  otherLines: cn(
    // Not from a table around this one.
    "[:where(&)]:[--glowyx-table-cell-line:initial] [:where(&)]:[--glowyx-table-cell-style:initial] [:where(&)]:[--glowyx-table-cell-color:initial]",
    "has-[>*>tr>[data-pin]]:[--glowyx-table-cell-line:var(--glowyx-table-line,var(--glowyx-line,1px))] has-[>*>tr>[data-pin]]:[--glowyx-table-cell-style:solid] has-[>*>tr>[data-pin]]:[--glowyx-table-cell-color:var(--border)]",
    "[:where(&)>*>:where(thead>tr,tr:not(:last-child))>:where(td,th)]:[border-bottom-width:var(--glowyx-table-cell-line,revert-layer)] [:where(&)>*>:where(thead>tr,tr:not(:last-child))>:where(td,th)]:[border-bottom-style:var(--glowyx-table-cell-style,revert-layer)] [:where(&)>*>:where(thead>tr,tr:not(:last-child))>:where(td,th)]:[border-bottom-color:var(--glowyx-table-cell-color,revert-layer)]",
    "[:where(&)>:where(tfoot)>:where(tr:first-child)>:where(td,th)]:[border-top-width:var(--glowyx-table-cell-line,revert-layer)] [:where(&)>:where(tfoot)>:where(tr:first-child)>:where(td,th)]:[border-top-style:var(--glowyx-table-cell-style,revert-layer)] [:where(&)>:where(tfoot)>:where(tr:first-child)>:where(td,th)]:[border-top-color:var(--glowyx-table-cell-color,revert-layer)]",
  ),
};

/** Light mode has a soft shadow, and dark mode, which shows none, a lighter line. */
const shadow =
  "[--glowyx-table-shadow:color-mix(in_oklab,--theme(--color-foreground)_calc(9%_-_9%_*_var(--glow-dark,0)),transparent)]";

/** So many columns can be pinned to a side. */
const PINS = 4;

/** The cells of the row that has the most pinned ones: the header's, or the first one of the body. */
function pinnedCells(table: HTMLTableElement): HTMLTableCellElement[] {
  const rows = [
    ...(table.tHead?.rows ?? []),
    ...(table.tBodies[0]?.rows[0] ? [table.tBodies[0].rows[0]] : []),
  ];
  let most: HTMLTableCellElement[] = [];
  for (const { cells } of rows) {
    const pinned = [...cells].filter((cell) => cell.dataset.pin);
    if (pinned.length > most.length) most = pinned;
  }
  return most;
}

/**
 * Says in variables on the box where its pinned cells stop, and at which edges something lies under them.
 * Rows read them from CSS alone, so none renders again, however many there are.
 */
function trackEdges(box: HTMLElement, table: HTMLTableElement, sticky: boolean) {
  const write = (name: string, value: string) => {
    if ((box.style.getPropertyValue(name) || "0") !== value) box.style.setProperty(name, value);
  };
  /** How many columns stay at each side, and how wide they are together. */
  const kept = { start: 0, end: 0 };
  const covered = { start: 0, end: 0 };

  function place(pinned: readonly HTMLElement[]) {
    const room = box.clientWidth;
    let taken = 0;
    for (const side of ["start", "end"] as const) {
      const cells = pinned.filter((cell) => cell.dataset.pin === side);
      // The outermost first: it is the last to go.
      if (side === "end") cells.reverse();
      kept[side] = 0;
      let offset = 0;
      for (let i = 0; i < PINS; i++) {
        const width = cells[i]?.offsetWidth ?? 0;
        // What stays may take half of the box, or on a phone there is no room left to read. A single
        // column may take a little more.
        const stays = kept[side] === i && taken + width <= room * (taken === 0 ? 0.65 : 0.5);
        // Without a place to stop it scrolls along.
        if (cells[i]) write(`--glowyx-table-${side}-${i}`, stays ? `${offset}px` : "auto");
        if (!cells[i] || !stays) continue;
        kept[side] = i + 1;
        taken += width;
        // A pixel over the one before, since widths are rounded and a gap would show what is below.
        offset += Math.max(0, width - 1);
      }
      covered[side] = offset;
      box.style[side === "start" ? "scrollPaddingInlineStart" : "scrollPaddingInlineEnd"] =
        pinned.length ? `${offset}px` : "";
    }
    if (sticky && table.tHead) {
      const height = table.tHead.offsetHeight;
      write("--glowyx-table-head", `${height}px`);
      box.style.scrollPaddingTop = `${height}px`;
    }
  }

  function look() {
    const before = Math.abs(box.scrollLeft);
    const after = box.scrollWidth - box.clientWidth - before;
    for (let i = 0; i < PINS; i++) {
      write(`--glowyx-table-start-edge-${i}`, before > 1 && kept.start === i + 1 ? "1" : "0");
      write(`--glowyx-table-end-edge-${i}`, after > 1 && kept.end === i + 1 ? "1" : "0");
    }
    const [head, body] = [table.tHead, table.tBodies[0]];
    if (!sticky || !head || !body) return;
    const under = head.getBoundingClientRect().bottom > body.getBoundingClientRect().top + 1;
    write("--glowyx-table-top-edge", under ? "1" : "0");
  }

  /**
   * Browsers scroll to what takes the focus when it is out of sight, and count with the scroll padding then.
   * One that is only half under a pinned column or the header is in sight for them, and stays there.
   */
  function uncover({ target }: FocusEvent) {
    const cell = (target as Element).closest?.("td,th");
    // Not for a pointer: what it presses would move away under it.
    if (cell?.closest("table") !== table || !(target as Element).matches(":focus-visible")) return;
    const inner = (target as Element).getBoundingClientRect();
    const outer = box.getBoundingClientRect();
    const rtl = getComputedStyle(box).direction === "rtl";
    const room = 4;
    const left = outer.left + covered[rtl ? "end" : "start"] + room - inner.left;
    const right = inner.right - (outer.right - covered[rtl ? "start" : "end"] - room);
    const top = outer.top + (sticky ? (table.tHead?.offsetHeight ?? 0) : 0) + room - inner.top;
    const isPinned = cell.matches("[data-pin]");
    box.scrollBy?.({
      left: isPinned ? 0 : left > 0 ? -left : right > 0 ? Math.min(right, -left) : 0,
      top: !sticky || box.dataset.sticks || cell.closest("thead") || top <= 0 ? 0 : -top,
      behavior: "instant",
    });
  }
  return { place, look, uncover };
}

/**
 * A semantic table in a box that scrolls sideways when the table is wider than it. `className`,
 * `ref`, `render` and the other props go to the `table`. While the box overflows it joins the Tab
 * order, so keyboard users can scroll it, as a group with the table's name.
 */
export const Table = forwardRef<HTMLElement, TableProps>(function Table(
  {
    size = "md",
    lines = "rows",
    stripes = false,
    stickyHeader = false,
    maxHeight,
    surface = "plain",
    containerClassName,
    ...props
  },
  ref,
) {
  const container = useRef<HTMLDivElement>(null);
  const [overflows, setOverflows] = useState(false);
  const [fits, setFits] = useState(false);
  const ownCaptionId = useId();
  const [captionId, setCaptionId] = useState<string>();
  const { "aria-label": label, "aria-labelledby": labelledBy } = props;

  const sticky = stickyHeader !== false;
  const card = surface === "card";
  const onPage = stickyHeader === "page" && maxHeight === undefined;
  const update = useRef<() => void>(undefined);

  useEffect(() => {
    const box = container.current;
    const table = box?.firstElementChild as HTMLTableElement | null | undefined;
    if (!box) return;
    const edges = table?.tBodies ? trackEdges(box, table, sticky) : undefined;
    /** Whether anything stays, or did until now: then what was said of it has to go. */
    const holds = (pinned: readonly Element[]) =>
      sticky || pinned.length > 0 || Boolean(box.style.scrollPaddingInlineStart);
    const observed = new Set<Element>();
    let observer: ResizeObserver | undefined;

    const measure = () => {
      // A box that only clips has nothing to scroll, whatever is in it.
      const wide =
        onPage && table ? table.offsetWidth > box.clientWidth : box.scrollWidth > box.clientWidth;
      // Heights are rounded, each by itself.
      const scrolls = wide || (!onPage && box.scrollHeight > box.clientHeight + 1);
      setOverflows(scrolls);
      setFits(!wide);
      if (scrolls) setCaptionId(table?.caption?.id || undefined);
      if (!edges || !table) return;
      const pinned = pinnedCells(table);
      if (!holds(pinned)) return;
      edges.place(pinned);
      edges.look();
      for (const element of [...pinned, table.tHead]) {
        if (!element || observed.has(element)) continue;
        observed.add(element);
        observer?.observe(element);
      }
    };
    // Not every environment has ResizeObserver (jsdom, for one): the first measure still stands.
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(measure);
      observer.observe(box);
      if (table) observer.observe(table);
    }
    measure();
    update.current = () => {
      if (edges && table && holds(pinnedCells(table))) measure();
    };

    const look = () => edges?.look();
    const scroller = onPage ? box.ownerDocument : box;
    // Captured: what scrolls may be any box around the table.
    scroller.addEventListener("scroll", look, { passive: true, capture: true });
    const uncover = (event: FocusEvent) => {
      if (sticky || (table && pinnedCells(table).length > 0)) edges?.uncover(event);
    };
    box.addEventListener("focusin", uncover);
    return () => {
      update.current = undefined;
      observer?.disconnect();
      scroller.removeEventListener("scroll", look, { capture: true });
      box.removeEventListener("focusin", uncover);
    };
  }, [sticky, onPage]);

  // Other columns may be pinned now.
  useEffect(() => update.current?.());

  const look = useMemo<Look>(
    () => ({ size, lines, stripes, sticky, card }),
    [size, lines, stripes, sticky, card],
  );

  return (
    <div
      ref={container}
      data-slot="table-container"
      data-surface={surface}
      data-sticks={onPage && fits ? "page" : undefined}
      // A screen reader that stops here has something to say.
      {...(overflows && {
        tabIndex: 0,
        role: "group",
        "aria-label": label,
        "aria-labelledby": labelledBy ?? (label ? undefined : captionId),
      })}
      style={maxHeight === undefined ? undefined : { maxHeight }}
      className={cn(
        "relative isolate w-full rounded-md focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
        // A box that scrolls, if only sideways, would hold a header back that is to stay on the page.
        onPage && fits
          ? "overflow-clip"
          : maxHeight === undefined
            ? "overflow-x-auto"
            : // Paper doesn't scroll.
              "overflow-auto print:max-h-none!",
        // What lies behind the table, for cells that others scroll under. Of a table around this one,
        // nothing holds here.
        "[--glowyx-table-fill:transparent] [--glowyx-table-surface:--theme(--color-background)] in-data-[slot=card]:[--glowyx-table-surface:--theme(--color-card)] in-data-[slot=dialog-content]:[--glowyx-table-surface:--theme(--color-popover)]",
        card &&
          "rounded-(--glowyx-radius-card,--theme(--radius-xl)) border-(length:--glowyx-table-line,var(--glowyx-line,1px)) border-border bg-card text-card-foreground shadow-foreground/6 shadow-xs in-data-[slot=dialog-content]:[--glowyx-table-surface:--theme(--color-card)] [--glowyx-table-surface:--theme(--color-card)]",
        containerClassName,
      )}
    >
      <LookContext.Provider value={look}>
        <CaptionContext.Provider value={ownCaptionId}>
          {usePart(
            "table",
            "table",
            cn(
              "w-full border-collapse text-start text-sm",
              sticky && separateBorders.sticky,
              sticky && lines !== "none" && separateBorders.stickyLines,
              separateBorders.pinned,
              lines !== "none" && [
                separateBorders.pinnedLines,
                !sticky && separateBorders.otherLines,
              ],
            ),
            props,
            ref,
            { "data-size": size, "data-lines": lines },
          )}
        </CaptionContext.Provider>
      </LookContext.Provider>
    </div>
  );
});

export type TableHeaderProps = PartProps<"thead">;

export const TableHeader = forwardRef<HTMLElement, TableHeaderProps>(
  function TableHeader(props, ref) {
    const { sticky } = useContext(LookContext);
    return usePart(
      "thead",
      "table-header",
      // The whole of it, so that a header of two rows stays together.
      sticky
        ? cn(
            "sticky top-0 z-20 [[data-sticks=page]>*>&]:top-[var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))]",
            "[&>tr>*]:bg-(--glowyx-table-surface) [:where(&)>:where(tr)>*]:relative",
            "[&>tr:last-child>:where(td,th)]:before:pointer-events-none [&>tr:last-child>:where(td,th)]:before:absolute [&>tr:last-child>:where(td,th)]:before:inset-x-0 [&>tr:last-child>:where(td,th)]:before:top-full [&>tr:last-child>:where(td,th)]:before:h-2 [&>tr:last-child>:where(td,th)]:before:content-['']",
            "[&>tr:last-child>:where(td,th)]:before:bg-linear-to-b [&>tr:last-child>:where(td,th)]:before:from-(--glowyx-table-shadow) [&>tr:last-child>:where(td,th)]:before:to-transparent [&>tr:last-child>:where(td,th)]:before:opacity-(--glowyx-table-top-edge,0)",
            // A name that reaches down over two rows ends where the header does, too.
            "[&>tr>:where([rowspan])]:before:pointer-events-none [&>tr>:where([rowspan])]:before:absolute [&>tr>:where([rowspan])]:before:inset-x-0 [&>tr>:where([rowspan])]:before:top-full [&>tr>:where([rowspan])]:before:h-2 [&>tr>:where([rowspan])]:before:content-['']",
            "[&>tr>:where([rowspan])]:before:bg-linear-to-b [&>tr>:where([rowspan])]:before:from-(--glowyx-table-shadow) [&>tr>:where([rowspan])]:before:to-transparent [&>tr>:where([rowspan])]:before:opacity-(--glowyx-table-top-edge,0)",
            shadow,
          )
        : "",
      props,
      ref,
    );
  },
);

export type TableBodyProps = PartProps<"tbody">;

export const TableBody = forwardRef<HTMLElement, TableBodyProps>(function TableBody(props, ref) {
  const { stripes, sticky } = useContext(LookContext);
  return usePart(
    "tbody",
    "table-body",
    cn(
      "[&>tr:last-child]:border-b-0",
      // Without weight: the fill of a tone or of a selected row wins. The variable is for a pinned cell
      // alone: all that is in a row takes it on, and a new row at the top gives each below it another.
      stripes &&
        "[:where(&)>:where(tr:nth-child(even))]:bg-(--glowyx-table-stripe,--theme(--color-muted/40%)) [:where(&)>:where(tr:nth-child(even):has(>[data-pin]))]:[--glowyx-table-fill:var(--glowyx-table-stripe,--theme(--color-muted/40%))]",
      // What takes the focus is scrolled clear of a header that stays on the page.
      sticky &&
        "[[data-sticks=page]>*>&_:is(a,button,input,select,textarea,summary,[tabindex])]:scroll-mt-[calc(var(--glowyx-table-head,2.5rem)_+_max(0px,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-var(--glowyx-kept-top,0px))_+_0.5rem)]",
    ),
    props,
    ref,
  );
});

export type TableFooterProps = PartProps<"tfoot">;

export const TableFooter = forwardRef<HTMLElement, TableFooterProps>(
  function TableFooter(props, ref) {
    const { lines } = useContext(LookContext);
    return usePart(
      "tfoot",
      "table-footer",
      cn(
        "border-border border-t-(length:--glowyx-table-line,var(--glowyx-line,1px)) bg-muted/50 font-medium [&>tr:last-child]:border-b-0",
        "[--glowyx-table-fill:--theme(--color-muted/50%)]",
        lines === "none" && "border-t-0",
      ),
      props,
      ref,
    );
  },
);

export interface TableRowOwnProps {
  /**
   * Marks a row that needs a look, with a bar at its start and a faint fill. Say why in one of its cells:
   * a screen reader hears nothing of it. Default `"default"`.
   */
  tone?: "default" | "success" | "warning" | "error" | undefined;
}

export type TableRowProps = TableRowOwnProps & PartProps<"tr">;

/** The bar is a border, which forced colours and paper keep. */
const toneClasses = cn(
  "bg-(--glowyx-table-fill) [--glowyx-table-fill:color-mix(in_oklab,var(--glowyx-tone)_8%,transparent)]",
  "[:where(&)>:where(:first-child)]:relative [&>:first-child]:before:pointer-events-none [&>:first-child]:before:absolute [&>:first-child]:before:inset-y-0 [&>:first-child]:before:start-0 [&>:first-child]:before:border-(--glowyx-tone) [&>:first-child]:before:border-s-3 [&>:first-child]:before:content-['']",
);

export const TableRow = forwardRef<HTMLElement, TableRowProps>(function TableRow(
  { tone = "default", ...props },
  ref,
) {
  const { lines } = useContext(LookContext);
  // React writes data-selected={false} out as "false", which the classes would take for selected.
  const { "data-selected": selected } = props as { "data-selected"?: unknown };
  const marked = selected === false ? { ...props, "data-selected": undefined } : props;
  return usePart(
    "tr",
    "table-row",
    cn(
      lines !== "none" &&
        "border-border border-b-(length:--glowyx-table-line,var(--glowyx-line,1px))",
      tone !== "default" && [toneRing[tone satisfies Tone], toneClasses],
      // Not muted: an avatar, a skeleton or a secondary badge would disappear in the row.
      "data-selected:bg-primary/12 aria-selected:bg-primary/12",
      // What code written for shadcn/ui sets, as in TanStack Table's examples.
      "data-[state=selected]:bg-primary/12 forced-colors:data-[state=selected]:outline-2",
      // Forced colours draw no fill of ours. A frame does it there and not Highlight behind the row,
      // which would leave the links, badges and muted text in its cells hard to read.
      "forced-colors:data-selected:outline-2 forced-colors:aria-selected:outline-2",
      "forced-colors:-outline-offset-2 forced-colors:outline-[Highlight]",
    ),
    marked,
    ref,
    { "data-tone": tone === "default" ? undefined : tone },
  );
});

export interface TableCellOwnProps {
  /** Puts figures at the end of the cell, each digit as wide as the others. Default `false`. */
  numeric?: boolean | undefined;
  /**
   * Keeps the column at this side while the table scrolls sideways, up to four at each. Set it on the
   * column's cells in every row, the header's and the footer's too.
   */
  pin?: "start" | "end" | undefined;
  /**
   * Keeps the text on one line and cuts what is longer than 16rem, or than a `max-w-…` class of yours. Put
   * a `Truncate` in the cell, so that people can read all of it. Default `false`.
   */
  truncate?: boolean | undefined;
}

export interface TableHeadOwnProps extends TableCellOwnProps {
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

/** A small table never has more space in its cells than a middle one, and a large one never less. */
const headSizes: Record<Size, string> = {
  sm: "h-8 px-(--glowyx-table-cell-x,min(var(--glowyx-pad-cell,--spacing(3)),--spacing(2)))",
  md: "h-(--glowyx-control-md,--spacing(10)) px-(--glowyx-table-cell-x,var(--glowyx-pad-cell,--spacing(3)))",
  lg: "h-13 px-(--glowyx-table-cell-x,max(var(--glowyx-pad-cell,--spacing(3)),--spacing(4)))",
};
const cellSizes: Record<Size, string> = {
  sm: "px-(--glowyx-table-cell-x,min(var(--glowyx-pad-cell,--spacing(3)),--spacing(2))) py-(--glowyx-table-cell-y,min(var(--glowyx-pad-cell-y,--spacing(2.5)),--spacing(1.5)))",
  md: "px-(--glowyx-table-cell-x,var(--glowyx-pad-cell,--spacing(3))) py-(--glowyx-table-cell-y,var(--glowyx-pad-cell-y,--spacing(2.5)))",
  lg: "px-(--glowyx-table-cell-x,max(var(--glowyx-pad-cell,--spacing(3)),--spacing(4))) py-(--glowyx-table-cell-y,max(var(--glowyx-pad-cell-y,--spacing(2.5)),--spacing(4)))",
};

/**
 * A pinned cell covers what scrolls under it: the surface, and the row's own fill over that. How far it
 * is from the edge follows from the pinned cells between them, whose widths the table has measured. The
 * outer ones lie above the inner ones, which scroll under them when there is no room for all.
 */
const pinClasses = {
  both: cn(
    "sticky bg-(--glowyx-table-surface) [background-image:linear-gradient(var(--glowyx-table-fill),var(--glowyx-table-fill))]",
    "[[data-selected]>&]:[--glowyx-table-fill:--theme(--color-primary/12%)] [[aria-selected=true]>&]:[--glowyx-table-fill:--theme(--color-primary/12%)] [[data-state=selected]>&]:[--glowyx-table-fill:--theme(--color-primary/12%)]",
    // It covers the row's frame too.
    "forced-colors:[:is([data-selected],[aria-selected=true],[data-state=selected])>&]:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-[Highlight]",
    shadow,
    "after:pointer-events-none after:absolute after:-bottom-px after:top-0 after:w-2 after:border-[color-mix(in_oklab,--theme(--color-foreground)_calc(10%_+_12%_*_var(--glow-dark,0)),transparent)] after:from-(--glowyx-table-shadow) after:to-transparent after:transition-opacity after:duration-150 after:content-[''] motion-reduce:after:transition-none",
  ),
  start: cn(
    "after:start-full after:border-s after:bg-linear-to-r rtl:after:bg-linear-to-l",
    "start-(--glowyx-table-start-0,0px) z-18 after:opacity-(--glowyx-table-start-edge-0,0)",
    "[[data-pin=start]~&]:start-(--glowyx-table-start-1,0px) [[data-pin=start]~&]:z-17 [[data-pin=start]~&]:after:opacity-(--glowyx-table-start-edge-1,0)",
    "[[data-pin=start]~[data-pin=start]~&]:start-(--glowyx-table-start-2,0px) [[data-pin=start]~[data-pin=start]~&]:z-16 [[data-pin=start]~[data-pin=start]~&]:after:opacity-(--glowyx-table-start-edge-2,0)",
    "[[data-pin=start]~[data-pin=start]~[data-pin=start]~&]:start-(--glowyx-table-start-3,0px) [[data-pin=start]~[data-pin=start]~[data-pin=start]~&]:z-15 [[data-pin=start]~[data-pin=start]~[data-pin=start]~&]:after:opacity-(--glowyx-table-start-edge-3,0)",
  ),
  end: cn(
    "after:end-full after:border-e-(length:--glowyx-table-line,var(--glowyx-line,1px)) after:bg-linear-to-l rtl:after:bg-linear-to-r",
    "end-(--glowyx-table-end-0,0px) z-14 after:opacity-(--glowyx-table-end-edge-0,0)",
    "has-[~[data-pin=end]]:end-(--glowyx-table-end-1,0px) has-[~[data-pin=end]]:z-13 has-[~[data-pin=end]]:after:opacity-(--glowyx-table-end-edge-1,0)",
    "has-[~[data-pin=end]~[data-pin=end]]:end-(--glowyx-table-end-2,0px) has-[~[data-pin=end]~[data-pin=end]]:z-12 has-[~[data-pin=end]~[data-pin=end]]:after:opacity-(--glowyx-table-end-edge-2,0)",
    "has-[~[data-pin=end]~[data-pin=end]~[data-pin=end]]:end-(--glowyx-table-end-3,0px) has-[~[data-pin=end]~[data-pin=end]~[data-pin=end]]:z-11 has-[~[data-pin=end]~[data-pin=end]~[data-pin=end]]:after:opacity-(--glowyx-table-end-edge-3,0)",
  ),
};

/** What a cell of the header and one of the body have in common. */
function cellLook(
  { lines }: Look,
  { numeric = false, pin, truncate = false }: TableCellOwnProps,
): string {
  return cn(
    checkboxInLine,
    lines === "grid" &&
      "border-border not-last:border-e-(length:--glowyx-table-line,var(--glowyx-line,1px))",
    numeric && "text-end tabular-nums",
    pin && [pinClasses.both, pinClasses[pin]],
    truncate && "max-w-64",
  );
}

/** A box of its own for the text: a cell that clips would also clip the shadow at its edge. */
const cutText = (children: ReactNode) => (
  <span
    data-slot="table-cell-text"
    // A Truncate cuts by itself, and its focus ring needs the room.
    className="block overflow-x-clip text-ellipsis whitespace-nowrap has-[>[data-slot=truncate]]:overflow-visible"
  >
    {children}
  </span>
);

/** The sort of the TableHead around a TableSortButton. */
const SortContext = createContext<TableHeadOwnProps["sort"]>(undefined);

/** A header cell. Only the sorted column carries `sort`, which sets `aria-sort`. */
export const TableHead = forwardRef<HTMLElement, TableHeadProps>(function TableHead(
  { sort, numeric, pin, truncate, ...props },
  ref,
) {
  const look = useContext(LookContext);
  return (
    <SortContext.Provider value={sort}>
      {usePart(
        "th",
        "table-head",
        cn(
          "whitespace-nowrap text-start align-middle font-(number:--glowyx-table-head-weight,--theme(--font-weight-medium)) [:where(&)]:[font-size:var(--glowyx-table-head-text,revert-layer)] text-muted-foreground",
          headSizes[look.size],
          cellLook(look, { numeric, pin, truncate }),
        ),
        truncate ? { ...props, children: cutText(props.children) } : props,
        ref,
        { "aria-sort": sort, "data-pin": pin },
      )}
    </SortContext.Provider>
  );
});

export type TableCellProps = TableCellOwnProps & PartProps<"td">;

export const TableCell = forwardRef<HTMLElement, TableCellProps>(function TableCell(
  { numeric, pin, truncate, ...props },
  ref,
) {
  const look = useContext(LookContext);
  return usePart(
    "td",
    "table-cell",
    cn("align-middle", cellSizes[look.size], cellLook(look, { numeric, pin, truncate })),
    truncate ? { ...props, children: cutText(props.children) } : props,
    ref,
    { "data-pin": pin },
  );
});

const captionSizes: Record<Size, string> = { sm: "px-2 pb-2", md: "", lg: "px-4" };

export type TableCaptionProps = PartProps<"caption">;

export const TableCaption = forwardRef<HTMLElement, TableCaptionProps>(
  function TableCaption(props, ref) {
    const { size, card } = useContext(LookContext);
    return usePart(
      "caption",
      "table-caption",
      cn("px-3 pb-3 text-start font-medium", captionSizes[size], card && "pt-3"),
      props,
      ref,
      { id: useContext(CaptionContext) },
    );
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
    const { size } = useContext(LookContext);
    const Icon = sortIcons[sort ?? "none"];
    return usePart(
      "button",
      "table-sort-button",
      cn(
        "-mx-2 inline-flex h-8 cursor-(--glowyx-cursor-action,pointer) items-center gap-1.5 rounded-md px-2 font-medium focus-visible:outline-hidden transition-[color,background-color,box-shadow] duration-150 hover:bg-muted hover:text-foreground focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring disabled:cursor-(--glowyx-cursor-disabled,not-allowed) disabled:opacity-50 data-sort:text-foreground motion-reduce:transition-none [&>svg]:size-3.5 [&>svg]:shrink-0",
        // A little less than its row, so that its ring isn't cut.
        size === "sm" && "h-6.5",
      ),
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
