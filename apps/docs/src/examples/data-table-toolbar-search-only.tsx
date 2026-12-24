"use client";

import {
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

const plants = [
  { name: "Lavender", light: "Full sun" },
  { name: "Fern", light: "Shade" },
  { name: "Sage", light: "Full sun" },
  { name: "Hosta", light: "Half shade" },
];

export default function DataTableToolbarSearchOnly() {
  const [search, setSearch] = useState("");
  const found = plants.filter(({ name }) => name.toLowerCase().includes(search.toLowerCase()));
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <DataTableToolbar size="sm">
        <DataTableSearch label="Search plants" value={search} onValueChange={setSearch} />
      </DataTableToolbar>
      <Table size="sm" aria-label="Plants">
        <TableHeader>
          <TableRow>
            <TableHead>Plant</TableHead>
            <TableHead>Light</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {found.map(({ name, light }) => (
            <TableRow key={name}>
              <TableCell>{name}</TableCell>
              <TableCell>{light}</TableCell>
            </TableRow>
          ))}
          {found.length === 0 && (
            <TableRow>
              <TableCell colSpan={2} className="text-center text-muted-foreground">
                No plants found
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
