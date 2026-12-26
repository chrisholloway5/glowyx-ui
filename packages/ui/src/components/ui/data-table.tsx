"use client";

import { mergePropsN } from "@base-ui/react/merge-props";
import { cn } from "cn";
import {
  type CSSProperties,
  cloneElement,
  createContext,
  type ForwardedRef,
  Fragment,
  forwardRef,
  type HTMLAttributes,
  isValidElement,
  type MouseEvent,
  memo,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  type TableHTMLAttributes,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import type { DataTableModel } from "../../hooks/use-data-table.js";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import type { PartProps } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { handFocusOn } from "../../lib/hand-focus-on.js";
import { rowFocus } from "../../lib/row-focus.js";
import { type TableHeaderCell, tableHeaderRows } from "../../lib/table-header-rows.js";
import {
  columnLabel,
  columnValue,
  type DataColumn,
  type DataValue,
  type TableCellContext,
  type TableEntry,
  type TableFeature,
  type TablePlace,
} from "../../lib/table-model.js";
import { Alert, AlertDescription } from "./alert.js";
import { AlertActions } from "./alert-actions.js";
import { Button } from "./button.js";
import { Checkbox } from "./checkbox.js";
import { LinkArea, LinkOverlay } from "./link-overlay.js";
import { RadioGroup, RadioGroupItem } from "./radio-group.js";
import { Skeleton } from "./skeleton.js";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  type TableOwnProps,
  TableRow,
  type TableRowOwnProps,
  type TableRowProps,
  TableSortButton,
} from "./table.js";

/** The words of a DataTable. Numbers come as text, written for the reader's language. */
export interface DataTableLabels {
  /** The name of the checkbox in the header. Default "Select all rows on this page". */
  selectPage: string;
  /** The name of a row's checkbox or radio button: "Select INV-1042". */
  selectRow: (row: string) => string;
  /** The name of the column of checkboxes when it has none in its header. Default "Select". */
  select: string;
  /** The name of the column with `rowActions`. Default "Actions". */
  actions: string;
  /** Said aloud after a sort: "Sorted by Amount, descending, then by Date, ascending". */
  sorted: (columns: readonly { column: string; direction: "ascending" | "descending" }[]) => string;
  /** Said aloud when the table is sorted by nothing. Default "Not sorted". */
  unsorted: string;
  /** Said aloud after a search: "12 of 340 rows match". `total` is only there when it is known. */
  matching: (count: string, total: string | undefined) => string;
  /** There are no rows at all. Default "Nothing here yet". */
  empty: string;
  /** There are rows, but the search or a filter hides them all. Default "Nothing matches". */
  noMatches: string;
  /** The button that takes the search and the filters away. Default "Clear filters". */
  clear: string;
  /** The button that calls `onRetry`. Default "Try again". */
  retry: string;
  /** Said aloud while the first rows are on their way. Default "Loading". */
  loading: string;
  /** What a column without a `cell` writes for `true`. Default "Yes". */
  yes: string;
  /** And for `false`. Default "No". */
  no: string;
}

const directions = { ascending: "ascending", descending: "descending" };
const defaultLabels: DataTableLabels = {
  selectPage: "Select all rows on this page",
  selectRow: (row) => `Select ${row}`,
  select: "Select",
  actions: "Actions",
  sorted: (columns) =>
    `Sorted by ${columns.map(({ column, direction }) => `${column}, ${directions[direction]}`).join(", then by ")}`,
  unsorted: "Not sorted",
  matching: (count, total) =>
    total
      ? `${count} of ${total} rows match`
      : count === "1"
        ? "1 row matches"
        : `${count} rows match`,
  empty: "Nothing here yet",
  noMatches: "Nothing matches",
  clear: "Clear filters",
  retry: "Try again",
  loading: "Loading",
  yes: "Yes",
  no: "No",
};

type Side = "start" | "end";
type RenderLink = (link: { href: string }) => ReactElement;

export interface DataTableOwnProps<Row> extends TableOwnProps {
  /** What `useDataTable` gives. */
  table: DataTableModel<Row>;
  /** Names the table for screen readers. Needed when there is no `caption`. */
  label?: string | undefined;
  /** A line above the table that names it for everybody. */
  caption?: ReactNode | undefined;
  /** Additions, each made by a hook of its own, such as `useVirtualTable`. */
  features?: readonly TableFeature<Row, DataTableModel<Row>>[] | undefined;
  /** What stands in place of the rows when there are none at all: a text, or an EmptyState. */
  empty?: ReactNode | undefined;
  /** The same when the search or a filter hides them all. A text gets a button that clears both. */
  noMatches?: ReactNode | undefined;
  /**
   * New rows are on their way. The old ones stay, dimmed. Without any there are grey bars. Default
   * `false`.
   */
  loading?: boolean | undefined;
  /** How many rows of grey bars stand there until the first ones come. Default `5`. */
  loadingRows?: number | undefined;
  /** What went wrong, in a sentence. It stands above the rows that are there. */
  error?: ReactNode | undefined;
  /** Adds a button to the error that tries again. */
  onRetry?: (() => void) | undefined;
  /** Where a row leads. The cell that names the row holds the link, and the whole row opens it. */
  rowHref?: ((row: Row) => string | undefined) | undefined;
  /** Draws those links with your router's own: `({ href }) => <Link href={href} />`. */
  renderLink?: RenderLink | undefined;
  /**
   * Called when a row is pressed, but not on a link, a button or a field in it. The cell that names the
   * row becomes a button, for the keyboard. With `rowHref` it isn't called.
   */
  onRowAction?: ((row: Row, event: MouseEvent<HTMLElement>) => void) | undefined;
  /** Marks a row that needs a look. Say why in one of its cells, too. */
  rowTone?: ((row: Row) => TableRowOwnProps["tone"]) | undefined;
  /** What stands at the end of each row, such as a menu. */
  rowActions?: ((row: Row) => ReactNode) | undefined;
  /** The words, for another language. */
  labels?: Partial<DataTableLabels> | undefined;
  /** For numbers and days. Default: the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
  /**
   * For a table drawn by hand: a `DataTableHeader`, a `DataTableBody` and a `DataTableFooter`, or parts
   * of your own. Default: all three.
   */
  children?: ReactNode | undefined;
}

