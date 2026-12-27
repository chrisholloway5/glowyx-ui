"use client";

import { cn } from "cn";
import { CheckIcon, LoaderCircleIcon, LockIcon, XIcon } from "lucide-react";
import {
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAttach } from "../../hooks/use-attach.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { type LateParts, useLateParts } from "../../lib/late-parts.js";
import { observeSize } from "../../lib/observe-size.js";
import { Checkbox } from "./checkbox.js";
import { Switch } from "./switch.js";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./table.js";

export interface PreferenceMatrixColumn {
  id: string;
  label: string;
  /** A small icon over the word. */
  icon?: ReactNode | undefined;
  /** A short line below the word. */
  description?: ReactNode | undefined;
  /** Takes the whole column out of use. What was chosen in it can still be read. */
  disabled?: boolean | undefined;
  /** Why the column is out of use, and what to do about it. It takes the place of the description. */
  reason?: ReactNode | undefined;
}

export interface PreferenceMatrixRow {
  id: string;
  label: string;
  /** A line below the label. */
  description?: ReactNode | undefined;
  /** The ids of the columns that this row has no cell for. */
  without?: readonly string[] | undefined;
}

export interface PreferenceMatrixGroup {
  id: string;
  label: string;
  rows: readonly PreferenceMatrixRow[];
}

/** What is on, by row and column. A missing entry is off. */
export type PreferenceMatrixValue = Readonly<Record<string, Readonly<Record<string, boolean>>>>;

/** One cell, as `row:column`. */
export type PreferenceMatrixCell = `${string}:${string}`;

export interface PreferenceMatrixChange {
  /** The row of the control that was used. `null` for the tick over a column. */
  row: string | null;
  /** The column of the control that was used. `null` for the tick of a row. */
  column: string | null;
  checked: boolean;
  /** Every cell that changed: one, or all that a tick in the head changed. */
  cells: readonly PreferenceMatrixCell[];
}

export interface PreferenceMatrixLabels {
  /** The name of a control. Default `"Email: Comments"`. */
  cell: (column: string, row: string) => string;
  /** The name of the tick over a column. Default `"Email: all"`. */
  toggleColumn: (column: string) => string;
  /** The name of the tick of a row. Default `"All: Comments"`. */
  toggleRow: (row: string) => string;
  /** What such a tick will do. Default `"Changes 3 settings"`. */
  changes: (count: number) => string;
  /** Said for a cell that isn't there. Default `"Not available"`. */
  notAvailable: string;
  /** Said for a cell that is on, with `readOnly`. Default `"On"`. */
  on: string;
  /** Said for a cell that is off, with `readOnly`. Default `"Off"`. */
  off: string;
  /** The heading over the ticks of whole columns in the list. Default `"All"`. */
  all: string;
}

export interface PreferenceMatrixOwnProps {
  /** What the table is about: its caption. */
  label: ReactNode;
  /** Whether the caption is seen. A screen reader reads it anyway. Default `true`. */
  showLabel?: boolean | undefined;
  columns: readonly PreferenceMatrixColumn[];
  /** The rows. With `groups` too, these come first. */
  rows?: readonly PreferenceMatrixRow[] | undefined;
  /** The rows under headings. A group without rows isn't drawn. */
  groups?: readonly PreferenceMatrixGroup[] | undefined;
  /** What is on, when you control it. */
  value?: PreferenceMatrixValue | undefined;
  /** What is on at the start. */
  defaultValue?: PreferenceMatrixValue | undefined;
  /** Runs with everything that is on now, and with what was changed. */
  onValueChange?:
    | ((value: PreferenceMatrixValue, details: PreferenceMatrixChange) => void)
    | undefined;
  /** What stands in the cells. Default `"checkbox"`. */
  control?: "checkbox" | "switch" | undefined;
  /** Cells that can't be changed, as `row:column`, each with the reason. */
  locks?: Readonly<Record<PreferenceMatrixCell, string>> | undefined;
  /** Adds a tick to each column's head that changes the whole column. Default `false`. */
  toggleColumn?: boolean | undefined;
  /** Adds a tick to each row's head that changes the whole row. Default `false`. */
  toggleRow?: boolean | undefined;
  /** The cells that are being saved, as `row:column`. They show it and can't be changed meanwhile. */
  pending?: readonly PreferenceMatrixCell[] | undefined;
  /** What went wrong, by the id of the row. It is shown in the row and read aloud once. */
  errors?: Readonly<Record<string, string | undefined>> | undefined;
  /** A table, a list, or by its own width: a list below 36rem. Default `"auto"`. */
  layout?: "auto" | "table" | "list" | undefined;
  /** The height of the rows. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** Takes every control out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** Shows what is on as signs in place of controls. Default `false`. */
  readOnly?: boolean | undefined;
  /** The level of the first headings in the list. In the table they are header cells. Default `3`. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
  /** The words it writes itself, for another language. */
  labels?: Partial<PreferenceMatrixLabels> | undefined;
}

