"use client";

import {
  type DataColumn,
  DataTableFilters,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useDataTable,
} from "glowyx-ui";

interface Plant {
  id: string;
  name: string;
  light: string;
  height: number;
  evergreen: boolean;
}

const plants: Plant[] = [
  { id: "1", name: "Lavender", light: "Sun", height: 60, evergreen: true },
  { id: "2", name: "Hosta", light: "Shade", height: 50, evergreen: false },
  { id: "3", name: "Foxglove", light: "Half shade", height: 150, evergreen: false },
  { id: "4", name: "Thyme", light: "Sun", height: 15, evergreen: true },
  { id: "5", name: "Hellebore", light: "Shade", height: 40, evergreen: true },
  { id: "6", name: "Hollyhock", light: "Sun", height: 220, evergreen: false },
  { id: "7", name: "Bugle", light: "Half shade", height: 20, evergreen: true },
  { id: "8", name: "Sage", light: "Sun", height: 70, evergreen: true },
];
const columns: DataColumn<Plant>[] = [
  { id: "name", header: "Plant" },
  { id: "light", header: "Light", filter: "choice" },
  { id: "height", header: "Height in cm", align: "end", filter: "number" },
  { id: "evergreen", header: "Evergreen", filter: "boolean" },
];

export default function DataTableFiltersSidePanel() {
  const table = useDataTable({ rows: plants, columns, getRowId: (plant) => plant.id });

  return (
    // The panel becomes a button with a drawer where the two no longer stand side by side.
    <div className="grid w-full gap-x-8 gap-y-4 md:grid-cols-[13rem_minmax(0,1fr)]">
      <DataTableFilters table={table} layout="panel" size="sm" label="Filter plants" />
      <Table aria-label="Plants">
        <TableHeader>
          <TableRow>
            <TableHead>Plant</TableHead>
            <TableHead>Light</TableHead>
            <TableHead numeric>Height</TableHead>
            <TableHead>Evergreen</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {table.pageRows.map(({ id, name, light, height, evergreen }) => (
            <TableRow key={id}>
              <TableCell>{name}</TableCell>
              <TableCell>{light}</TableCell>
              <TableCell numeric>{height} cm</TableCell>
              <TableCell>{evergreen ? "Yes" : "No"}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