export type DataTableProps<Row = unknown> = DataTableOwnProps<Row> &
  ({ label: string } | { caption: ReactNode }) &
  Omit<PartProps<"div">, keyof DataTableOwnProps<Row> | "render">;

// ---- What the parts take from the table.

type Feature = TableFeature<unknown, DataTableModel<unknown>>;

/** What a row is drawn from beside its own values. A row draws again when one of these is another one. */
interface View {
  columns: readonly DataColumn<unknown>[];
  /** The column that names a row. */
  naming: DataColumn<unknown> | undefined;
  features: readonly Feature[];
  /** The ids of those that stay at a side while the others scroll. */
  starts: readonly string[];
  ends: readonly string[];
  select: "none" | "single" | "multiple";
  selectRow: DataTableLabels["selectRow"];
  write: (value: DataValue) => string | null;
  rowActions: ((row: unknown) => ReactNode) | undefined;
  renderLink: RenderLink | undefined;
  hasAction: boolean;
  act: (row: unknown, event: MouseEvent<HTMLElement>) => void;
  tick: (id: string, selected: boolean, event: Event) => void;
  /** Whether a cell has read the table, and not only its own row. */
  reads: { table: boolean };
}

interface Whole {
  table: DataTableModel<unknown>;
  view: View;
  words: DataTableLabels;
  entries: readonly TableEntry<unknown>[];
  /** How many rows the header has. */
  headRows: number;
  /** The cells of each of them, those that several columns share among them. */
  heads: TableHeaderCell<unknown>[][];
  isLoading: boolean;
  loadingRows: number;
  /** What stands in place of the rows. */
  message: ReactNode;
  rowHref: ((row: unknown) => string | undefined) | undefined;
  rowTone: ((row: unknown) => TableRowOwnProps["tone"]) | undefined;
  /** Whether a feature leaves entries out of the page. */
  isPartial: boolean;
}

/** The light below the header: a gradient of 40% goes from one end to the other. */
const lightFrames =
  "@keyframes glowyx-data-table{from{background-position:-70% 0}to{background-position:170% 0}}";

const WholeContext = createContext<Whole | null>(null);
function useWhole(part: string): Whole {
  const whole = useContext(WholeContext);
  if (!whole) throw new Error(`${part} must be inside DataTable.`);
  return whole;
}

const sameMembers = (a: readonly unknown[], b: readonly unknown[]) =>
  a.length === b.length && a.every((each, i) => Object.is(each, b[i]));

/** Whether two objects have the same members. Lists in them are compared by theirs. */
function sameParts(a: object | undefined, b: object | undefined): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  const names = Object.keys(a);
  return (
    names.length === Object.keys(b).length &&
    names.every((name) => {
      const [one, other] = [a[name as never] as unknown, b[name as never] as unknown];
      return Array.isArray(one) && Array.isArray(other)
        ? sameMembers(one, other)
        : Object.is(one, other);
    })
  );
}

/** The table keeps so many columns in place at a side. */
const PINS = 4;

/** At which side a column stays. */
const pinOf = ({ starts, ends }: View, column: string): Side | undefined =>
  starts.includes(column) ? "start" : ends.includes(column) ? "end" : undefined;
/** The checkboxes and the actions stay with the columns beside them. */
const pinAt = (view: View, side: Side): Side | undefined =>
  view[side === "start" ? "starts" : "ends"].length > 0 ? side : undefined;

/**
 * CSS finds where a pinned cell stops by counting those beside it. In a header of several rows some of
 * them stand in the row above, or are as wide as two. So this leads the count on to the right place.
 */
function pinnedPlace(
  view: View,
  cells: readonly TableHeaderCell<unknown>[],
  cell: TableHeaderCell<unknown>,
  isTop: boolean,
): CSSProperties | undefined {
  const { pin, at, colSpan } = cell;
  if (!pin) return undefined;
  const isStart = pin === "start";
  // The checkboxes and the actions stand in the first row only.
  const ahead = Number(isStart ? view.select !== "none" : !!view.rowActions);
  const index = cells.indexOf(cell);
  const beside = isStart ? cells.slice(0, index) : cells.slice(index + 1);
  const counted = beside.filter((each) => each.pin === pin).length + (isTop ? ahead : 0);
  const first = ahead + (isStart ? at : view.columns.length - at - colSpan);
  const place: Record<string, string> = {};
  for (const [name, to] of [
    ["", first],
    ["-edge", first + colSpan - 1],
  ] as const) {
    const variable = `--glowyx-table-${pin}${name}`;
    // One that led to itself would be nothing at all.
    if (to !== counted)
      place[`${variable}-${counted}`] = `var(${variable}-${Math.min(to, PINS - 1)})`;
  }
  return place as CSSProperties;
}

/** How a cell of the column is drawn, whatever is in it. */
const cellProps = (view: View, { id, align, minWidth, maxWidth }: DataColumn<unknown>) => ({
  numeric: align === "end",
  pin: pinOf(view, id),
  className: cn(align === "center" && "text-center", maxWidth !== undefined && "wrap-break-word"),
  style: { minWidth, maxWidth } satisfies CSSProperties,
});