export type PreferenceMatrixProps = PreferenceMatrixOwnProps &
  Omit<PartProps<"div">, keyof PreferenceMatrixOwnProps | "children" | "onChange">;

const defaultLabels: PreferenceMatrixLabels = {
  cell: (column, row) => `${column}: ${row}`,
  toggleColumn: (column) => `${column}: all`,
  toggleRow: (row) => `All: ${row}`,
  changes: (count) => (count === 1 ? "Changes 1 setting" : `Changes ${count} settings`),
  notAvailable: "Not available",
  on: "On",
  off: "Off",
  all: "All",
};

/**
 * The table and the list are the same elements, so what is focused stays focused when the width
 * changes, and the server needn't know it. Each class of the list stands here twice: always, and
 * below 36rem.
 */
const whenList = {
  table: {
    block: "",
    hidden: "",
    line: "",
    lock: "",
    head: "",
    headText: "",
    heading: "",
    row: "",
    rowHead: "",
    rowText: "min-w-32",
    cell: "",
    only: "hidden",
  },
  list: {
    block: "block",
    hidden: "hidden",
    line: "justify-between px-2 py-1",
    lock: "-me-1.5",
    head: "min-w-0 flex-row justify-between gap-4 px-2 py-1.5 text-start",
    headText: "flex-row flex-wrap items-center justify-start gap-x-2 text-start",
    heading: "block px-2 pt-3 pb-1",
    row: "block py-3 hover:bg-transparent",
    rowHead: "block w-auto py-0 pe-2 pb-1",
    rowText: "min-w-0",
    cell: "block px-0 py-0",
    only: "block",
  },
  auto: {
    block: "@max-xl/preference-matrix:block",
    hidden: "@max-xl/preference-matrix:hidden",
    line: "@max-xl/preference-matrix:justify-between @max-xl/preference-matrix:px-2 @max-xl/preference-matrix:py-1",
    lock: "@max-xl/preference-matrix:-me-1.5",
    head: "@max-xl/preference-matrix:min-w-0 @max-xl/preference-matrix:flex-row @max-xl/preference-matrix:justify-between @max-xl/preference-matrix:gap-4 @max-xl/preference-matrix:px-2 @max-xl/preference-matrix:py-1.5 @max-xl/preference-matrix:text-start",
    headText:
      "@max-xl/preference-matrix:flex-row @max-xl/preference-matrix:flex-wrap @max-xl/preference-matrix:items-center @max-xl/preference-matrix:justify-start @max-xl/preference-matrix:gap-x-2 @max-xl/preference-matrix:text-start",
    heading:
      "@max-xl/preference-matrix:block @max-xl/preference-matrix:px-2 @max-xl/preference-matrix:pt-3 @max-xl/preference-matrix:pb-1",
    row: "@max-xl/preference-matrix:block @max-xl/preference-matrix:py-3 @max-xl/preference-matrix:hover:bg-transparent",
    rowHead:
      "@max-xl/preference-matrix:block @max-xl/preference-matrix:w-auto @max-xl/preference-matrix:py-0 @max-xl/preference-matrix:pe-2 @max-xl/preference-matrix:pb-1",
    rowText: "min-w-32 @max-xl/preference-matrix:min-w-0",
    cell: "@max-xl/preference-matrix:block @max-xl/preference-matrix:px-0 @max-xl/preference-matrix:py-0",
    only: "hidden @max-xl/preference-matrix:block",
  },
};

const lineHeight = { sm: "min-h-9", md: "min-h-11" };
const headPadding = { sm: "py-1.5", md: "py-2.5" };

/** Ids of elements, which may hold no space. */
const idOf = (...parts: string[]) => parts.join("-").replace(/\s/g, "_");
/** For aria-describedby: those of the ids that are there. */
const list = (...ids: (string | false | undefined)[]) => ids.filter(Boolean).join(" ") || undefined;

