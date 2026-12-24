"use client";

import {
  Checkbox,
  IconButton,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableSortButton,
  useGridCells,
} from "glowyx-ui";
import { Minus, Plus } from "lucide-react";
import { useState } from "react";

const start = [
  { id: "rope", name: "Climbing rope", count: 6, packed: true },
  { id: "tent", name: "Tent for four", count: 2, packed: false },
  { id: "stove", name: "Gas stove", count: 3, packed: false },
  { id: "lamp", name: "Head torch", count: 12, packed: true },
];
type Thing = (typeof start)[number];

const cell = "focus:outline-2 focus:-outline-offset-2 focus:outline-ring";

export default function UseGridCellsWithControls() {
  const [things, setThings] = useState(start);
  const [sort, setSort] = useState<"ascending" | "descending">("ascending");
  const rows = [...things].sort(
    (a, b) => a.name.localeCompare(b.name, "en") * (sort === "ascending" ? 1 : -1),
  );
  const { gridProps, cellProps } = useGridCells({
    rowCount: rows.length,
    columnCount: 3,
    headerRow: true,
  });
  const change = (id: string, part: Partial<Thing>) =>
    setThings((now) => now.map((thing) => (thing.id === id ? { ...thing, ...part } : thing)));

  return (
    <Table {...gridProps} containerClassName="max-w-lg">
      <TableCaption>Packing list</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead sort={sort} {...cellProps({ row: -1, column: 0 })} className={cell}>
            <TableSortButton
              onClick={() => setSort(sort === "ascending" ? "descending" : "ascending")}
            >
              Thing
            </TableSortButton>
          </TableHead>
          <TableHead {...cellProps({ row: -1, column: 1 })} className={cell}>
            Packed
          </TableHead>
          <TableHead {...cellProps({ row: -1, column: 2 })} className={cell}>
            How many
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map(({ id, name, count, packed }, row) => (
          <TableRow key={id}>
            <TableHead
              scope="row"
              {...cellProps({ row, column: 0 })}
              className={`${cell} text-foreground`}
            >
              {name}
            </TableHead>
            {/* One control: it takes the focus of its cell. */}
            <TableCell {...cellProps({ row, column: 1 })} className={cell}>
              <Checkbox
                aria-label={`${name} packed`}
                checked={packed}
                onCheckedChange={(checked) => change(id, { packed: checked })}
              />
            </TableCell>
            {/* Two: Enter goes in, Escape comes back. */}
            <TableCell {...cellProps({ row, column: 2 })} className={cell}>
              <span className="flex items-center gap-2">
                <IconButton
                  size="sm"
                  variant="outline"
                  label={`One ${name} less`}
                  disabled={count === 0}
                  onClick={() => change(id, { count: count - 1 })}
                >
                  <Minus />
                </IconButton>
                <span className="min-w-6 text-center tabular-nums">{count}</span>
                <IconButton
                  size="sm"
                  variant="outline"
                  label={`One ${name} more`}
                  onClick={() => change(id, { count: count + 1 })}
                >
                  <Plus />
                </IconButton>
              </span>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