/** As wide as what is in it. */
const narrow = "w-px";
/** The least that a finger finds, round a checkbox of 16px. */
const reach =
  "relative after:absolute after:-inset-2.5 after:content-[''] forced-colors:after:hidden";

// ---- The rows.

/** What a press in a row is meant for, and not for the row. */
const pressable =
  "a,button,input,select,textarea,label,summary,[role=button],[role=checkbox],[role=radio],[role=switch],[tabindex],[contenteditable],[data-select]";

/** With Shift the browser would mark the text between two presses. The focus still comes. */
function keepText(event: MouseEvent<HTMLElement>, control: HTMLElement | null) {
  if (!event.shiftKey) return;
  event.preventDefault();
  control?.focus();
}

function isForRow(event: MouseEvent<HTMLElement>): boolean {
  const { currentTarget: row, detail } = event;
  const target = event.target as Element;
  // What is portalled out of the row, such as a menu, isn't in it, though its events come by here.
  if (event.defaultPrevented || target.closest("tr") !== row) return false;
  const stop = target.closest(pressable);
  if (stop && stop !== row && row.contains(stop)) return false;
  // Somebody has marked a text in it, to copy it.
  const selection = detail > 0 && row.ownerDocument.getSelection();
  return !(selection && !selection.isCollapsed && row.contains(selection.anchorNode));
}

/** Opens the row's link from a cell that lies above it, as one that stays in place while others scroll. */
function openLink(event: MouseEvent<HTMLElement>) {
  if (!isForRow(event)) return;
  const { ctrlKey, metaKey, shiftKey, altKey } = event;
  event.currentTarget.querySelector("[data-slot=link-overlay]")?.dispatchEvent(
    new window.MouseEvent("click", {
      bubbles: true,
      cancelable: true,
      ctrlKey,
      metaKey,
      shiftKey,
      altKey,
    }),
  );
}

interface DrawnRowProps {
  table: DataTableModel<unknown>;
  view: View;
  entry: TableEntry<unknown>;
  isSelected: boolean;
  isLocked: boolean;
  tone: TableRowOwnProps["tone"];
  href: string | undefined;
  /** Cells in place of the columns'. */
  cells?: ReactNode | undefined;
  attributes: object;
  forwardedRef?: ForwardedRef<HTMLElement> | undefined;
}

const DrawnRow = memo(
  function DrawnRow({
    table,
    view,
    entry,
    isSelected,
    isLocked,
    tone,
    href,
    cells,
    attributes,
    forwardedRef,
  }: DrawnRowProps) {
    const { columns, naming, features, select, rowActions, hasAction } = view;
    const { row, key, id = key } = entry;
    const name = (naming && view.write(columnValue(naming, row))) || id;
    const isLink = href !== undefined;
    /** Whether the link's surface is its cell alone, which stays while the others scroll. */
    const isHeld = naming !== undefined && pinOf(view, naming.id) !== undefined;

    // A bar at its start, as a row with a tone has one. The tone's stays when it has both.
    const bar =
      isSelected &&
      (tone ?? "default") === "default" &&
      "[:where(&)>:where(:first-child)]:relative [&>:first-child]:before:absolute [&>:first-child]:before:inset-y-0 [&>:first-child]:before:start-0 [&>:first-child]:before:border-primary [&>:first-child]:before:border-s-2 [&>:first-child]:before:content-['']";

    const drawCell = (column: DataColumn<unknown>) => {
      const context: TableCellContext<unknown> = {
        id,
        column,
        value: columnValue(column, row),
        get table() {
          // From here on a change anywhere in the table draws the rows again.
          view.reads.table = true;
          return table;
        },
      };
      let content: ReactNode = column.cell?.(row, context);
      if (!column.cell) {
        const text = view.write(context.value);
        // By itself: among Arabic the parts of "24 Dec 2026" would change their places.
        content = text === null ? null : <bdi suppressHydrationWarning>{text}</bdi>;
      }
      if (column === naming && isLink) {
        content = (
          <LinkOverlay href={href} render={view.renderLink?.({ href })}>
            {content ?? id}
          </LinkOverlay>
        );
      } else if (column === naming && hasAction) {
        content = (
          <button
            type="button"
            data-slot="data-table-row-button"
            className="cursor-(--glowyx-cursor-action,pointer) rounded-sm text-start font-[inherit] focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
            onClick={(event) => view.act(row, event)}
          >
            {content ?? id}
          </button>
        );
      }
      for (const { cell } of features) if (cell) content = cell(row, context, content);
      const { numeric, pin, ...own } = cellProps(view, column);
      const isHeader = column === naming && column.rowHeader === true;
      return (
        <TableCell
          key={column.id}
          numeric={numeric}
          pin={pin}
          render={isHeader ? <th scope="row" /> : undefined}
          {...mergePropsN<"td">([
            {
              ...own,
              className: cn(
                own.className,
                isHeader && "font-medium",
                isHeader && !numeric && !own.className && "text-start",
                // The link's surface goes by the row, which a cell with a place of its own would end.
                isLink && column === naming && !pin && "static",
              ),
            },
            ...features.map((feature) => feature.cellProps?.(row, context) as object | undefined),
          ])}
        >
          {content}
        </TableCell>
      );
    };

    const drawn = (
      <TableRow
        ref={forwardedRef}
        tone={tone}
        data-selected={isSelected}
        {...mergePropsN<"tr">([
          {
            onClick: isLink
              ? openLink
              : hasAction
                ? (event: MouseEvent<HTMLElement>) => {
                    if (isForRow(event)) view.act(row, event);
                  }
                : undefined,
            className: cn(
              "transition-colors duration-150 motion-reduce:transition-none",
              // A selected row and one with a tone keep their fill.
              !isSelected &&
                (tone ?? "default") === "default" &&
                "hover:bg-(--glowyx-table-fill) hover:[--glowyx-table-fill:--theme(--color-muted/50%)]",
              bar,
              (isLink || hasAction) && "cursor-(--glowyx-cursor-action,pointer)",
            ),
          },
          ...features.map((feature) => feature.rowProps?.(entry, table) as object | undefined),
          attributes,
        ])}
      >
        {cells ?? (
          <>
            {select !== "none" && (
              <TableCell
                data-select=""
                className={cn(narrow, "cursor-default")}
                pin={pinAt(view, "start")}
                onMouseDown={(event) =>
                  keepText(event, event.currentTarget.querySelector("[role=checkbox]"))
                }
              >
                {select === "single" ? (
                  <RadioGroupItem
                    aria-label={view.selectRow(name)}
                    value={id}
                    disabled={isLocked}
                    className={reach}
                  />
                ) : (
                  <Checkbox
                    aria-label={view.selectRow(name)}
                    checked={isSelected}
                    disabled={isLocked}
                    onCheckedChange={(checked, { event }) => view.tick(id, checked, event)}
                    className={reach}
                    suppressHydrationWarning
                  />
                )}
              </TableCell>
            )}
            {columns.map(drawCell)}
            {rowActions && (
              <TableCell className={cn(narrow, "whitespace-nowrap")} pin={pinAt(view, "end")}>
                <div data-slot="data-table-row-actions" className="-my-1 flex justify-end gap-1">
                  {rowActions(row)}
                </div>
              </TableCell>
            )}
          </>
        )}
      </TableRow>
    );
    return isLink ? (
      <LinkArea
        data-slot="table-row"
        render={drawn}
        className={cn(
          "has-[[data-slot=link-overlay]:focus-visible]:-outline-offset-3",
          // An older Safari takes a row for the box that the link's surface fills only when it is moved.
          !isHeld && "transform-[translate(0)]",
        )}
        data-hands-on={isHeld ? "" : undefined}
      />
    ) : (
      drawn
    );
  },
  (a, b) => {
    // Features and cells that look at the whole table follow each of its changes.
    const looks =
      b.view.reads.table ||
      b.view.features.some(({ rowProps, cellProps, cell }) => rowProps || cellProps || cell);
    return (
      a.entry.row === b.entry.row &&
      a.entry.key === b.entry.key &&
      a.entry.depth === b.entry.depth &&
      a.isSelected === b.isSelected &&
      a.isLocked === b.isLocked &&
      a.tone === b.tone &&
      a.href === b.href &&
      a.cells === b.cells &&
      a.forwardedRef === b.forwardedRef &&
      (!looks || a.table === b.table) &&
      sameParts(a.view, b.view) &&
      sameParts(a.attributes, b.attributes)
    );
  },
);

