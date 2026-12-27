"use client";

import { mergePropsN } from "@base-ui/react/merge-props";
import { cn } from "cn";
import { LayoutGridIcon, Rows3Icon } from "lucide-react";
import {
  type CSSProperties,
  type ForwardedRef,
  forwardRef,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  useId,
  useRef,
  useState,
} from "react";
import type { DataTableModel } from "../../hooks/use-data-table.js";
import { useElementSize } from "../../hooks/use-element-size.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import {
  isForRow,
  keepText,
  type TableText,
  type TableViewLabels,
  tableViewLabels,
  tickReach,
  useRowTicks,
  useTableNotice,
  useTableText,
} from "../../lib/data-table-view.js";
import { rowFocus } from "../../lib/row-focus.js";
import { tabbableIn } from "../../lib/tabbable.js";
import {
  columnLabel,
  columnValue,
  type DataColumn,
  leafColumns,
  type TableCellContext,
  type TableFeature,
} from "../../lib/table-model.js";
import { Checkbox } from "./checkbox.js";
import { LinkArea, LinkOverlay } from "./link-overlay.js";
import { NativeSelect } from "./native-select.js";
import { RadioGroup, RadioGroupItem } from "./radio-group.js";
import {
  SegmentedControl,
  SegmentedControlItem,
  type SegmentedControlProps,
} from "./segmented-control.js";
import { Skeleton } from "./skeleton.js";

type Size = "sm" | "md" | "lg";
type Surface = "card" | "outline" | "lines";
type Direction = "ascending" | "descending";

/** The words of DataTableCards. Those that DataTable says too are the same. */
export interface DataTableCardsLabels extends TableViewLabels {
  /** Stands before the list that sorts the cards. Default "Sort by". */
  sortBy: string;
  /** One of its lines: "Date: Oldest first". */
  sortOption: (column: string, direction: string) => string;
  /** What the directions are called when a column has no `sortLabels`. Default "Ascending". */
  ascending: string;
  /** Default "Descending". */
  descending: string;
}

const defaultLabels: DataTableCardsLabels = {
  ...tableViewLabels,
  sortBy: "Sort by",
  sortOption: (column, direction) => `${column}: ${direction}`,
  ascending: "Ascending",
  descending: "Descending",
};

/** Where the columns stand in a card, by their ids. */
export interface DataTableCardsColumns {
  /** Names the card. Default: the column with `rowHeader`, or else the first one. */
  title?: string | undefined;
  /** Stands below the title, in muted text. */
  subtitle?: string | undefined;
  /** Stand at the end of the title's line, such as a state. */
  meta?: readonly string[] | undefined;
  /** Stand below, each beside its name. Default: all others that the table shows. */
  main?: readonly string[] | undefined;
}

/** What a card of your own can take from the table. */
export interface DataTableCardParts {
  /** The row's id. */
  id: string;
  isSelected: boolean;
  /** The row's checkbox or radio button. Null while nothing can be selected. */
  select: ReactNode;
  /** The card's title, with its link or button. The card has its name from it. */
  title: ReactNode;
  /** What `rowActions` gives. */
  actions: ReactNode;
}

