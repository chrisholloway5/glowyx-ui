"use client";

import {
  Checkbox,
  type DataColumn,
  type DataTableModel,
  LocalTime,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableSortButton,
  useAnnounce,
  useHotkey,
} from "glowyx-ui";
import { type MouseEvent, type ReactNode, useRef } from "react";
import type { Answer } from "@/lib/use-answer";
import { Failure } from "./failure";

export interface RecordsTableProps<Row> {
  table: DataTableModel<Row>;
  /** What it lists, for screen readers: "Orders". */
  label: string;
  /** What each row is called: "Order 58213". */
  nameOf: (row: Row) => string;
  /** Draws a cell. The first one holds the link that opens the row. `undefined` writes the column's own value. */
  cell: (row: Row, column: string) => ReactNode;
  /** Classes for a column, such as those that take it away on a phone. */
  classes?: Readonly<Record<string, string>>;
  /** A bar at the start of a row that waits for somebody. */
  toneOf?: (row: Row) => "default" | "warning" | "error";
  answer: Pick<Answer<unknown>, "status" | "error" | "refetch" | "refetching">;
  /** What stands there without a row. */
  empty: ReactNode;
  /** Whether single letters move through the rows. */
  letters: boolean;
  /** What J and K go to in each row. By default the link that opens it. */
  start?: string;
}

const edges = "first:ps-4 last:pe-4 lg:first:ps-6 lg:last:pe-6";
/** The link that opens a row, wherever its cell puts it. */
export const OPENS = "data-opens-row";
const OPENING = `a[${OPENS}]`;

/** What stands in a column that nobody has drawn yet: what it is sorted by, or the field of its name. */
function plain<Row>(row: Row, { id, value }: DataColumn<Row>): ReactNode {
  const found: unknown = value ? value(row) : (row as Record<string, unknown>)[id];
  return found instanceof Date ? <LocalTime value={found} /> : found == null ? null : String(found);
}

/**
 * A table from edge to edge, whose head stays. J and K go through its rows, X ticks one, and a press
 * anywhere in a row opens it.
 */
export function RecordsTable<Row>({
  table,
  label,
  nameOf,
  cell,
  classes = {},
  toneOf,
  answer,
  empty,
  letters,
  start = OPENING,
}: RecordsTableProps<Row>) {
  const body = useRef<HTMLTableSectionElement>(null);
  const { announce, region } = useAnnounce();
  const { visibleColumns, pageRows, state, selectionMode } = table;
  const [sort] = state.sort;
  const selects = selectionMode === "multiple";
  const width = visibleColumns.length + (selects ? 1 : 0);

  const opens = start === OPENING;
  const links = () => [...(body.current?.querySelectorAll<HTMLElement>(start) ?? [])];
  const here = () =>
    links().findIndex((link) => link.closest("tr")?.contains(document.activeElement));
  const step = (by: number) => {
    const all = links();
    const at = here();
    all[
      at < 0 ? (by > 0 ? 0 : all.length - 1) : Math.min(all.length - 1, Math.max(0, at + by))
    ]?.focus();
  };
  useHotkey(letters ? "j" : null, () => step(1), { repeat: true });
  useHotkey(letters ? "k" : null, () => step(-1), { repeat: true });
  useHotkey(letters && selects ? "x" : null, () => {
    const row = pageRows[here()];
    if (!row) return;
    announce(`${nameOf(row)} ${table.isSelected(row) ? "not ticked" : "ticked"}`);
    table.toggleRow(table.getRowId(row));
  });

  function open(event: MouseEvent<HTMLTableRowElement>) {
    const target = event.target as Element;
    if (target.closest("a, button, input, label, [role=checkbox], [role=button]")) return;
    // Somebody marks a text to copy it.
    if (window.getSelection()?.toString()) return;
    event.currentTarget.querySelector<HTMLElement>(OPENING)?.click();
  }

  if (answer.status === "error") return <Failure of={answer} />;
  if (answer.status === "success" && pageRows.length === 0) return <>{empty}</>;

  return (
    // Its columns go by the room that it has, which a sidebar and large letters take from it.
    <div className="@container/records">
      <Table
        aria-label={label}
        aria-busy={answer.status === "pending" || answer.refetching}
        size="sm"
        stickyHeader="page"
        containerClassName="rounded-none"
      >
        <TableHeader>
          <TableRow>
            {selects && (
              <TableHead className={`w-9 ${edges}`}>
                <Checkbox
                  aria-label="Tick this page"
                  checked={table.pageSelection === "all"}
                  indeterminate={table.pageSelection === "some"}
                  onCheckedChange={(checked) => table.togglePage(checked)}
                />
              </TableHead>
            )}
            {visibleColumns.map(({ id, header, align, sortable }) => (
              <TableHead
                key={id}
                numeric={align === "end"}
                sort={sort?.column === id ? sort.direction : undefined}
                className={`${edges} ${classes[id] ?? ""}`}
              >
                {sortable ? (
                  <TableSortButton onClick={() => table.toggleSort(id)}>{header}</TableSortButton>
                ) : (
                  header
                )}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody ref={body}>
          {answer.status === "pending"
            ? Array.from({ length: 20 }, (_, at) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: grey lines have nothing else
                <TableRow key={at}>
                  <TableCell colSpan={width} className={edges}>
                    {/* As high as a line, so that no row moves when they come. */}
                    <span className="flex h-[1lh] items-center">
                      <Skeleton className="h-3.5" style={{ width: `${88 - ((at * 17) % 40)}%` }} />
                    </span>
                  </TableCell>
                </TableRow>
              ))
            : pageRows.map((row) => {
                const id = table.getRowId(row);
                return (
                  <TableRow
                    key={id}
                    tone={toneOf?.(row) ?? "default"}
                    data-selected={selects && table.isSelected(row)}
                    onClick={opens ? open : undefined}
                    className={`hover:bg-muted/60 has-[:focus-visible]:bg-muted ${opens ? "cursor-pointer" : ""}`}
                  >
                    {selects && (
                      <TableCell className={edges}>
                        <Checkbox
                          aria-label={`Tick ${nameOf(row)}`}
                          checked={table.isSelected(row)}
                          onCheckedChange={(checked) => table.toggleRow(id, checked)}
                        />
                      </TableCell>
                    )}
                    {visibleColumns.map((column) => {
                      const look = `${edges} ${classes[column.id] ?? ""}`;
                      const drawn = cell(row, column.id);
                      const shown = drawn === undefined ? plain(row, column) : drawn;
                      return column.rowHeader ? (
                        <TableHead
                          key={column.id}
                          scope="row"
                          className={`font-normal text-foreground ${look}`}
                        >
                          {shown}
                        </TableHead>
                      ) : (
                        <TableCell
                          key={column.id}
                          numeric={column.align === "end"}
                          className={look}
                        >
                          {shown}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                );
              })}
        </TableBody>
      </Table>
      {region}
    </div>
  );
}
