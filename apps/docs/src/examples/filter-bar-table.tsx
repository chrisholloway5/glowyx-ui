"use client";

import {
  FilterBar,
  type QueryCondition,
  type QueryField,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  testQuery,
} from "glowyx-ui";
import { useState } from "react";

interface Trail {
  name: string;
  region: "coast" | "hills" | "forest";
  length: number;
  dogs: boolean;
}

const trails: Trail[] = [
  { name: "Heron Loop", region: "coast", length: 4, dogs: true },
  { name: "Ridge Path", region: "hills", length: 17, dogs: false },
  { name: "Old Mill Way", region: "forest", length: 9, dogs: true },
  { name: "Granite Steps", region: "hills", length: 12, dogs: true },
  { name: "Fern Hollow", region: "forest", length: 6, dogs: false },
];
const regions = { coast: "Coast", hills: "Hills", forest: "Forest" };

const fields: QueryField[] = [
  {
    id: "region",
    label: "Region",
    kind: "choice",
    options: Object.entries(regions).map(([value, label]) => ({ value, label })),
  },
  { id: "length", label: "Length in km", kind: "number" },
  { id: "dogs", label: "Dogs allowed", kind: "boolean" },
  { id: "name", label: "Name", kind: "text" },
];

export default function FilterBarTable() {
  const [filters, setFilters] = useState<QueryCondition[]>([
    { id: "1", field: "region", operator: "is", value: ["hills", "forest"] },
    { id: "2", field: "length", operator: "less", value: 15 },
  ]);
  const shown = trails.filter((trail) => testQuery(filters, trail, fields));

  return (
    <div className="flex w-full max-w-xl flex-col gap-4">
      <FilterBar fields={fields} value={filters} onValueChange={setFilters} size="sm" />
      <Table>
        <TableCaption>
          {shown.length} of {trails.length} trails
        </TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Trail</TableHead>
            <TableHead>Region</TableHead>
            <TableHead>Dogs</TableHead>
            <TableHead numeric>Length</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {shown.map(({ name, region, length, dogs }) => (
            <TableRow key={name}>
              <TableHead scope="row" className="font-normal text-foreground">
                {name}
              </TableHead>
              <TableCell>{regions[region]}</TableCell>
              <TableCell>{dogs ? "Allowed" : "Not allowed"}</TableCell>
              <TableCell numeric>{length} km</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