export interface DataTableRowOwnProps<Row> {
  /** What DataTableBody gives to its function. */
  entry: TableEntry<Row>;
  /** Cells of your own, in place of the columns'. */
  children?: ReactNode | undefined;
}

export type DataTableRowProps<Row = unknown> = DataTableRowOwnProps<Row> &
  Omit<TableRowProps, keyof DataTableRowOwnProps<Row> | "render">;

const OneRow = forwardRef<HTMLElement, DataTableRowProps>(function DataTableRow(
  { entry, children, tone, ...attributes },
  ref,
) {
  const { table, view, rowHref, rowTone } = useWhole("DataTableRow");
  const { row } = entry;
  return (
    <DrawnRow
      table={table}
      view={view}
      entry={entry}
      isSelected={table.isSelected(row)}
      isLocked={view.select !== "none" && !table.isRowSelectable(row)}
      tone={tone ?? rowTone?.(row)}
      href={rowHref?.(row)}
      cells={children}
      attributes={attributes}
      forwardedRef={ref}
    />
  );
});

/** One row, drawn from the columns or with cells of your own. Its other props go to the `tr`. */
export const DataTableRow = OneRow as unknown as <Row>(
  props: DataTableRowProps<Row> & RefAttributes<HTMLElement>,
) => ReactElement;

/** A row of grey bars, as high as one with a line of text. */
function LoadingRow({ index }: { index: number }) {
  const { view } = useWhole("DataTable");
  return (
    <TableRow aria-hidden="true" data-loading="">
      {view.select !== "none" && (
        <TableCell className={narrow} pin={pinAt(view, "start")}>
          <Skeleton className="size-4" />
        </TableCell>
      )}
      {view.columns.map((column, at) => (
        <TableCell key={column.id} {...cellProps(view, column)}>
          <div data-slot="data-table-loading-line" className="flex h-lh items-center">
            <Skeleton
              className={cn("h-3.5", column.align === "end" && "ms-auto")}
              // Different from row to row, and the same on a server.
              style={{ width: `${45 + ((index * 17 + at * 29) % 40)}%`, minWidth: "2rem" }}
            />
          </div>
        </TableCell>
      ))}
      {view.rowActions && (
        <TableCell className={narrow} pin={pinAt(view, "end")}>
          <Skeleton className="size-4" />
        </TableCell>
      )}
    </TableRow>
  );
}

