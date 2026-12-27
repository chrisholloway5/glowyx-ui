"use client";

import { cn } from "cn";
import { Columns3Icon, LockIcon, PinIcon } from "lucide-react";
import {
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import type { DataTableModel } from "../../hooks/use-data-table.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import type { PartProps } from "../../hooks/use-part.js";
import { hasFocusGoneOn } from "../../lib/focus-after-menu.js";
import {
  arrangeColumns,
  columnGroups,
  columnLabel,
  type DataColumn,
  type DataTableState,
} from "../../lib/table-model.js";
import { Badge } from "./badge.js";
import { Button, type ButtonProps } from "./button.js";
import { Checkbox } from "./checkbox.js";
import { IconButton } from "./icon-button.js";
import { Menu, MenuContent, MenuRadioGroup, MenuRadioItem, MenuTrigger } from "./menu.js";
import {
  ResponsivePopover,
  ResponsivePopoverBody,
  ResponsivePopoverContent,
  type ResponsivePopoverContentProps,
  ResponsivePopoverHeader,
  ResponsivePopoverTitle,
  ResponsivePopoverTrigger,
} from "./responsive-popover.js";
import { SearchField } from "./search-field.js";
import { SegmentedControl, SegmentedControlItem } from "./segmented-control.js";
import {
  SortableGroup,
  SortableHandle,
  SortableItem,
  SortableList,
  type SortableListLabels,
} from "./sortable-list.js";

type Density = "sm" | "md" | "lg";
type Place = "start" | "middle" | "end";

/** The words of a ColumnList. Numbers come as text, written for the reader's language. */
export interface DataTableColumnsLabels {
  /** The name of the button when columns are hidden: "Columns, 3 hidden". */
  hidden: (label: string, count: string) => string;
  /** The search, and what stands in it while it is empty. Default "Find a column". */
  search: string;
  /** What stands there when no column has the name. Default "No column has that name". */
  noneFound: string;
  /** The headings of the three parts of the list. */
  pinnedStart: string;
  columns: string;
  pinnedEnd: string;
  /** Names the button with the pin: "Pin Amount". */
  pin: (column: string) => string;
  /** What its menu offers. */
  pinToStart: string;
  pinToEnd: string;
  unpin: string;
  /** Beside a column that can't be hidden. Default "Always there". */
  locked: string;
  /** Beside the last one that is shown. Default "The last one stays". */
  last: string;
  /** Beside a hidden column that the table is sorted or filtered by. Default "Still in use". */
  inUse: string;
  showAll: string;
  hideAll: string;
  /** Default "Reset". */
  reset: string;
  /** Names the choice of the rows' height. Default "Row height". */
  density: string;
  low: string;
  medium: string;
  high: string;
}

const defaultLabels: DataTableColumnsLabels = {
  hidden: (label, count) => `${label}, ${count} hidden`,
  search: "Find a column",
  noneFound: "No column has that name",
  pinnedStart: "Pinned to the start",
  columns: "Not pinned",
  pinnedEnd: "Pinned to the end",
  pin: (column) => `Pin ${column}`,
  pinToStart: "To the start",
  pinToEnd: "To the end",
  unpin: "Not pinned",
  locked: "Always there",
  last: "The last one stays",
  inUse: "Still in use",
  showAll: "Show all",
  hideAll: "Hide all",
  reset: "Reset",
  density: "Row height",
  low: "Low",
  medium: "Medium",
  high: "High",
};

export interface ColumnListOwnProps<Row> {
  /** What `useDataTable` gives. */
  table: DataTableModel<Row>;
  /** Lets people put the columns in order, by dragging or with the menu of each handle. Default `true`. */
  reorder?: boolean | undefined;
  /** Adds a button to each column that pins it to a side. Default `true`. */
  pinning?: boolean | undefined;
  /** A field that finds columns. `"auto"` shows it from ten columns on. Default `"auto"`. */
  search?: "auto" | boolean | undefined;
  /** Adds a choice of the rows' height. Give the same value to the table's `size`. */
  density?: { value: Density; onValueChange: (value: Density) => void } | undefined;
  /** Runs after Reset, such as to forget a saved view. */
  onReset?: (() => void) | undefined;
  /** Names the list for screen readers. Default `"Columns"`. */
  label?: string | undefined;
  /** The height of a line: 32, 40 or 52px. Default `"md"`. */
  size?: Density | undefined;
  /** The words, for another language. */
  labels?: Partial<DataTableColumnsLabels> | undefined;
  /** The words of the handles and their menus, for another language. */
  moveLabels?: Partial<SortableListLabels> | undefined;
}

export type ColumnListProps<Row = unknown> = ColumnListOwnProps<Row> &
  Omit<PartProps<"div">, keyof ColumnListOwnProps<Row> | "children" | "render">;

/** What a change of the columns is about. */
type Settings = Pick<DataTableState, "hidden" | "order" | "pinned">;
const settingsOf = ({ hidden, order, pinned }: Settings): Settings => ({ hidden, order, pinned });
const isSame = (a: Settings, b: Settings) =>
  JSON.stringify([[...a.hidden].sort(), a.order, a.pinned.start, a.pinned.end]) ===
  JSON.stringify([[...b.hidden].sort(), b.order, b.pinned.start, b.pinned.end]);

/** Without case and accents. */
const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

const List = forwardRef<HTMLDivElement, ColumnListProps>(function ColumnList(
  {
    table,
    reorder = true,
    pinning = true,
    search = "auto",
    density,
    onReset,
    label = "Columns",
    size = "md",
    labels,
    moveLabels,
    className,
    ...props
  },
  ref,
) {
  const words = { ...defaultLabels, ...labels };
  const { columns, state, visibleColumns, defaultState } = table;
  const [query, setQuery] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const headingId = useId();

  const groups = columnGroups(columns);
  const places = arrangeColumns(columns, state);
  const all = [...places.start, ...places.middle, ...places.end];
  /** With the names of the columns above it: "Q1" says nothing where there are two years. */
  const nameOf = (column: DataColumn<unknown>) =>
    [...(groups.get(column.id) ?? []), column].map(columnLabel).join(" · ");
  const names = new Map(all.map((column) => [column.id, nameOf(column)]));

  const isLong = search === true || (search === "auto" && all.length >= 10);
  const wanted = isLong ? fold(query.trim()) : "";
  const isFound = ({ id }: DataColumn<unknown>) => fold(names.get(id) ?? "").includes(wanted);
  const found = all.filter(isFound);

  const shown = new Set(visibleColumns.map(({ id }) => id));
  const isLast = (id: string) => shown.size === 1 && shown.has(id);
  const isUsed = (id: string) =>
    !shown.has(id) &&
    (state.sort.some(({ column }) => column === id) ||
      state.filters.some(({ field }) => field === id));

  const change = (hidden: string[]) => table.setHidden(hidden);
  const hideFound = () => {
    const next = [
      ...new Set([
        ...state.hidden,
        ...found.filter(({ hideable }) => hideable !== false).map(({ id }) => id),
      ]),
    ];
    // A table without any column can't be read, nor brought back from its header.
    const first = all.every(({ id }) => next.includes(id)) ? visibleColumns[0]?.id : undefined;
    change(next.filter((id) => id !== first));
  };

  /** The column that goes to another part of the list, where its button is a new one. */
  const moved = useRef<string | null>(null);
  const pin = (id: string, place: Place) => {
    moved.current = id;
    table.pin(id, place === "middle" ? null : place);
  };
  const buttonOf = (id: string) =>
    [
      ...(root.current?.querySelectorAll<HTMLElement>("[data-slot=data-table-columns-pin]") ?? []),
    ].find((button) => button.dataset.column === id);
  // The menu and its button have gone with the old line, and may have looked for the new one too early.
  useEffect(() => {
    if (moved.current !== null) buttonOf(moved.current)?.focus();
    moved.current = null;
  });

  const drawLine = (column: DataColumn<unknown>, place: Place, handle: ReactNode) => {
    const { id, hideable } = column;
    const name = names.get(id) ?? id;
    const why =
      hideable === false
        ? words.locked
        : isLast(id)
          ? words.last
          : isUsed(id)
            ? words.inUse
            : undefined;
    const whyId = `${headingId}-${all.indexOf(column)}`;
    return (
      <>
        {handle}
        <label
          data-slot="data-table-columns-name"
          className={cn(
            "flex min-w-0 flex-1 items-center gap-2.5 self-stretch",
            hideable !== false && !isLast(id) && "cursor-(--glowyx-cursor-action,pointer)",
          )}
        >
          <Checkbox
            checked={shown.has(id)}
            disabled={hideable === false || isLast(id)}
            aria-describedby={why ? whyId : undefined}
            onCheckedChange={(checked) =>
              change(checked ? state.hidden.filter((each) => each !== id) : [...state.hidden, id])
            }
          />
          <span data-slot="data-table-columns-text" className="wrap-anywhere min-w-0">
            {name}
          </span>
        </label>
        {why && (
          <span
            id={whyId}
            data-slot="data-table-columns-why"
            className="flex shrink-0 items-center gap-1 text-muted-foreground text-xs"
          >
            {hideable === false && (
              <LockIcon aria-hidden="true" data-slot="data-table-columns-lock" className="size-3" />
            )}
            {why}
          </span>
        )}
        {pinning && (
          <Menu>
            <MenuTrigger
              render={
                <IconButton
                  label={words.pin(name)}
                  variant="ghost"
                  size="sm"
                  data-slot="data-table-columns-pin"
                  data-column={id}
                  className={cn(
                    "size-7",
                    place === "middle"
                      ? // Where nothing hovers, as on a phone, it is always there.
                        "text-muted-foreground [@media(hover:hover)]:[&:not(:focus-visible,[data-popup-open],[data-slot=data-table-columns-line]:hover_*)]:opacity-0"
                      : "text-primary [&_svg]:fill-current",
                  )}
                />
              }
            >
              <PinIcon aria-hidden="true" data-slot="data-table-columns-pin-icon" />
            </MenuTrigger>
            <MenuContent align="end" finalFocus={() => !hasFocusGoneOn() && (buttonOf(id) ?? true)}>
              <MenuRadioGroup value={place} onValueChange={(next: Place) => pin(id, next)}>
                {(
                  [
                    ["start", words.pinToStart],
                    ["end", words.pinToEnd],
                    ["middle", words.unpin],
                  ] as const
                ).map(([value, text]) => (
                  <MenuRadioItem key={value} value={value} closeOnClick>
                    {text}
                  </MenuRadioItem>
                ))}
              </MenuRadioGroup>
            </MenuContent>
          </Menu>
        )}
      </>
    );
  };

  const headings = { start: words.pinnedStart, middle: words.columns, end: words.pinnedEnd };
  const isPinned = places.start.length + places.end.length > 0;
  const canMove = reorder && !wanted;
  const byId = new Map(all.map((column) => [column.id, column]));
  /** The parts that have a column in them. */
  const parts = (["start", "middle", "end"] as const).filter((part) => places[part].some(isFound));
  const heading = (part: Place) =>
    isPinned && (
      <p
        aria-hidden="true"
        data-slot="data-table-columns-heading"
        className="px-1 pt-2 pb-1 font-medium text-muted-foreground text-xs first:pt-0"
      >
        {headings[part]}
      </p>
    );
  const partName = (part: Place) => (isPinned ? headings[part] : label);

  return (
    <div
      ref={useMergedRefs(root, ref)}
      data-slot="column-list"
      data-size={size}
      className={cn("flex w-full min-w-0 flex-col gap-3 text-sm", className)}
      {...props}
    >
      {isLong && (
        <SearchField
          size="sm"
          aria-label={words.search}
          placeholder={words.search}
          value={query}
          onValueChange={setQuery}
          resultText={wanted && String(found.length)}
        />
      )}
      {found.length === 0 && (
        <p data-slot="data-table-columns-none" className="px-1 py-3 text-muted-foreground">
          {words.noneFound}
        </p>
      )}
      {canMove ? (
        <SortableGroup
          value={{
            start: places.start.map(({ id }) => id),
            middle: places.middle.map(({ id }) => id),
            end: places.end.map(({ id }) => id),
          }}
          onValueChange={({ start, middle, end }) =>
            table.setState({ order: [...start, ...middle, ...end], pinned: { start, end } })
          }
          getItemLabel={(id) => names.get(id) ?? id}
          isItemDisabled={(id) => byId.get(id)?.reorderable === false}
          labels={moveLabels}
        >
          {parts.map((part) => (
            <div key={part} data-slot="data-table-columns-part" className="not-first:mt-2">
              {heading(part)}
              <SortableList id={part} label={partName(part)} size={size}>
                {(id) => {
                  const column = byId.get(id);
                  return (
                    column && (
                      <SortableItem value={id} data-slot="data-table-columns-line" className="py-0">
                        {drawLine(column, part, <SortableHandle />)}
                      </SortableItem>
                    )
                  );
                }}
              </SortableList>
            </div>
          ))}
        </SortableGroup>
      ) : (
        <div data-slot="data-table-columns-parts">
          {parts.map((part) => (
            <div key={part} data-slot="data-table-columns-part" className="not-first:mt-2">
              {heading(part)}
              <ul
                // Safari takes a list without marks for no list.
                // biome-ignore lint/a11y/noRedundantRoles: as said above.
                role="list"
                aria-label={partName(part)}
                data-slot="data-table-columns-lines"
                className="rounded-md border border-border bg-card text-card-foreground"
              >
                {places[part].filter(isFound).map((column) => (
                  <li
                    key={column.id}
                    data-slot="data-table-columns-line"
                    className={cn(
                      "flex items-center gap-2 border-border ps-3 pe-1.5 not-first:border-t",
                      { sm: "min-h-8", md: "min-h-10", lg: "min-h-13 text-base" }[size],
                    )}
                  >
                    {drawLine(column, part, null)}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
      {density && (
        <div
          data-slot="data-table-columns-density"
          className="flex flex-wrap items-center justify-between gap-2"
        >
          <span id={headingId} data-slot="data-table-columns-density-name">
            {words.density}
          </span>
          <SegmentedControl
            size="sm"
            aria-labelledby={headingId}
            value={density.value}
            onValueChange={(value: Density) => density.onValueChange(value)}
          >
            <SegmentedControlItem value="sm">{words.low}</SegmentedControlItem>
            <SegmentedControlItem value="md">{words.medium}</SegmentedControlItem>
            <SegmentedControlItem value="lg">{words.high}</SegmentedControlItem>
          </SegmentedControl>
        </div>
      )}
      <div data-slot="data-table-columns-actions" className="flex flex-wrap gap-1">
        <Button
          variant="ghost"
          size="sm"
          focusableWhenDisabled
          disabled={found.every(({ id }) => shown.has(id))}
          onClick={() =>
            change(state.hidden.filter((id) => !found.some((column) => column.id === id)))
          }
        >
          {words.showAll}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          focusableWhenDisabled
          disabled={
            !found.some(({ id, hideable }) => hideable !== false && shown.has(id) && !isLast(id))
          }
          onClick={hideFound}
        >
          {words.hideAll}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          focusableWhenDisabled
          disabled={isSame(state, defaultState)}
          onClick={() => {
            table.setState(settingsOf(defaultState));
            onReset?.();
          }}
          className="ms-auto"
        >
          {words.reset}
        </Button>
      </div>
    </div>
  );
});

/** The list alone, for a drawer or a settings page: which columns are shown, their order and their pins. */
export const ColumnList = List as unknown as <Row>(
  props: ColumnListProps<Row> & RefAttributes<HTMLDivElement>,
) => ReactElement;

export interface DataTableColumnsOwnProps<Row>
  extends Omit<ColumnListOwnProps<Row>, "label" | "size"> {
  /** What the button says, and the name of what it opens. Default `"Columns"`. */
  label?: string | undefined;
  /** The height of the button, as Button's: 32, 40 or 44px. Default `"md"`. */
  size?: Density | undefined;
  /** For the number of hidden columns. Default: the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** On which side of the button the list opens, and along which edge. Default: below, at its end. */
  side?: ResponsivePopoverContentProps["side"] | undefined;
  align?: ResponsivePopoverContentProps["align"] | undefined;
}

export type DataTableColumnsProps<Row = unknown> = DataTableColumnsOwnProps<Row> &
  Omit<ButtonProps, keyof DataTableColumnsOwnProps<Row> | "children" | "render">;

const Columns = forwardRef<HTMLElement, DataTableColumnsProps>(function DataTableColumns(
  {
    table,
    reorder,
    pinning,
    search,
    density,
    onReset,
    label = "Columns",
    size = "md",
    labels,
    moveLabels,
    locale: localeProp,
    side,
    align = "end",
    variant = "outline",
    ...props
  },
  ref,
) {
  const words = { ...defaultLabels, ...labels };
  const { start, middle, end } = arrangeColumns(table.columns, table.state);
  const hidden = start.length + middle.length + end.length - table.visibleColumns.length;
  const count = new Intl.NumberFormat(useFormatLocale(localeProp)).format(hidden);
  return (
    <ResponsivePopover>
      <ResponsivePopoverTrigger
        ref={ref as ForwardedRef<HTMLButtonElement>}
        render={<Button variant={variant} size={size} data-slot="data-table-columns" {...props} />}
      >
        <Columns3Icon aria-hidden="true" data-slot="data-table-columns-icon" />
        {hidden > 0 ? (
          <>
            <span data-slot="data-table-columns-label" className="sr-only" suppressHydrationWarning>
              {words.hidden(label, count)}
            </span>
            <span aria-hidden="true" data-slot="data-table-columns-label">
              {label}
            </span>
            <Badge
              aria-hidden="true"
              variant="secondary"
              className="tabular-nums"
              suppressHydrationWarning
            >
              {count}
            </Badge>
          </>
        ) : (
          label
        )}
      </ResponsivePopoverTrigger>
      <ResponsivePopoverContent size="md" side={side} align={align}>
        <ResponsivePopoverHeader>
          <ResponsivePopoverTitle>{label}</ResponsivePopoverTitle>
        </ResponsivePopoverHeader>
        <ResponsivePopoverBody>
          <List
            table={table}
            reorder={reorder}
            pinning={pinning}
            search={search}
            density={density}
            onReset={onReset}
            label={label}
            size="sm"
            labels={labels}
            moveLabels={moveLabels}
          />
        </ResponsivePopoverBody>
      </ResponsivePopoverContent>
    </ResponsivePopover>
  );
});

/**
 * A button that opens the settings of a table's columns, and says how many are hidden. What people choose
 * is in the table's state, so a saved view and an address carry it.
 */
export const DataTableColumns = Columns as unknown as <Row>(
  // The button's own ref beside this one would leave room for a ref for a button only.
  props: Omit<DataTableColumnsProps<Row>, "ref"> & RefAttributes<HTMLElement>,
) => ReactElement;