export interface DataTableCardsOwnProps<Row> {
  /** What `useDataTable` gives, the same as for a DataTable. */
  table: DataTableModel<Row>;
  /** Names the list for screen readers. */
  label: string;
  /** Which column stands where in a card. */
  columns?: DataTableCardsColumns | undefined;
  /**
   * Draws what is in a card, for one of your own. It gets the row, and the parts that belong to the table:
   * put `title` and `select` somewhere. The card brings its border, and you the space in it.
   */
  children?: ((row: Row, parts: DataTableCardParts) => ReactNode) | undefined;
  /**
   * How narrow a card may get before fewer stand side by side, as a CSS length. `"100%"` stacks them.
   * Default `"16rem"`.
   */
  minCardWidth?: string | undefined;
  /** The space in a card and the size of its text. Default `"md"`. */
  size?: Size | undefined;
  /**
   * `"card"` has a fill and a shadow, `"outline"` only a border, and `"lines"` is one card with a line
   * between the rows, which always stand one below the other. Default `"card"`.
   */
  surface?: Surface | undefined;
  /** The level of the titles in the page's outline. Default `3`. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6 | undefined;
  /** Puts a list above the cards that sorts them, as they have no headers to press. Default `true`. */
  showSort?: boolean | undefined;
  /** Where a row leads. The title holds the link, and the whole card opens it. */
  rowHref?: ((row: Row) => string | undefined) | undefined;
  /** Draws those links with your router's own: `({ href }) => <Link href={href} />`. */
  renderLink?: ((link: { href: string }) => ReactElement) | undefined;
  /** Called when a card is pressed, but not on a link, a button or a field in it. With `rowHref` it isn't. */
  onRowAction?: ((row: Row, event: MouseEvent<HTMLElement>) => void) | undefined;
  /**
   * The same as for the DataTable. Only those that open a row count here, such as Record Panel's: groups
   * and the like are drawn by the table alone.
   */
  features?: readonly TableFeature<Row, DataTableModel<Row>>[] | undefined;
  /** What stands at the end of a card's first line, such as a menu. */
  rowActions?: ((row: Row) => ReactNode) | undefined;
  /** What stands in place of the cards when there are no rows at all: a text, or an EmptyState. */
  empty?: ReactNode | undefined;
  /** The same when the search or a filter hides them all. A text gets a button that clears both. */
  noMatches?: ReactNode | undefined;
  /** New rows are on their way. The old ones stay, dimmed. Without any there are grey cards. Default `false`. */
  loading?: boolean | undefined;
  /** How many grey cards stand there until the first rows come. Default `6`. */
  loadingRows?: number | undefined;
  /** What went wrong, in a sentence. It stands above the cards that are there. */
  error?: ReactNode | undefined;
  /** Adds a button to the error that tries again. */
  onRetry?: (() => void) | undefined;
  /** The words, for another language. */
  labels?: Partial<DataTableCardsLabels> | undefined;
  /** For numbers and days. Default: the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
}

export type DataTableCardsProps<Row = unknown> = DataTableCardsOwnProps<Row> &
  Omit<PartProps<"div">, keyof DataTableCardsOwnProps<Row> | "render">;

// ---- The look.

const pads: Record<Size, string> = { sm: "p-3", md: "p-4", lg: "p-5" };
const texts: Record<Size, { title: string; text: string; small: string; facts: string }> = {
  sm: { title: "text-sm/5", text: "text-[0.8125rem]/5", small: "text-xs/4", facts: "mt-2 gap-y-1" },
  md: {
    title: "text-sm/6",
    text: "text-sm/5",
    small: "text-[0.8125rem]/5",
    facts: "mt-3 gap-y-1.5",
  },
  lg: { title: "text-base/6", text: "text-base/6", small: "text-sm/5", facts: "mt-4 gap-y-2" },
};
const gaps: Record<Size, string> = { sm: "gap-2", md: "gap-3", lg: "gap-4" };

const corners = "rounded-(--glowyx-card-radius,var(--glowyx-radius-card,--theme(--radius-xl)))";
const border = "border border-(length:--glowyx-card-line,var(--glowyx-line,1px)) border-border";
const surfaces: Record<Surface, { list: string; card: string }> = {
  card: {
    list: "",
    card: cn(corners, border, "bg-card text-card-foreground shadow-foreground/6 shadow-xs"),
  },
  outline: { list: "", card: cn(corners, border) },
  lines: {
    // The first and the last card have its corners, or their fill would cover them.
    list: cn(corners, border, "bg-card text-card-foreground"),
    // With the focus it lies over the next one, whose fill would cover its ring.
    card: "rounded-[inherit] focus-within:z-10",
  },
};

const pressed = "cursor-(--glowyx-cursor-action,pointer)";

// ---- A card.

interface View {
  words: DataTableCardsLabels;
  write: TableText["write"];
  size: Size;
  surface: Surface;
  Heading: "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
  title: DataColumn<unknown> | undefined;
  subtitle: DataColumn<unknown> | undefined;
  meta: readonly DataColumn<unknown>[];
  main: readonly DataColumn<unknown>[];
  tick: (id: string, selected: boolean, event: Event) => void;
  /** The features that open a row. */
  features: readonly TableFeature<unknown, DataTableModel<unknown>>[];
}