export interface DataTableBodyOwnProps<Row> {
  /**
   * Draws an entry as a `tr`: a row of data, or what a feature has put between them, which `kind` tells.
   * `undefined` leaves it to the table. Default: a DataTableRow for each row.
   */
  children?: ((entry: TableEntry<Row>) => ReactNode) | undefined;
}

export type DataTableBodyProps<Row = unknown> = DataTableBodyOwnProps<Row> &
  Omit<PartProps<"tbody">, "children">;

const Body = forwardRef<HTMLElement, DataTableBodyProps>(function DataTableBody(
  { children, ...props },
  ref,
) {
  const { table, view, entries, headRows, loadingRows, message, isPartial } =
    useWhole("DataTableBody");
  const { features } = view;

  const draw = (entry: TableEntry<unknown>, place?: TablePlace) => {
    if (entry.kind === "loading") return <LoadingRow key={entry.key} index={place?.index ?? 0} />;
    const attributes = {
      // The header's rows are counted, too.
      "aria-rowindex": place && isPartial ? headRows + place.index + 1 : undefined,
    };
    let drawn = children?.(entry);
    for (const feature of features) drawn ??= feature.entry?.(entry, table);
    drawn ??= <OneRow entry={entry} ref={place?.ref} {...attributes} />;
    return (
      <Fragment key={entry.key}>
        {place && isValidElement<{ ref?: unknown }>(drawn) && drawn.type !== OneRow
          ? cloneElement(drawn, { ref: place.ref, ...attributes })
          : drawn}
      </Fragment>
    );
  };

  if (message !== undefined) {
    const columns =
      view.columns.length + Number(view.select !== "none") + Number(!!view.rowActions);
    return (
      <TableBody ref={ref} {...props}>
        <TableRow>
          <TableCell colSpan={columns} className="p-0">
            {/* As wide as what can be seen of the table, which may be much wider. */}
            <div data-slot="data-table-message" className="sticky start-0 w-[100cqi]">
              {message}
            </div>
          </TableCell>
        </TableRow>
      </TableBody>
    );
  }
  if (entries.length === 0) {
    return (
      <TableBody ref={ref} {...props}>
        {Array.from({ length: loadingRows }, (_, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: they are all alike, and none ever moves.
          <LoadingRow key={index} index={index} />
        ))}
      </TableBody>
    );
  }
  const feature = features.find(({ body }) => body);
  if (feature?.body) return feature.body(entries, draw, table);
  return (
    <TableBody ref={ref} {...props}>
      {entries.map((entry) => draw(entry))}
    </TableBody>
  );
});

/** The rows, or what stands in their place. */
export const DataTableBody = Body as unknown as <Row>(
  props: DataTableBodyProps<Row> & RefAttributes<HTMLElement>,
) => ReactElement;

// ---- The header.

/** What stands in a header. One that is a picture has its plain name beside it for screen readers. */
function title(column: DataColumn<unknown>): ReactNode {
  const { header, label } = column;
  if (!label || header === label || typeof header === "string") return header;
  return (
    <>
      <span aria-hidden="true" data-slot="data-table-title">
        {header}
      </span>
      <span data-slot="data-table-title-text" className="sr-only">
        {label}
      </span>
    </>
  );
}

interface HeadProps {
  column: DataColumn<unknown>;
  rowSpan: number;
  place: CSSProperties | undefined;
}

function Head({ column, rowSpan, place }: HeadProps) {
  const { table, view, words } = useWhole("DataTableHeader");
  const { sort, widths } = table.state;
  const nameId = useId();
  const at = sort.findIndex((each) => each.column === column.id);
  const direction = sort[at]?.direction;
  const { numeric, pin, className, style } = cellProps(view, column);
  // A screen reader hears that a column is sorted from one alone. The others have a sentence.
  const isLater = at > 0;
  const extras = view.features.flatMap(({ id, head }) => {
    const extra = head?.(column, table);
    return extra === undefined || extra === null || extra === false
      ? []
      : [<Fragment key={id}>{extra}</Fragment>];
  });
  const name = (
    <span id={extras.length ? nameId : undefined} data-slot="data-table-name">
      {title(column)}
    </span>
  );
  const width = widths[column.id] ?? column.width;
  const content = column.sortable ? (
    <TableSortButton
      aria-describedby={isLater ? `${nameId}-sorted` : undefined}
      onMouseDown={(event) => keepText(event, event.currentTarget)}
      onClick={(event) => table.toggleSort(column.id, { add: event.shiftKey })}
      className={cn(
        // Where nothing hovers, as on a phone, the arrow is always there.
        "[@media(hover:hover)]:[&:not([data-sort],:hover,:focus-visible)>svg]:opacity-0",
        // The arrow takes no room between the figures and the edge that they stand at.
        numeric && "flex-row-reverse",
      )}
    >
      {name}
      {sort.length > 1 && at >= 0 && (
        <span aria-hidden="true" data-slot="data-table-sort-place" className="text-xs tabular-nums">
          {at + 1}
        </span>
      )}
    </TableSortButton>
  ) : (
    name
  );
  return (
    <TableHead
      scope="col"
      rowSpan={rowSpan}
      sort={direction}
      numeric={numeric}
      pin={pin}
      data-column={column.id}
      {...mergePropsN<"th">([
        {
          className,
          style: { ...style, ...(width !== undefined && { width }), ...place },
          // Else each cell would be read with the names of the buttons in its header before it.
          "aria-labelledby": extras.length ? nameId : undefined,
          // Only one column may say that it is sorted. The others show their arrow and a number.
          ...(isLater && { "aria-sort": undefined }),
        },
        ...view.features.map((feature) => feature.headProps?.(column, table) as object | undefined),
      ])}
    >
      {extras.length ? (
        <div
          data-slot="data-table-head"
          className={cn("flex items-center gap-1", numeric && "justify-end")}
        >
          {content}
          {extras}
        </div>
      ) : (
        content
      )}
      {isLater && (
        <span id={`${nameId}-sorted`} hidden data-slot="data-table-sorted">
          {words.sorted(sortedBy(table))}
        </span>
      )}
    </TableHead>
  );
}

