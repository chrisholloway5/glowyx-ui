"use client";

import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useGridCells,
} from "glowyx-ui";

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
const branches = [
  { name: "Harbour", sold: [42, 38, 51, 60, 74, 88] },
  { name: "Old mill", sold: [30, 33, 29, 41, 45, 52] },
  { name: "Station", sold: [65, 61, 70, 68, 72, 79] },
  { name: "University", sold: [18, 55, 58, 49, 53, 24] },
  { name: "Airport", sold: [90, 84, 97, 102, 110, 131] },
];

/** The active cell has a frame, also after a click. Marked ones have a tint, which a system's own colours replace. */
const cell =
  "relative cursor-cell select-none focus:outline-2 focus:-outline-offset-2 focus:outline-ring data-selected:bg-primary/12 forced-colors:data-selected:bg-[Highlight] forced-colors:data-selected:text-[HighlightText] forced-colors:data-selected:focus:outline-[HighlightText] forced-colors:data-selected:forced-color-adjust-none";

const handle =
  "absolute z-1 hidden size-6 place-items-center pointer-coarse:grid before:size-3 before:rounded-full before:border-2 before:border-background before:bg-primary";

export default function UseGridCellsPlainGrid() {
  const { gridProps, cellProps, handleProps, range } = useGridCells({
    rowCount: branches.length,
    columnCount: months.length,
    selection: "range",
    defaultRange: { start: { row: 1, column: 3 }, end: { row: 3, column: 5 } },
    pageRows: 3,
  });
  const marked = range
    ? branches
        .slice(range.start.row, range.end.row + 1)
        .flatMap(({ sold }) => sold.slice(range.start.column, range.end.column + 1))
    : [];

  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <Table {...gridProps} lines="grid" surface="card">
        <TableCaption>Bicycles rented</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Branch</TableHead>
            {months.map((month) => (
              <TableHead key={month} numeric>
                {month}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {branches.map(({ name, sold }, row) => (
            <TableRow key={name}>
              <TableHead scope="row">{name}</TableHead>
              {sold.map((count, column) => (
                <TableCell
                  key={months[column]}
                  numeric
                  {...cellProps({ row, column })}
                  className={cell}
                >
                  {count}
                  {range?.start.row === row && range.start.column === column && (
                    <span {...handleProps("start")} className={`${handle} -start-3 -top-3`} />
                  )}
                  {range?.end.row === row && range.end.column === column && (
                    <span {...handleProps("end")} className={`${handle} -end-3 -bottom-3`} />
                  )}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <p role="status" className="text-muted-foreground text-sm tabular-nums">
        {marked.length > 1
          ? `${marked.length} cells, ${marked.reduce((sum, count) => sum + count, 0)} rentals`
          : "Mark some cells to add them up."}
      </p>
    </div>
  );
}
