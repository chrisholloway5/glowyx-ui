"use client";

import {
  type FocusEvent,
  type ReactNode,
  type Ref,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { useAnnounce } from "../../hooks/use-announce.js";
import type { DataTableModel } from "../../hooks/use-data-table.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { useVirtualRows } from "../../hooks/use-virtual-rows.js";
import { observeSize } from "../../lib/observe-size.js";
import { findScroller, pageOf } from "../../lib/scroll-range.js";
import type { TableEntry, TableFeature, TablePlace } from "../../lib/table-model.js";
import { TableBody } from "./table.js";

/** What `handleRef` gives. */
export interface VirtualTableHandle {
  /** Scrolls to a row by its id, also to one that has never been drawn. Does nothing when no row has it. */
  scrollToRow: (
    id: string,
    options?: { align?: "start" | "center" | "end" | "nearest" | undefined },
  ) => void;
}

export interface UseVirtualTableOptions {
  /**
   * The height of a row that hasn't been drawn yet, in px. The nearer the truth, the steadier the
   * scrollbar. Default `40`, a row of size `md` with one line.
   */
  estimate?: number | undefined;
  /** Rows drawn above and below those in view. Default `8`. */
  overscan?: number | undefined;
  /** Called once when the last rows come near, to load more. */
  onEndReached?: (() => void) | undefined;
  /** Whether there are more to load. Default `false`. */
  hasMore?: boolean | undefined;
  /** More rows are on their way: three rows of grey bars stand at the end. Default `false`. */
  loadingMore?: boolean | undefined;
  /** Said aloud when more rows have come. Default "50 more rows, 250 in all". */
  addedLabel?: ((added: string, all: string) => string) | undefined;
  /** For the numbers in `addedLabel`. Default: the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** Gets the function that scrolls to a row. */
  handleRef?: Ref<VirtualTableHandle> | undefined;
}

/** So many rows are no work for anybody, and are all drawn. */
const FEW = 100;
/** Rows of grey bars while more load. */
const COMING = 3;

const byCount = (added: string, all: string) => `${added} more rows, ${all} in all`;

/** The lowest cell of the header in each column. One may reach down from a row above, beside a shared one. */
function headOfEach(header: HTMLTableSectionElement | null): HTMLTableCellElement[] {
  const rows = [...(header?.rows ?? [])];
  const grid = rows.map((): HTMLTableCellElement[] => []);
  rows.forEach((row, y) => {
    let x = 0;
    for (const cell of row.cells) {
      while (grid[y]?.[x]) x++;
      for (const line of grid.slice(y, y + cell.rowSpan)) {
        for (let i = 0; i < cell.colSpan; i++) line[x + i] = cell;
      }
    }
  });
  return grid.at(-1) ?? [];
}

/**
 * Keeps the columns as wide as the first rows made them. Else each row that scrolls into the page would
 * change them. Written past React, since nothing is drawn differently for it. In `col` elements, as a
 * browser asks only the first row of a header for widths, and in that one several columns may share a cell.
 */
function holdWidths(table: HTMLTableElement): () => void {
  // Not shown, as in a tab that isn't open.
  if (table.offsetWidth === 0) return () => {};
  const page = table.ownerDocument;
  const group = page.createElement("colgroup");
  for (const head of headOfEach(table.tHead)) {
    const col = page.createElement("col");
    col.style.width = `${head.getBoundingClientRect().width / head.colSpan}px`;
    group.append(col);
  }
  if (!group.hasChildNodes()) return () => {};
  table.insertBefore(group, table.tHead);
  table.style.tableLayout = "fixed";
  return () => {
    table.style.tableLayout = "";
    group.remove();
  };
}

/** An empty row in place of those that aren't drawn. */
const Space = ({ height }: { height: number }) => (
  // biome-ignore lint/a11y/noAriaHiddenOnFocusable: a row of a plain table never has the focus.
  <tr aria-hidden="true" data-slot="virtual-table-space">
    <td data-slot="virtual-table-space-cell" className="p-0" style={{ height }} />
  </tr>
);

interface VirtualBodyProps extends UseVirtualTableOptions {
  entries: readonly TableEntry<unknown>[];
  draw: (entry: TableEntry<unknown>, place?: TablePlace) => ReactNode;
  table: DataTableModel<unknown>;
}

/** The part of the rows that is in view, between two empty rows as high as the others. */
function VirtualBody({
  entries,
  draw,
  table,
  estimate = 40,
  overscan = 8,
  onEndReached,
  hasMore = false,
  loadingMore = false,
  addedLabel = byCount,
  locale: localeProp,
  handleRef,
}: VirtualBodyProps) {
  const body = useRef<HTMLTableSectionElement>(null);
  const scroller = useRef<HTMLElement | null>(null);
  const [byPage, setByPage] = useState(false);
  const count = entries.length;
  const all = count <= FEW;

  // What scrolls: the table's own box, one further out, or the page. Asked again for more rows, since a
  // few may have had room. It has to be known before the hook below looks for it.
  useIsomorphicLayoutEffect(() => {
    const element = body.current;
    if (!element) return;
    const found = findScroller(element, "y");
    const isPage = !found || found === pageOf(element);
    scroller.current = isPage ? null : (found as HTMLElement);
    setByPage(isPage);
  }, [all]);

  // The row with the focus stays, and with it its neighbours, so that Tab finds the next one there.
  const [focused, setFocused] = useState<string | null>(null);
  const at = focused === null ? -1 : entries.findIndex(({ key }) => key === focused);
  const { items, before, after, scrollToIndex, atEnd } = useVirtualRows({
    count,
    getKey: (index) => entries[index]?.key ?? index,
    estimate,
    scroller: byPage ? "page" : scroller,
    overscan: all ? Number.POSITIVE_INFINITY : overscan,
    initialCount: all ? Number.POSITIVE_INFINITY : undefined,
    keep: at < 0 ? [] : [at - 1, at, at + 1],
  });

  useImperativeHandle(
    handleRef,
    () => ({
      scrollToRow(id, options) {
        const index = entries.findIndex((entry) => entry.id === id);
        if (index >= 0) scrollToIndex(index, options);
      },
    }),
    [entries, scrollToIndex],
  );

  // ---- Another order or other rows begin at the top.

  const { sort, search, filters } = table.state;
  const query = useRef({ sort, search, filters });
  useIsomorphicLayoutEffect(() => {
    const last = query.current;
    query.current = { sort, search, filters };
    if (last.sort === sort && last.search === search && last.filters === filters) return;
    const element = body.current;
    if (!element || count === 0) return;
    // Nobody is taken down to the table who is still above it.
    const top = byPage ? 0 : (scroller.current?.getBoundingClientRect().top ?? 0);
    if (element.getBoundingClientRect().top < top) scrollToIndex(0, { align: "start" });
  }, [sort, search, filters, byPage, count, scrollToIndex]);

  // ---- The widths of the columns.

  const columns = table.visibleColumns;
  const { widths } = table.state;
  useIsomorphicLayoutEffect(() => {
    const element = body.current?.closest("table");
    const box = element?.parentElement;
    if (all || !element || !box) return;
    let release = holdWidths(element);
    let width = box.clientWidth;
    const stop = observeSize(box, () => {
      if (box.clientWidth === width) return;
      width = box.clientWidth;
      release();
      release = holdWidths(element);
    });
    return () => {
      stop();
      release();
    };
  }, [all, columns, widths]);

  // ---- More rows at the end.

  const asked = useRef(-1);
  const last = items.at(-1)?.index ?? -1;
  const isNear = all ? atEnd : last >= count - 1;
  const reach = useStableCallback(onEndReached);
  useEffect(() => {
    if (!isNear) asked.current = -1;
    // Once for each length: an answer that brings nothing isn't asked for again and again.
    if (!isNear || !hasMore || loadingMore || asked.current === count) return;
    // Not at once: when rows have come, the list has yet to see that its end is far away again.
    const timer = setTimeout(() => {
      asked.current = count;
      reach();
    });
    return () => clearTimeout(timer);
  }, [isNear, hasMore, loadingMore, count, reach]);

  const { announce, region } = useAnnounce();
  const locale = useFormatLocale(localeProp);
  const loaded = useRef<number | null>(null);
  useEffect(() => {
    if (loadingMore) loaded.current ??= count;
    else if (loaded.current !== null) {
      const added = count - loaded.current;
      loaded.current = null;
      const { format } = new Intl.NumberFormat(locale);
      if (added > 0) announce(addedLabel(format(added), format(count)));
    }
  });
  // A table has no place for it.
  const [root, setRoot] = useState<Element | null>(null);
  useEffect(() => setRoot(body.current?.closest("[data-slot=data-table]") ?? null), []);

  // ---- The rows.

  const drawn: ReactNode[] = [];
  for (const [i, { index, key, gap, measure }] of items.entries()) {
    const room = i === 0 ? before : gap;
    if (room > 0) drawn.push(<Space key={`space ${key}`} height={room} />);
    // Every second row of a body is striped. This way it is always the same ones.
    if (drawn.length % 2 !== index % 2) drawn.push(<Space key={`second ${key}`} height={0} />);
    const entry = entries[index];
    if (entry) drawn.push(draw(entry, { index, ref: measure }));
  }

  return (
    <>
      <TableBody
        ref={body}
        onFocus={(event: FocusEvent<HTMLElement>) => {
          const row = event.target.closest("tr[aria-rowindex]");
          const index = [...event.currentTarget.children]
            .filter((child) => child.hasAttribute("aria-rowindex"))
            .indexOf(row as Element);
          setFocused(entries[items[index]?.index ?? -1]?.key ?? null);
        }}
        onBlur={(event: FocusEvent<HTMLElement>) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setFocused(null);
        }}
      >
        {drawn}
        {after > 0 && <Space height={after} />}
        {loadingMore &&
          Array.from({ length: COMING }, (_, index) =>
            draw({ key: `coming ${index}`, kind: "loading" }, { index }),
          )}
      </TableBody>
      {root && createPortal(region, root)}
    </>
  );
}