export type DataTableHeaderProps = Omit<PartProps<"thead">, "children">;

/** The columns' names, with a button for each that can be sorted, and the checkbox for the page. */
export const DataTableHeader = forwardRef<HTMLElement, DataTableHeaderProps>(
  function DataTableHeader({ className, ...props }, ref) {
    const { table, view, words, heads, isLoading, entries, isPartial } =
      useWhole("DataTableHeader");
    return (
      <TableHeader
        ref={ref}
        {...props}
        className={cn(
          // A light that goes along below the header. A header that stays has a place of its own already.
          // Its box is always there: one that comes makes a browser give the line below the header to it,
          // and all rows move by a pixel in Safari. Sticky with no edge stays where it is, as relative does,
          // which Safari doesn't know on a header.
          // Nor may Safari take it for the place that people read: they would go down with each new row.
          "[:where(&)]:sticky [overflow-anchor:none] after:pointer-events-none after:absolute after:inset-x-0 after:-bottom-px after:z-1 after:h-0.5 after:content-['']",
          isLoading &&
            entries.length > 0 && [
              "after:bg-size-[40%_100%] after:bg-linear-to-r after:from-transparent after:via-primary after:to-transparent after:bg-no-repeat",
              "after:animate-[glowyx-data-table_1.2s_ease-in-out_infinite] motion-reduce:after:animate-none motion-reduce:after:bg-size-[100%_100%] motion-reduce:after:opacity-60",
              "forced-colors:after:bg-[Highlight]",
            ],
          className,
        )}
      >
        {heads.map((cells, level) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: the level is what tells them apart.
          <TableRow key={level} aria-rowindex={isPartial ? level + 1 : undefined}>
            {level === 0 && view.select !== "none" && (
              <TableHead
                scope="col"
                rowSpan={heads.length}
                className={narrow}
                pin={pinAt(view, "start")}
              >
                {view.select === "multiple" ? (
                  <Checkbox
                    aria-label={words.selectPage}
                    checked={table.pageSelection === "all"}
                    indeterminate={table.pageSelection === "some"}
                    disabled={!table.pageRows.some(table.isRowSelectable)}
                    onCheckedChange={() => table.togglePage(table.pageSelection !== "all")}
                    className={reach}
                  />
                ) : (
                  <span data-slot="data-table-title-text" className="sr-only">
                    {words.select}
                  </span>
                )}
              </TableHead>
            )}
            {cells.map((cell) => {
              const { column, isGroup, at, colSpan, rowSpan, pin } = cell;
              const place =
                heads.length > 1 ? pinnedPlace(view, cells, cell, level === 0) : undefined;
              if (!isGroup) {
                return <Head key={column.id} column={column} rowSpan={rowSpan} place={place} />;
              }
              return (
                <TableHead
                  key={`${column.id} ${at}`}
                  scope="colgroup"
                  colSpan={colSpan}
                  pin={pin}
                  style={place}
                  className={cn(column.align === "center" && "text-center")}
                >
                  {title(column)}
                </TableHead>
              );
            })}
            {level === 0 && view.rowActions && (
              <TableHead
                scope="col"
                rowSpan={heads.length}
                className={narrow}
                pin={pinAt(view, "end")}
              >
                <span data-slot="data-table-title-text" className="sr-only">
                  {words.actions}
                </span>
              </TableHead>
            )}
          </TableRow>
        ))}
      </TableHeader>
    );
  },
);

// ---- The footer.

export type DataTableFooterProps = Omit<PartProps<"tfoot">, "children">;

/** What the columns' `footer` say, such as sums. It isn't drawn while no column has one, or no row is there. */
export const DataTableFooter = forwardRef<HTMLElement, DataTableFooterProps>(
  function DataTableFooter(props, ref) {
    const { table, view, entries } = useWhole("DataTableFooter");
    if (entries.length === 0 || !view.columns.some(({ footer }) => footer !== undefined)) {
      return null;
    }
    return (
      <TableFooter ref={ref} {...props}>
        <TableRow>
          {view.select !== "none" && <TableCell pin={pinAt(view, "start")} />}
          {view.columns.map((column) => {
            const { footer } = column;
            const { className, ...own } = cellProps(view, column);
            const isName = column === view.naming && footer !== undefined;
            return (
              <TableCell
                key={column.id}
                {...own}
                render={isName ? <th scope="row" /> : undefined}
                className={cn(className, isName && !own.numeric && !className && "text-start")}
              >
                {typeof footer === "function" ? footer(table.matchingRows) : footer}
              </TableCell>
            );
          })}
          {view.rowActions && <TableCell pin={pinAt(view, "end")} />}
        </TableRow>
      </TableFooter>
    );
  },
);

// ---- The table.

/** A sentence in place of the rows, with a button that leads out. */
function Message({ children, action }: { children: ReactNode; action?: ReactNode }) {
  // What people have made for the place, such as an EmptyState, has its own look.
  if (typeof children !== "string" && typeof children !== "number") return children;
  return (
    <div
      data-slot="data-table-empty"
      className="flex min-h-32 flex-col items-center justify-center gap-3 px-4 py-8 text-center text-muted-foreground"
    >
      <p data-slot="data-table-empty-text">{children}</p>
      {action}
    </div>
  );
}

