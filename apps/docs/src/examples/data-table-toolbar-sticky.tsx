"use client";

import {
  DataTableActions,
  DataTableRefresh,
  DataTableSearch,
  DataTableToolbar,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";
import { useState } from "react";

const readings = Array.from({ length: 24 }, (_, hour) => ({
  time: `${String(hour).padStart(2, "0")}:00`,
  water: `${(1.8 + Math.sin(hour / 4) * 0.6).toFixed(2)} m`,
}));

export default function DataTableToolbarSticky() {
  const [search, setSearch] = useState("");
  return (
    // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls, so the keyboard has to reach it
    <section aria-label="Readings" tabIndex={0} className="h-80 w-full max-w-lg overflow-y-auto">
      <DataTableToolbar sticky>
        <DataTableSearch label="Find an hour" value={search} onValueChange={setSearch} />
        <DataTableActions>
          <DataTableRefresh
            onRefresh={() => new Promise<void>((resolve) => setTimeout(resolve, 900))}
          />
        </DataTableActions>
      </DataTableToolbar>
      <Table stickyHeader="page" aria-label="Water level">
        <TableHeader>
          <TableRow>
            <TableHead>Time</TableHead>
            <TableHead numeric>Water level</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {readings
            .filter(({ time }) => time.includes(search))
            .map(({ time, water }) => (
              <TableRow key={time}>
                <TableCell>{time}</TableCell>
                <TableCell numeric>{water}</TableCell>
              </TableRow>
            ))}
        </TableBody>
      </Table>
    </section>
  );
}