/**
 * Lets a DataTable hold a hundred thousand rows: only those near the view are in the page, between two
 * empty rows. Put what it gives into `features`, let the table have all rows on one page with
 * `pageSize: "all"`, and give it a `maxHeight` or let the page scroll.
 */
export function useVirtualTable<Row>({
  estimate,
  overscan,
  onEndReached,
  hasMore = false,
  loadingMore,
  addedLabel,
  locale,
  handleRef,
}: UseVirtualTableOptions = {}): TableFeature<Row, DataTableModel<Row>> {
  return useMemo(
    () => ({
      id: "virtual-table",
      body: (entries, draw, table) => (
        <VirtualBody
          entries={entries}
          draw={draw as VirtualBodyProps["draw"]}
          table={table as unknown as DataTableModel<unknown>}
          estimate={estimate}
          overscan={overscan}
          onEndReached={onEndReached}
          hasMore={hasMore}
          loadingMore={loadingMore}
          addedLabel={addedLabel}
          locale={locale}
          handleRef={handleRef}
        />
      ),
      tableProps: ({ mode, rowCount }, entries) => ({
        // Of all rows and not of those in the page. -1 says that nobody knows.
        "aria-rowcount": hasMore
          ? ((mode === "server" ? rowCount : undefined) ?? -1)
          : entries.length,
      }),
    }),
    [estimate, overscan, onEndReached, hasMore, loadingMore, addedLabel, locale, handleRef],
  );
}