/** A button that goes with the message it stands in. The focus goes on from there. */
function LastButton({ children, onPress }: { children: ReactNode; onPress: () => void }) {
  const box = useRef<HTMLSpanElement>(null);
  useIsomorphicLayoutEffect(() => {
    const element = box.current;
    return () => {
      if (element) handFocusOn(element);
    };
  }, []);
  return (
    <span ref={box} data-slot="data-table-button" className="contents">
      <Button variant="outline" size="sm" onClick={onPress}>
        {children}
      </Button>
    </span>
  );
}

/** Says a new order, and how many rows a search leaves, once they are there. */
function useNews(
  table: DataTableModel<unknown>,
  words: DataTableLabels,
  count: (value: number) => string,
  { isLoading, isFirst }: { isLoading: boolean; isFirst: boolean },
): { say: () => void; region: ReactNode } {
  const { announce, region } = useAnnounce();
  const { sort, search } = table.state;
  const told = useRef({ sort, search });
  /** The rows there were when somebody searched. A server hasn't answered while they are the same. */
  const asked = useRef<readonly unknown[] | null>(null);

  useEffect(() => {
    if (isFirst) announce(words.loading);
  }, [isFirst, announce, words.loading]);

  useEffect(() => {
    const before = told.current;
    told.current = { sort, search };
    if (before.search !== search) asked.current = table.rows;
    const isServer = table.mode === "server";
    const { rowCount } = table;
    if (asked.current && !isLoading && !(isServer && asked.current === table.rows)) {
      asked.current = null;
      if (rowCount === undefined) return;
      const total = isServer || rowCount === table.rows.length ? undefined : table.rows.length;
      return announce(words.matching(count(rowCount), total === undefined ? total : count(total)));
    }
    if (before.sort === sort) return;
    announce(sort.length === 0 ? words.unsorted : words.sorted(sortedBy(table)));
  });
  const say = useStableCallback(() => {
    asked.current = table.rows;
  });
  return { say, region };
}

/** The plain names of all columns, by their ids. */
function columnNames(columns: readonly DataColumn<unknown>[]): Map<string, string> {
  return new Map(
    columns.flatMap((column) => [
      [column.id, columnLabel(column)] as const,
      ...(column.columns ? columnNames(column.columns) : []),
    ]),
  );
}

/** What the table is sorted by, for a sentence. */
function sortedBy({ state, columns }: DataTableModel<unknown>) {
  const names = columnNames(columns);
  return state.sort.map(({ column, direction }) => ({
    column: names.get(column) ?? column,
    direction,
  }));
}