const cellOf = (row: string, column: string): PreferenceMatrixCell => `${row}:${column}`;

/** On or off without a control: the lock or the reader's rights take the place of its frame. */
function Sign({ on }: { on: boolean }) {
  return on ? (
    <CheckIcon
      aria-hidden="true"
      data-slot="preference-matrix-sign"
      className="size-4 shrink-0 text-foreground"
    />
  ) : (
    <XIcon
      aria-hidden="true"
      data-slot="preference-matrix-sign"
      className="size-4 shrink-0 text-muted-foreground"
    />
  );
}

type TooltipParts = typeof import("./tooltip.js");
const tooltip: LateParts<TooltipParts> = { load: () => import("./tooltip.js") };

/**
 * A cell nobody can change. It takes the focus all the same, so that the reason can be found. The tooltip that
 * shows it weighs as much as the matrix, and comes after the page.
 */
function LockedCell({
  control,
  on,
  name,
  reason,
  reasonId,
  describedBy,
  asList,
  className,
}: {
  control: "checkbox" | "switch";
  on: boolean;
  name: string;
  reason: string;
  reasonId: string;
  describedBy: string | undefined;
  asList: boolean;
  className: string;
}) {
  const [open, setOpen] = useState(false);
  const { parts, ref, standIn } = useLateParts<TooltipParts, HTMLElement>(tooltip);
  const cell = {
    ref,
    role: control,
    "aria-checked": on,
    "aria-disabled": true,
    "aria-label": name,
    "aria-describedby": describedBy,
    tabIndex: 0,
    // A finger can't hover.
    onClick: parts ? () => setOpen(true) : standIn.onClick,
    "data-slot": "preference-matrix-lock",
    className: cn(
      "inline-flex h-8 min-w-8 shrink-0 cursor-default items-center justify-center gap-1 rounded-md px-1.5 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
      className,
    ),
    children: (
      <>
        <Sign on={on} />
        <LockIcon
          aria-hidden="true"
          data-slot="preference-matrix-lock-icon"
          className="size-3 shrink-0 text-muted-foreground"
        />
      </>
    ),
  };
  if (!parts) return <span {...cell} />;
  const { Tooltip, TooltipContent, TooltipTrigger } = parts;
  return (
    // The list has room for the reason itself.
    <Tooltip open={open && !asList} onOpenChange={setOpen}>
      <TooltipTrigger
        {...cell}
        closeOnClick={false}
        onBlur={() => setOpen(false)}
        render={<span />}
      />
      <TooltipContent id={`${reasonId}-tip`}>{reason}</TooltipContent>
    </Tooltip>
  );
}

/**
 * Settings with two sides, such as which news comes by which way, or who may do what: a table of
 * ticks or switches, and a list where the table has no room. Saving each change is up to you.
 */