type Own = DataTableCardsOwnProps<unknown>;

interface OneCardProps
  extends Pick<
    Own,
    "table" | "children" | "rowHref" | "renderLink" | "onRowAction" | "rowActions"
  > {
  row: unknown;
  view: View;
}

/** What a column shows of a row. Null where there is nothing: a card has no gap to fill. */
function drawn(
  column: DataColumn<unknown>,
  row: unknown,
  { id, table, write }: { id: string; table: DataTableModel<unknown>; write: TableText["write"] },
): ReactNode {
  const value = columnValue(column, row);
  if (value === null) {
    const own = Object(row)[column.id] as unknown;
    // A column that only draws something has no value that could be missing, nor has one with an object.
    const isDrawn =
      column.value === undefined &&
      ((typeof own === "object" && own !== null) || !(column.id in Object(row)));
    if (!column.cell || !isDrawn) return null;
  }
  if (!column.cell) return <bdi suppressHydrationWarning>{write(value)}</bdi>;
  const context: TableCellContext<unknown> = { id, column, value, table };
  const content = column.cell(row, context);
  return content === undefined || content === false || content === "" ? null : content;
}

function OneCard({
  table,
  row,
  view,
  children,
  rowHref,
  renderLink,
  onRowAction,
  rowActions,
}: OneCardProps) {
  const { words, write, size, surface, Heading, subtitle, meta, main } = view;
  const titleId = useId();
  const id = table.getRowId(row);
  const text = texts[size];
  const isSelected = table.isSelected(row);
  const isLocked = !table.isRowSelectable(row);
  const name = (view.title && write(columnValue(view.title, row))) || id;
  const href = rowHref?.(row);
  const isLink = href !== undefined;
  const hasAction = !isLink && onRowAction !== undefined;
  const draw = (column: DataColumn<unknown>) => drawn(column, row, { id, table, write });

  let content = (view.title && draw(view.title)) ?? id;
  if (isLink) {
    content = (
      <LinkOverlay href={href} render={renderLink?.({ href })}>
        {content}
      </LinkOverlay>
    );
  } else if (hasAction) {
    content = (
      <button
        type="button"
        data-slot="data-table-row-button"
        className={cn(
          pressed,
          "max-w-full rounded-sm text-start font-[inherit] focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
        )}
        onClick={(event) => onRowAction(row, event)}
      >
        {content}
      </button>
    );
  }
  const title = (
    <Heading
      id={titleId}
      data-slot="data-table-cards-title"
      className={cn("wrap-anywhere min-w-0 font-medium", text.title)}
    >
      {content}
    </Heading>
  );

  const { selectionMode } = table;
  const select = selectionMode !== "none" && (
    // biome-ignore lint/a11y/noStaticElementInteractions: it only keeps the browser from marking text.
    <span
      data-slot="data-table-cards-select"
      data-select=""
      className={cn("flex h-lh shrink-0 cursor-default items-center", text.title)}
      onMouseDown={(event) => keepText(event, event.currentTarget.querySelector("[role=checkbox]"))}
    >
      {selectionMode === "single" ? (
        <RadioGroupItem
          aria-label={words.selectRow(name)}
          value={id}
          disabled={isLocked}
          className={tickReach}
          suppressHydrationWarning
        />
      ) : (
        <Checkbox
          aria-label={words.selectRow(name)}
          checked={isSelected}
          disabled={isLocked}
          onCheckedChange={(checked, { event }) => view.tick(id, checked, event)}
          className={tickReach}
          suppressHydrationWarning
        />
      )}
    </span>
  );
  const ownActions = rowActions?.(row);
  const actions = ownActions !== undefined && ownActions !== null && ownActions !== false && (
    <div data-slot="data-table-row-actions" className="-my-1 -me-1 flex shrink-0 gap-1">
      {ownActions}
    </div>
  );

  const states = meta.flatMap((column) => {
    const state = draw(column);
    return state === null ? [] : [{ column, state }];
  });
  const facts = main.flatMap((column) => {
    const fact = draw(column);
    return fact === null ? [] : [{ column, fact }];
  });
  const below = subtitle && draw(subtitle);
  /** What a column is called, for those who can't see what kind of thing it is. */
  const called = (column: DataColumn<unknown>) => (
    <span data-slot="data-table-cards-name" className="sr-only">
      {columnLabel(column)}:{" "}
    </span>
  );

  const card = (
    // A press on it is for the pointer. For the keyboard its title is a link or a button.
    <article
      aria-labelledby={titleId}
      data-slot="data-table-card"
      data-row={id}
      data-selected={isSelected ? "" : undefined}
      {...mergePropsN<"article">([
        {
          onClick: hasAction
            ? (event: MouseEvent<HTMLElement>) => {
                if (isForRow(event, "[data-row]")) onRowAction(row, event);
              }
            : undefined,
          className: cn(
            // Holds the hidden words, which would otherwise escape a scrolling container.
            "@container/data-table-card relative h-full min-w-0 [contain-intrinsic-inline-size:min(16rem,75vw)] transition-[background-color,border-color] duration-150 motion-reduce:transition-none",
            surfaces[surface].card,
            children ? surface !== "lines" && "overflow-hidden" : pads[size],
            isSelected && [
              "bg-[color-mix(in_oklab,--theme(--color-primary)_6%,--theme(--color-card))]",
              surface === "lines"
                ? "before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] before:border-primary before:border-s-2 before:content-['']"
                : "border-primary forced-colors:border-[Highlight]",
            ],
            (isLink || hasAction) && pressed,
            !isSelected && (isLink || hasAction) && "hover:bg-muted/50",
          ),
        },
        ...view.features.map(
          ({ rowProps }) =>
            rowProps?.({ key: id, kind: "row", id, row }, table) as object | undefined,
        ),
      ])}
    >
      {children ? (
        children(row, { id, isSelected, select: select || null, title, actions: actions || null })
      ) : (
        <>
          <div data-slot="data-table-cards-head" className={cn("flex items-start", gaps[size])}>
            {select}
            <div data-slot="data-table-cards-names" className="min-w-0 flex-1">
              <div
                data-slot="data-table-cards-line"
                className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1"
              >
                {title}
                {states.length > 0 && (
                  <div
                    data-slot="data-table-cards-meta"
                    className={cn("flex min-h-lh flex-wrap items-center gap-1.5", text.text)}
                  >
                    {states.map(({ column, state }) => (
                      <span key={column.id} data-slot="data-table-cards-state" className="min-w-0">
                        {called(column)}
                        {state}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              {below && (
                <div
                  data-slot="data-table-cards-subtitle"
                  className={cn("wrap-anywhere text-muted-foreground", text.small)}
                >
                  {called(subtitle)}
                  {below}
                </div>
              )}
            </div>
            {actions}
          </div>
          {facts.length > 0 && (
            <dl
              data-slot="data-table-cards-facts"
              className={cn(
                "grid grid-cols-[fit-content(45%)_minmax(0,1fr)] gap-x-4",
                "@min-[34rem]/data-table-card:grid-cols-[fit-content(20%)_minmax(0,1fr)_fit-content(20%)_minmax(0,1fr)]",
                text.text,
                text.facts,
              )}
            >
              {facts.map(({ column, fact }) => (
                <div key={column.id} data-slot="data-table-cards-fact" className="contents">
                  <dt
                    data-slot="data-table-cards-term"
                    className="wrap-break-word min-w-0 text-muted-foreground"
                  >
                    {columnLabel(column)}
                  </dt>
                  <dd data-slot="data-table-cards-value" className="wrap-anywhere min-w-0">
                    {fact}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </>
      )}
    </article>
  );
  return isLink ? <LinkArea data-slot="data-table-card" render={card} /> : card;
}

/** A grey card, as high as one with three facts. */
function LoadingCard({ index, view }: { index: number; view: View }) {
  const { size, surface } = view;
  const wide = (at: number) => ({ width: `${40 + ((index * 17 + at * 29) % 40)}%` });
  return (
    <li
      aria-hidden="true"
      data-slot="data-table-cards-item"
      data-loading=""
      className={cn("min-w-0", surface === "lines" && "border-border not-first:border-t")}
    >
      <div
        data-slot="data-table-cards-loading"
        className={cn("grid gap-3", surfaces[surface].card, pads[size])}
      >
        {[0, 1, 2, 3].map((at) => (
          <Skeleton key={at} className={at === 0 ? "h-4" : "h-3"} style={wide(at)} />
        ))}
      </div>
    </li>
  );
}

// ---- The list that sorts.

/** The columns that people can sort by, and by which they do now. */
function SortSelect({
  table,
  words,
}: {
  table: DataTableModel<unknown>;
  words: DataTableCardsLabels;
}) {
  const [now] = table.state.sort;
  const options = leafColumns(table.columns)
    // The order of now is named also when people can't choose it.
    .filter(
      ({ id, sortable }) => id === now?.column || (sortable && !table.state.hidden.includes(id)),
    )
    .flatMap((column) =>
      (["ascending", "descending"] as const).map((direction) => ({
        // The direction has no space in it, whatever a column's id has.
        value: `${direction} ${column.id}`,
        text: words.sortOption(columnLabel(column), (column.sortLabels ?? words)[direction]),
      })),
    );
  if (options.length === 0) return null;
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: the select is in it.
    <label
      data-slot="data-table-cards-sort"
      className="flex min-w-0 items-center gap-2 text-sm only:ms-auto"
    >
      <span data-slot="data-table-cards-sort-name" className="shrink-0 text-muted-foreground">
        {words.sortBy}
      </span>
      <NativeSelect
        size="sm"
        className="min-w-0"
        value={now ? `${now.direction} ${now.column}` : ""}
        onValueChange={(next) => {
          const at = next.indexOf(" ");
          table.setSort(
            at < 0
              ? []
              : [{ direction: next.slice(0, at) as Direction, column: next.slice(at + 1) }],
          );
        }}
      >
        <option value="">{words.unsorted}</option>
        {options.map(({ value, text }) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </NativeSelect>
    </label>
  );
}

// ---- The cards.

const Cards = forwardRef<HTMLDivElement, DataTableCardsProps>(function DataTableCards(
  {
    table,
    label,
    columns: places = {},
    children,
    minCardWidth = "16rem",
    size = "md",
    surface = "card",
    headingLevel = 3,
    showSort = true,
    features = [],
    rowHref = features.find((feature) => feature.rowHref)?.rowHref,
    renderLink,
    onRowAction = features.find((feature) => feature.rowAction)?.rowAction,
    rowActions,
    empty,
    noMatches,
    loading = false,
    loadingRows = 6,
    error,
    onRetry,
    labels,
    locale,
    className,
    ...props
  },
  ref: ForwardedRef<HTMLDivElement>,
) {
  const words = { ...defaultLabels, ...labels };
  const root = useRef<HTMLDivElement>(null);
  const [focus] = useState(() => rowFocus("[data-slot=data-table-cards-item]"));
  useIsomorphicLayoutEffect(() => {
    if (root.current) focus.settle(root.current);
  });
  const { write, count } = useTableText({ locale, yes: words.yes, no: words.no });
  const tick = useRowTicks(table);

  const { pageRows, visibleColumns, selectionMode, pageSelection } = table;
  const all = leafColumns(table.columns);
  const shown = (id: string) => visibleColumns.filter((column) => column.id === id);
  // The name of a row is there also when somebody has hidden its column.
  const title =
    (places.title === undefined ? undefined : all.find(({ id }) => id === places.title)) ??
    all.find(({ rowHeader }) => rowHeader) ??
    all[0];
  const [subtitle] = places.subtitle === undefined ? [] : shown(places.subtitle);
  const meta = (places.meta ?? []).flatMap(shown);
  const main =
    places.main?.flatMap(shown) ??
    visibleColumns.filter(
      (column) => column !== title && column !== subtitle && !meta.includes(column),
    );
  const view: View = {
    words,
    write,
    size,
    surface,
    Heading: `h${headingLevel}`,
    title,
    subtitle,
    meta,
    main,
    tick,
    features: features.filter((feature) => feature.rowHref || feature.rowAction),
  };

  const { message, alert, region } = useTableNotice(table, {
    words,
    count,
    shown: pageRows.length,
    loading,
    error,
    onRetry,
    empty,
    noMatches,
  });
  const isLines = surface === "lines";
  const isFirst = pageRows.length === 0;

  const list = (
    <ul
      // biome-ignore lint/a11y/noRedundantRoles: Safari takes a list without its dots for none.
      role="list"
      aria-label={label}
      aria-busy={loading || undefined}
      data-slot="data-table-cards-list"
      style={{ "--data-table-cards-width": minCardWidth } as CSSProperties}
      className={cn(
        "m-0 grid list-none p-0 transition-opacity duration-150 motion-reduce:transition-none",
        surfaces[surface].list,
        isLines
          ? "grid-cols-1"
          : "grid-cols-[repeat(auto-fill,minmax(min(100%,var(--data-table-cards-width)),1fr))]",
        !isLines && gaps[size],
        // A quick answer comes before anything is dimmed.
        loading && !isFirst && "opacity-60 delay-150",
      )}
    >
      {isFirst
        ? Array.from({ length: loadingRows }, (_, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: they are all alike, and none ever moves.
            <LoadingCard key={index} index={index} view={view} />
          ))
        : pageRows.map((row) => (
            <li
              key={table.getRowId(row)}
              data-slot="data-table-cards-item"
              className={cn(
                "min-w-0",
                isLines &&
                  "border-border not-first:border-t first:rounded-t-[inherit] last:rounded-b-[inherit]",
              )}
            >
              <OneCard
                table={table}
                row={row}
                view={view}
                rowHref={rowHref}
                renderLink={renderLink}
                onRowAction={onRowAction}
                rowActions={rowActions}
              >
                {children}
              </OneCard>
            </li>
          ))}
    </ul>
  );

  const canPick = selectionMode === "multiple" && !isFirst;
  return (
    <div
      ref={useMergedRefs(root, ref)}
      data-slot="data-table-cards"
      data-surface={surface}
      data-size={size}
      data-loading={loading ? "" : undefined}
      className={cn("w-full min-w-0", className)}
      {...mergePropsN<"div">([focus.handlers, props])}
    >
      {message === undefined ? (
        <>
          {alert}
          {(canPick || showSort) && (
            <div
              data-slot="data-table-cards-bar"
              className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 empty:hidden"
            >
              {canPick && (
                <label
                  data-slot="data-table-cards-select-page"
                  className="flex min-w-0 items-center gap-2 text-sm"
                >
                  <Checkbox
                    checked={pageSelection === "all"}
                    indeterminate={pageSelection === "some"}
                    disabled={!pageRows.some(table.isRowSelectable)}
                    onCheckedChange={() => table.togglePage(pageSelection !== "all")}
                    className={tickReach}
                  />
                  {words.selectPage}
                </label>
              )}
              {showSort && <SortSelect table={table} words={words} />}
            </div>
          )}
          {selectionMode === "single" ? (
            <RadioGroup
              aria-label={label}
              className="contents"
              value={table.state.selected[0] ?? null}
              onValueChange={(id: string | null) => {
                if (id !== null) table.toggleRow(id, true);
              }}
            >
              {list}
            </RadioGroup>
          ) : (
            list
          )}
        </>
      ) : (
        <div
          data-slot="data-table-cards-message"
          className={cn(
            corners,
            border,
            "text-card-foreground",
            surface !== "outline" && "bg-card",
          )}
        >
          {message}
        </div>
      )}
      {region}
    </div>
  );
});

/**
 * The rows of a data table as cards, for phones or as a second view. It takes the model of `useDataTable`,
 * so sorting, filters, pages and ticks are the same as in a DataTable. `className`, `ref` and the other
 * props go to the element around it all.
 */
export const DataTableCards = Cards as unknown as <Row>(
  props: DataTableCardsProps<Row> & RefAttributes<HTMLDivElement>,
) => ReactElement;

// ---- A table or cards.

type Shape = "table" | "cards";

export interface DataTableLayoutLabels {
  /** The name of the switch. Default "View". */
  view: string;
  /** Default "Table". */
  table: string;
  /** Default "Cards". */
  cards: string;
}

export interface DataTableLayoutOwnProps {
  /** The rows as a table: a DataTable. */
  table: ReactNode;
  /** The same rows as cards: a DataTableCards with the same model. */
  cards: ReactNode;
  /**
   * How wide it has to be for the table, in rem: its own width counts, and not the window's. Default `40`.
   */
  below?: number | undefined;
  /** What a server draws, which can't know the width. Default `"table"`. */
  initial?: Shape | undefined;
  /** Which of the two is shown, when you keep it yourself. `"auto"` goes by the width. */
  view?: "auto" | Shape | undefined;
  /** What it starts with. Default `"auto"`. */
  defaultView?: "auto" | Shape | undefined;
  /** Called when somebody chooses one. */
  onViewChange?:
    | ((
        view: Shape,
        details: Parameters<NonNullable<SegmentedControlProps["onValueChange"]>>[1],
      ) => void)
    | undefined;
  /** Shows a switch above, with which people choose. What they choose stays at any width. Default `false`. */
  showSwitch?: boolean | undefined;
  /** Stands in one line with the switch, such as a toolbar. */
  children?: ReactNode | undefined;
  /** The words, for another language. */
  labels?: Partial<DataTableLayoutLabels> | undefined;
}

export type DataTableLayoutProps = DataTableLayoutOwnProps &
  Omit<PartProps<"div">, keyof DataTableLayoutOwnProps>;

const layoutLabels: DataTableLayoutLabels = { view: "View", table: "Table", cards: "Cards" };

/**
 * The bar of a page that scrolls takes this much, in px. A table that made the page longer would else
 * make itself too narrow, go, and come back, for ever.
 */
const SCROLLBAR = 20;

const rem = () => Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;

/** Which row the focus is in, and on what of it. Above the rows there is none. */
interface Place {
  row?: string | undefined;
  part: "select" | "actions" | "name";
}

const partSelectors = {
  select: "[data-select] :is([role=checkbox],[role=radio])",
  actions: "[data-slot=data-table-row-actions]",
  name: ":is([data-slot=link-overlay],[data-slot=data-table-row-button])",
};

function placeOf(active: Element): Place {
  const isIn = (selector: string) => active.closest(selector) !== null;
  return {
    row: active.closest<HTMLElement>("[data-row]")?.dataset.row,
    part: isIn("[data-select]") ? "select" : isIn(partSelectors.actions) ? "actions" : "name",
  };
}

/** Puts the focus on the same thing of the same row, or else on the first thing in it, or in the box. */
function goTo(box: HTMLElement, { row: id, part }: Place) {
  const page = box.ownerDocument;
  if (page.activeElement !== page.body) return;
  const row = [...box.querySelectorAll<HTMLElement>("[data-row]")].find(
    (each) => each.dataset.row === id,
  );
  const own = row?.querySelector<HTMLElement>(partSelectors[part]);
  const next = part === "actions" ? own && tabbableIn(own)[0] : own;
  (next ?? tabbableIn(row ?? box)[0])?.focus();
}

/** One of the two. When it goes with the focus in it, the other one takes the focus over. */
function Shown({
  placeRef,
  children,
}: {
  placeRef: { current: Place | null };
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  /** Where the focus came to last, and whether it is still there or in what was opened from there, such as a menu. */
  const last = useRef<Place | null>(null);
  const isHere = useRef(false);
  useIsomorphicLayoutEffect(() => {
    const element = box.current;
    if (!element) return;
    if (placeRef.current) goTo(element, placeRef.current);
    placeRef.current = null;
    return () => {
      placeRef.current = isHere.current ? last.current : null;
    };
  }, [placeRef]);
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: it only looks where the focus goes.
    <div
      ref={box}
      data-slot="data-table-layout-view"
      className="min-w-0"
      onFocus={({ target }) => {
        isHere.current = true;
        // React sends the events of a row's menu here too, which stands elsewhere in the page.
        if (box.current?.contains(target)) last.current = placeOf(target);
      }}
      onBlur={({ target }) => {
        // A window that is left keeps its focus for later.
        isHere.current = target.ownerDocument.activeElement === target;
      }}
    >
      {children}
    </div>
  );
}

/**
 * Shows the rows as a table or as cards: by its own width, or as people choose. Only one of the two is in
 * the page. Both draw from one model, so ticks, order, page and what is open are the same in both, and the
 * focus stays on its row.
 */
export const DataTableLayout = forwardRef<HTMLElement, DataTableLayoutProps>(
  function DataTableLayout(
    {
      table,
      cards,
      below = 40,
      initial = "table",
      view: ownView,
      defaultView = "auto",
      onViewChange,
      showSwitch = false,
      children,
      labels,
      ...props
    },
    forwardedRef,
  ) {
    const words = { ...layoutLabels, ...labels };
    const root = useRef<HTMLElement>(null);
    const ref = useMergedRefs(root, forwardedRef);
    const placeRef = useRef<Place | null>(null);
    const [chosen, setChosen] = useState(defaultView);
    const view = ownView ?? chosen;

    const width = useElementSize(root)?.width;
    const [fitting, setFitting] = useState(initial);
    // In a tab that is closed it has no width.
    if (width) {
      const limit = below * rem();
      const fits = width < limit ? "cards" : width >= limit + SCROLLBAR ? "table" : fitting;
      if (fits !== fitting) setFitting(fits);
    }
    const shown = view === "auto" ? fitting : view;

    return usePart(
      "div",
      "data-table-layout",
      "w-full min-w-0",
      {
        ...props,
        children: (
          <>
            {(showSwitch || children) && (
              <div
                data-slot="data-table-layout-bar"
                className="mb-3 flex flex-wrap items-center gap-3"
              >
                {children && (
                  <div
                    data-slot="data-table-layout-tools"
                    className="min-w-[min(100%,12rem)] flex-1"
                  >
                    {children}
                  </div>
                )}
                {showSwitch && (
                  <SegmentedControl
                    aria-label={words.view}
                    size="sm"
                    className="only:ms-auto"
                    value={shown}
                    onValueChange={(next: Shape, details) => {
                      onViewChange?.(next, details);
                      if (!details.isCanceled) setChosen(next);
                    }}
                  >
                    <SegmentedControlItem value="table">
                      <Rows3Icon aria-hidden="true" />
                      {words.table}
                    </SegmentedControlItem>
                    <SegmentedControlItem value="cards">
                      <LayoutGridIcon aria-hidden="true" />
                      {words.cards}
                    </SegmentedControlItem>
                  </SegmentedControl>
                )}
              </div>
            )}
            <Shown key={shown} placeRef={placeRef}>
              {shown === "table" ? table : cards}
            </Shown>
          </>
        ),
      },
      ref,
      { "data-view": shown },
    );
  },
);