const Root = forwardRef<HTMLDivElement, DataTableProps>(function DataTable(
  {
    table,
    label,
    caption,
    features = [],
    empty,
    noMatches,
    loading = false,
    loadingRows = 5,
    error,
    onRetry,
    rowHref = features.find((feature) => feature.rowHref)?.rowHref,
    renderLink,
    onRowAction = features.find((feature) => feature.rowAction)?.rowAction,
    rowTone,
    rowActions,
    labels,
    locale,
    size,
    lines,
    stripes,
    surface,
    stickyHeader,
    maxHeight,
    containerClassName,
    className,
    children,
    "aria-labelledby": labelledBy,
    "aria-describedby": describedBy,
    ...props
  },
  ref,
) {
  const words = { ...defaultLabels, ...labels };
  const root = useRef<HTMLDivElement>(null);
  const [focus] = useState(rowFocus);
  useIsomorphicLayoutEffect(() => {
    if (root.current) focus.settle(root.current);
  });
  const { yes, no } = words;
  const hydrated = useHydrated();
  // A server doesn't know the reader's language and time zone, so both begin with the same ones.
  const { write, count } = useMemo(() => {
    const language = locale ?? (hydrated ? undefined : "en-US");
    const numbers = new Intl.NumberFormat(language, {
      // It may be a year or an order's number. An amount has a `cell` of its own.
      useGrouping: false,
      maximumFractionDigits: 20,
    });
    const days = new Intl.DateTimeFormat(language, {
      dateStyle: "medium",
      timeZone: hydrated ? undefined : "UTC",
    });
    const counts = new Intl.NumberFormat(language);
    return {
      count: (value: number) => counts.format(value),
      write: (value: DataValue): string | null => {
        if (value === null || value === undefined) return null;
        if (typeof value === "number") return numbers.format(value);
        if (typeof value === "boolean") return value ? yes : no;
        return value instanceof Date ? days.format(value) : value;
      },
    };
  }, [locale, hydrated, yes, no]);

  const { state, visibleColumns, selectionMode } = table;
  const columns = features.reduce(
    (list, feature) => feature.columns?.(list) ?? list,
    visibleColumns,
  );

  // ---- What people do with the rows.

  const last = useRef<string | null>(null);
  const tick = useStableCallback((id: string, selected: boolean, event: Event) => {
    const from = last.current;
    last.current = id;
    if ((event as Partial<globalThis.MouseEvent>).shiftKey && from !== null) {
      const ids = table.pageRows.map(table.getRowId);
      const ends = [ids.indexOf(from), ids.indexOf(id)].sort((a, b) => a - b) as [number, number];
      if (ends[0] >= 0) return table.toggleRow(ids.slice(ends[0], ends[1] + 1), selected);
    }
    table.toggleRow(id, selected);
  });
  const act = useStableCallback((row: unknown, event: MouseEvent<HTMLElement>) =>
    onRowAction?.(row, event),
  );
  const [reads] = useState(() => ({ table: false }));
  const ids = columns.map(({ id }) => id);
  const selects = selectionMode !== "none";
  // The checkboxes and the actions take a place, too.
  const starts = ids
    .filter((id) => state.pinned.start.includes(id))
    .slice(0, PINS - Number(selects));
  const ends = ids
    .filter((id) => state.pinned.end.includes(id))
    .slice(rowActions ? 1 - PINS : -PINS);
  const heads = tableHeaderRows(table.columns, columns, { start: starts, end: ends });
  const headRows = heads.length;

  const view: View = {
    columns,
    naming: columns.find(({ rowHeader }) => rowHeader) ?? columns[0],
    features,
    starts,
    ends,
    select: selectionMode,
    selectRow: words.selectRow,
    write,
    rowActions,
    renderLink,
    hasAction: onRowAction !== undefined && rowHref === undefined,
    act,
    tick,
    reads,
  };

  // ---- What stands in the body.

  let entries: readonly TableEntry<unknown>[] = table.pageRows.map((row) => {
    const id = table.getRowId(row);
    return { key: id, kind: "row", id, row };
  });
  for (const feature of features) entries = feature.entries?.(entries, table) ?? entries;

  const isFirst = loading && entries.length === 0;
  const { say, region } = useNews(table, words, count, { isLoading: loading, isFirst });
  const hasError = error !== undefined && error !== null && error !== false;
  const alert = hasError && (
    <Alert variant="error" size="sm" data-slot="data-table-error">
      <AlertDescription>{error}</AlertDescription>
      {onRetry && (
        <AlertActions side="end">
          <LastButton onPress={onRetry}>{words.retry}</LastButton>
        </AlertActions>
      )}
    </Alert>
  );
  const isAsked = state.search.trim() !== "" || state.filters.length > 0;
  const isHidden = isAsked && (table.mode === "server" || table.rows.length > 0);
  let message: ReactNode;
  if (entries.length === 0 && !loading && !hasError) {
    message = isHidden ? (
      <Message
        action={
          <LastButton
            onPress={() => {
              say();
              table.clearFilters();
            }}
          >
            {words.clear}
          </LastButton>
        }
      >
        {noMatches ?? words.noMatches}
      </Message>
    ) : (
      <Message>{empty ?? words.empty}</Message>
    );
  } else if (entries.length === 0 && !loading)
    message = (
      <div data-slot="data-table-notice" className="p-3">
        {alert}
      </div>
    );

  const tableProps = mergePropsN<"table">([
    {
      "aria-busy": loading || undefined,
      className: cn(
        "[&>tbody]:transition-opacity [&>tbody]:duration-150 motion-reduce:[&>tbody]:transition-none",
        // A quick answer comes before anything is dimmed.
        loading && entries.length > 0 && "[&>tbody]:opacity-60 [&>tbody]:delay-150",
      ),
    },
    ...(features.map(
      (feature) =>
        feature.tableProps?.(table, entries) as TableHTMLAttributes<HTMLTableElement> | undefined,
    ) as HTMLAttributes<HTMLTableElement>[]),
  ] as Parameters<typeof mergePropsN<"table">>[0]);

  // What a feature tells is without the header.
  const told = tableProps["aria-rowcount"];
  const isPartial = told !== undefined;

  const whole: Whole = {
    table,
    view,
    words,
    entries,
    headRows,
    heads,
    isLoading: loading,
    loadingRows,
    message,
    rowHref,
    rowTone,
    isPartial,
  };

  const drawn = (
    <Table
      aria-label={labelledBy ? undefined : label}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      size={size}
      lines={lines}
      stripes={stripes}
      surface={surface}
      stickyHeader={stickyHeader}
      maxHeight={maxHeight}
      // The message in place of the rows takes its width from the box.
      containerClassName={cn(message !== undefined && "@container", containerClassName)}
      {...tableProps}
      {...(isPartial && { "aria-rowcount": told < 0 ? told : told + headRows })}
    >
      {caption !== undefined && caption !== null && <TableCaption>{caption}</TableCaption>}
      {children ?? (
        <>
          <DataTableHeader />
          <Body />
          <DataTableFooter />
        </>
      )}
    </Table>
  );

  return (
    <div
      ref={useMergedRefs(root, ref)}
      data-slot="data-table"
      data-loading={loading ? "" : undefined}
      className={cn("w-full min-w-0", className)}
      {...mergePropsN<"div">([focus.handlers, props])}
    >
      <WholeContext.Provider value={whole}>
        {alert && message === undefined && (
          <div data-slot="data-table-notice" className="mb-3">
            {alert}
          </div>
        )}
        {selectionMode === "single" ? (
          <RadioGroup
            aria-label={label ?? words.select}
            className="contents"
            // The arrow keys belong to the box that scrolls while the focus is on it.
            onKeyDown={(event) => {
              if (!(event.target as Element).closest("[role=radio]")) event.preventBaseUIHandler();
            }}
            value={state.selected[0] ?? null}
            onValueChange={(id: string | null) => {
              if (id !== null) table.toggleRow(id, true);
            }}
          >
            {drawn}
          </RadioGroup>
        ) : (
          drawn
        )}
      </WholeContext.Provider>
      {region}
      {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
      <style {...{ href: "glowyx-data-table", precedence: "default" }}>{lightFrames}</style>
    </div>
  );
});

/**
 * A table drawn from a list of columns: sorting, ticking, pinned columns, links and actions for each row,
 * and what stands there while rows load, when there are none and when something went wrong. What people
 * do is held by `useDataTable`. `className`, `ref` and the other props go to the element around it all.
 */
export const DataTable = Root as unknown as <Row>(
  props: DataTableProps<Row> & RefAttributes<HTMLDivElement>,
) => ReactElement;
