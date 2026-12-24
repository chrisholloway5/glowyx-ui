"use client";

import {
  type DataColumn,
  DataTablePagination,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useDataTable,
} from "glowyx-ui";

interface Seed {
  id: string;
  name: string;
  packets: number;
}

const kinds = ["Carrot", "Beetroot", "Lettuce", "Spinach", "Leek", "Radish", "Chard", "Kale"];
const months = ["early", "summer", "autumn", "winter"];
const seeds: Seed[] = Array.from({ length: 160 }, (_, index) => ({
  id: String(2001 + index),
  name: `${kinds[index % kinds.length]}, ${months[Math.floor(index / 8) % months.length]}`,
  packets: (index * 17) % 90,
}));
const columns: DataColumn<Seed>[] = [
  { id: "id", header: "Number" },
  { id: "name", header: "Seed" },
  { id: "packets", header: "Packets", align: "end" },
];

export default function DataTablePaginationSticky() {
  const table = useDataTable({
    rows: seeds,
    columns,
    getRowId: (seed) => seed.id,
    defaultState: { pageSize: 25 },
  });

  return (
    // It stays at the foot of what scrolls: here a box, else the window.
    <section
      aria-label="Seeds in store"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: what scrolls has to be reachable by keyboard
      tabIndex={0}
      className="h-96 w-full max-w-2xl overflow-y-auto rounded-md border border-border px-4"
    >
      <Table aria-label="Seeds in store">
        <TableHeader>
          <TableRow>
            <TableHead>Number</TableHead>
            <TableHead>Seed</TableHead>
            <TableHead numeric>Packets</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {table.pageRows.map((seed) => (
            <TableRow key={seed.id}>
              <TableCell className="tabular-nums">{seed.id}</TableCell>
              <TableCell>{seed.name}</TableCell>
              <TableCell numeric>{seed.packets}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <DataTablePagination
        table={table}
        label="Pages of seeds"
        sticky
        size="sm"
        variant="compact"
        pageSizes={[25, 50, 100]}
      />
    </section>
  );
}