export const PreferenceMatrix = forwardRef<HTMLDivElement, PreferenceMatrixProps>(
  function PreferenceMatrix(
    {
      label,
      showLabel = true,
      columns,
      rows = [],
      groups = [],
      value: valueProp,
      defaultValue = {},
      onValueChange,
      control = "checkbox",
      locks,
      toggleColumn = false,
      toggleRow = false,
      pending = [],
      errors,
      layout = "auto",
      size = "md",
      disabled = false,
      readOnly = false,
      headingLevel = 3,
      labels,
      ...props
    },
    ref,
  ) {
    const words = { ...defaultLabels, ...labels };
    const id = useId();
    const [own, setOwn] = useState(defaultValue);
    const value = valueProp ?? own;
    const css = whenList[layout];

    // What the container query does, for the roles: the styles are asked, so the two can't differ.
    const table = useRef<HTMLTableElement>(null);
    const [narrow, setNarrow] = useState(false);
    useAttach(
      table,
      useCallback(
        (element: HTMLTableElement) =>
          layout === "auto"
            ? observeSize(element, () => setNarrow(getComputedStyle(element).display === "block"))
            : undefined,
        [layout],
      ),
    );
    const asList = layout === "list" || (layout === "auto" && narrow);
    /** In the list the header cells are headings, and the rest of the table is no table any more. */
    const heading = (level: number) =>
      asList ? { role: "heading", "aria-level": Math.min(level, 6) } : {};
    const plain = asList ? { role: "none" } : {};

    const sections = [
      { id: "", label: "", rows },
      ...groups.map((group) => ({ ...group, id: `group-${group.id}` })),
    ].filter((section) => section.rows.length > 0);
    const allRows = sections.flatMap((section) => section.rows);

    const isOn = (row: string, column: string) => value[row]?.[column] === true;
    const hasCell = (row: PreferenceMatrixRow, column: string) => !row.without?.includes(column);
    const mayChange = (row: PreferenceMatrixRow, column: PreferenceMatrixColumn) =>
      !disabled &&
      !column.disabled &&
      hasCell(row, column.id) &&
      locks?.[cellOf(row.id, column.id)] === undefined;
    const isSaving = (row: string, column: string) => pending.includes(cellOf(row, column));

    type Place = { row: string; column: string };
    const change = (places: readonly Place[], checked: boolean, from: Partial<Place>) => {
      const next: Record<string, Readonly<Record<string, boolean>>> = { ...value };
      for (const { row, column } of places) next[row] = { ...next[row], [column]: checked };
      if (valueProp === undefined) setOwn(next);
      onValueChange?.(next, {
        row: from.row ?? null,
        column: from.column ?? null,
        checked,
        cells: places.map(({ row, column }) => cellOf(row, column)),
      });
    };

    /** The tick over a column or before a row. It shows every cell, and changes those it may. */
    const parentTick = (
      name: string,
      cells: readonly { row: PreferenceMatrixRow; column: PreferenceMatrixColumn }[],
      from: Partial<Place>,
    ) => {
      const there = cells.filter(({ row, column }) => hasCell(row, column.id));
      const open = there.filter(({ row, column }) => mayChange(row, column));
      const free = open.filter(({ row, column }) => !isSaving(row.id, column.id));
      // Not out of use: it was often this tick that set off the saving, and it has the focus.
      const waiting = open.length > 0 && free.length === 0;
      const on = there.filter(({ row, column }) => isOn(row.id, column.id));
      const target = !free.every(({ row, column }) => isOn(row.id, column.id));
      const changed = free
        .map(({ row, column }) => ({ row: row.id, column: column.id }))
        .filter(({ row, column }) => isOn(row, column) !== target);
      const hint = idOf(id, "all", from.row ?? "", from.column ?? "");
      return (
        <span
          data-slot="preference-matrix-toggle-all"
          className="relative inline-flex shrink-0 items-center"
        >
          <Checkbox
            // 24px to a finger, with the look of the others.
            className="before:absolute before:-inset-1"
            aria-label={name}
            aria-describedby={changed.length > 0 ? hint : undefined}
            checked={there.length > 0 && on.length === there.length}
            indeterminate={on.length > 0 && on.length < there.length}
            aria-busy={waiting || undefined}
            disabled={open.length === 0}
            readOnly={waiting}
            onCheckedChange={() => change(changed, target, from)}
          />
          <span id={hint} hidden>
            {words.changes(changed.length)}
          </span>
        </span>
      );
    };

    const reasonOf = (column: PreferenceMatrixColumn) =>
      column.disabled && column.reason ? column.reason : undefined;
    const headInList =
      (toggleColumn && !readOnly) ||
      columns.some((column) => reasonOf(column) ?? column.description);

    // Said once when it comes up, since the focus stays on the control.
    const [spoken, setSpoken] = useState("");
    const told = useRef(errors);
    // eslint-disable-next-line -- what it depends on is chosen on purpose
    useEffect(() => {
      const before = told.current;
      told.current = errors;
      if (before === errors) return;
      const fresh = allRows.filter(
        (row) => errors?.[row.id] && errors[row.id] !== before?.[row.id],
      );
      const gone = Object.values(errors ?? {}).every((error) => !error);
      if (fresh.length > 0) {
        setSpoken(fresh.map((row) => `${row.label}: ${errors?.[row.id]}`).join(" "));
      } else if (gone) setSpoken("");
    });

    const renderCell = (row: PreferenceMatrixRow, column: PreferenceMatrixColumn) => {
      const cell = cellOf(row.id, column.id);
      const on = isOn(row.id, column.id);
      const reason = locks?.[cell];
      const reasonId = idOf(id, "lock", cell);
      const errorId = errors?.[row.id] ? idOf(id, "error", row.id) : undefined;
      const name = words.cell(column.label, row.label);
      const line = cn(
        // The gap has room for the sign of a cell that is being saved.
        "flex w-full items-center justify-center gap-7 px-3",
        lineHeight[size],
        css.line,
      );
      const isLocked = reason !== undefined && !readOnly;
      const title = (
        <span
          data-slot="preference-matrix-cell-label"
          className={cn("min-w-0 text-foreground", css.only)}
        >
          <span
            data-slot="preference-matrix-cell-name"
            className="wrap-break-word flex items-center gap-2 [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-muted-foreground"
          >
            {column.icon}
            <span data-slot="preference-matrix-cell-word" className="min-w-0">
              {column.label}
            </span>
          </span>
          {isLocked && (
            <span
              id={reasonId}
              data-slot="preference-matrix-reason"
              className={cn(
                "wrap-break-word block text-muted-foreground text-xs",
                column.icon != null && "ps-6",
              )}
            >
              {reason}
            </span>
          )}
        </span>
      );

      if (!hasCell(row, column.id)) {
        return (
          <div data-slot="preference-matrix-cell" className={line}>
            {title}
            <span
              aria-hidden="true"
              data-slot="preference-matrix-dash"
              className="w-4 text-center text-muted-foreground"
            >
              –
            </span>
            <span data-slot="preference-matrix-hidden-text" className="sr-only">
              {words.notAvailable}
            </span>
          </div>
        );
      }
      if (readOnly) {
        return (
          <div data-slot="preference-matrix-cell" className={line}>
            {title}
            <Sign on={on} />
            <span data-slot="preference-matrix-hidden-text" className="sr-only">
              {on ? words.on : words.off}
            </span>
          </div>
        );
      }
      if (isLocked) {
        return (
          <div data-slot="preference-matrix-cell" className={line}>
            {title}
            <LockedCell
              control={control}
              on={on}
              name={name}
              reason={reason}
              reasonId={reasonId}
              describedBy={list(reasonId, errorId)}
              asList={asList}
              className={css.lock}
            />
          </div>
        );
      }
      const saving = isSaving(row.id, column.id);
      const Control = control === "switch" ? Switch : Checkbox;
      const off = disabled || column.disabled === true;
      return (
        // The whole cell is the target, also beside a head of several lines, and in the list the line.
        // biome-ignore lint/a11y/noLabelWithoutControl: the control inside has a name of its own
        <label
          data-slot="preference-matrix-cell"
          className={cn(
            line,
            "before:absolute before:inset-0",
            !off && !saving && "cursor-(--glowyx-cursor-action,pointer)",
          )}
        >
          {title}
          <span data-slot="preference-matrix-control" className="relative inline-flex">
            {saving && (
              <LoaderCircleIcon
                aria-hidden="true"
                data-slot="preference-matrix-saving"
                className="absolute inset-y-0 end-full me-2 my-auto size-3.5 animate-spin text-muted-foreground motion-reduce:animate-none"
              />
            )}
            <Control
              aria-label={name}
              aria-describedby={list(
                reasonOf(column) != null && idOf(id, "reason", column.id),
                errorId,
              )}
              aria-busy={saving || undefined}
              checked={on}
              disabled={off}
              readOnly={saving}
              onCheckedChange={(checked) =>
                change([{ row: row.id, column: column.id }], checked, {
                  row: row.id,
                  column: column.id,
                })
              }
            />
          </span>
        </label>
      );
    };

    const content = (
      <>
        <span data-slot="preference-matrix-live" aria-live="polite" className="sr-only">
          {spoken}
        </span>
        <Table
          ref={table}
          className={css.block}
          {...(asList && { role: "group", "aria-labelledby": `${id}-label` })}
        >
          <TableCaption
            id={`${id}-label`}
            className={cn("px-2", css.block, !showLabel && "sr-only")}
          >
            {label}
          </TableCaption>
          <TableHeader className={headInList ? css.block : css.hidden} {...plain}>
            <TableRow className={cn("hover:bg-transparent", css.row)} {...plain}>
              <TableCell
                className={cn(
                  "px-2 font-medium",
                  css.block,
                  (!toggleColumn || readOnly) && css.hidden,
                )}
                {...heading(headingLevel)}
              >
                <span data-slot="preference-matrix-all" className={css.only}>
                  {words.all}
                </span>
              </TableCell>
              {columns.map((column) => {
                const reason = reasonOf(column);
                const text = reason ?? column.description;
                return (
                  <TableHead
                    key={column.id}
                    scope="col"
                    abbr={column.label}
                    className={cn(
                      "h-auto whitespace-normal px-0 text-center align-bottom",
                      css.block,
                      // In the list only those that say or do something.
                      text == null && (!toggleColumn || readOnly) && css.hidden,
                    )}
                    {...plain}
                  >
                    <div
                      data-slot="preference-matrix-head"
                      className={cn(
                        "flex min-w-16 flex-col items-center gap-2 px-2 pb-2.5 @2xl/preference-matrix:min-w-24",
                        text != null && "min-w-24 @2xl/preference-matrix:min-w-32",
                        css.head,
                      )}
                    >
                      <div
                        data-slot="preference-matrix-head-text"
                        className={cn(
                          "flex min-w-0 flex-col items-center gap-1 [&>svg]:size-4 [&>svg]:shrink-0",
                          css.headText,
                        )}
                      >
                        {column.icon}
                        <span
                          data-slot="preference-matrix-column-label"
                          className="wrap-break-word min-w-0"
                        >
                          {column.label}
                        </span>
                        {text != null && (
                          <span
                            id={reason != null ? idOf(id, "reason", column.id) : undefined}
                            data-slot="preference-matrix-description"
                            className="wrap-break-word min-w-0 font-normal text-xs"
                          >
                            {text}
                          </span>
                        )}
                      </div>
                      {toggleColumn &&
                        !readOnly &&
                        parentTick(
                          words.toggleColumn(column.label),
                          allRows.map((row) => ({ row, column })),
                          { column: column.id },
                        )}
                    </div>
                  </TableHead>
                );
              })}
            </TableRow>
          </TableHeader>
          {sections.map((section) => (
            <TableBody
              key={section.id}
              className={cn("border-border border-b last:border-b-0", css.block)}
              {...plain}
            >
              {section.label && (
                <TableRow className={cn("border-b-0 hover:bg-transparent", css.block)} {...plain}>
                  <TableHead
                    scope="rowgroup"
                    colSpan={columns.length + 1}
                    className={cn(
                      "wrap-break-word h-auto whitespace-normal px-2 pt-5 pb-1.5 font-semibold text-foreground text-xs",
                      css.heading,
                    )}
                    {...heading(headingLevel)}
                  >
                    {section.label}
                  </TableHead>
                </TableRow>
              )}
              {section.rows.map((row) => {
                const error = errors?.[row.id];
                return (
                  <TableRow
                    key={row.id}
                    data-slot="preference-matrix-row"
                    className={cn("hover:bg-muted/50", css.row)}
                    {...plain}
                  >
                    <TableHead
                      scope="row"
                      className={cn(
                        "h-auto w-full whitespace-normal ps-2 pe-3 font-normal text-foreground",
                        headPadding[size],
                        css.rowHead,
                      )}
                      {...plain}
                    >
                      <div
                        data-slot="preference-matrix-row-head"
                        className="flex items-start gap-3"
                      >
                        {toggleRow && !readOnly && (
                          <span
                            data-slot="preference-matrix-row-tick"
                            className="flex h-5 items-center"
                          >
                            {parentTick(
                              words.toggleRow(row.label),
                              columns.map((column) => ({ row, column })),
                              { row: row.id },
                            )}
                          </span>
                        )}
                        <div
                          data-slot="preference-matrix-row-text"
                          // Many columns would leave it one word wide.
                          className={cn("wrap-break-word", css.rowText)}
                        >
                          <span
                            data-slot="preference-matrix-row-label"
                            className="font-medium"
                            {...heading(section.label ? headingLevel + 1 : headingLevel)}
                          >
                            {row.label}
                          </span>
                          {row.description != null && (
                            <span
                              data-slot="preference-matrix-description"
                              className="block text-muted-foreground text-xs"
                            >
                              {row.description}
                            </span>
                          )}
                          {error && (
                            <span
                              id={idOf(id, "error", row.id)}
                              data-slot="preference-matrix-error"
                              className="block text-destructive text-xs forced-colors:font-semibold"
                            >
                              {error}
                            </span>
                          )}
                        </div>
                      </div>
                    </TableHead>
                    {columns.map((column) => (
                      <TableCell
                        key={column.id}
                        className={cn("relative px-0 py-0", css.cell)}
                        {...plain}
                      >
                        {renderCell(row, column)}
                      </TableCell>
                    ))}
                  </TableRow>
                );
              })}
            </TableBody>
          ))}
        </Table>
      </>
    );

    return usePart(
      "div",
      "preference-matrix",
      "@container/preference-matrix relative w-full min-w-0 text-sm",
      { ...props, children: content },
      ref as ForwardedRef<HTMLElement>,
      { "data-size": size, "data-layout": layout },
    );
  },
);
