"use client";

import { type DataColumn, DataTable, DataTableColumns, useDataTable } from "glowyx-ui";

interface Plant {
  id: string;
  name: string;
  light: string;
  water: string;
  height: number;
  poisonous: boolean;
}

const plants: Plant[] = [
  {
    id: "1",
    name: "Spider plant",
    light: "Half shade",
    water: "Weekly",
    height: 40,
    poisonous: false,
  },
  { id: "2", name: "Snake plant", light: "Any", water: "Monthly", height: 90, poisonous: true },
  { id: "3", name: "Rubber fig", light: "Bright", water: "Weekly", height: 180, poisonous: true },
  {
    id: "4",
    name: "Boston fern",
    light: "Shade",
    water: "Every other day",
    height: 60,
    poisonous: false,
  },
];

const columns: DataColumn<Plant>[] = [
  { id: "name", header: "Plant", rowHeader: true, hideable: false },
  { id: "light", header: "Light" },
  { id: "water", header: "Water" },
  { id: "height", header: "Height", align: "end", cell: ({ height }) => `${height} cm` },
  { id: "poisonous", header: "Poisonous for cats" },
];

export default function DataTableColumnsBasic() {
  const table = useDataTable({
    rows: plants,
    columns,
    getRowId: (plant) => plant.id,
    defaultState: { hidden: ["height"] },
  });
  return (
    <div className="flex w-full flex-col items-end gap-3">
      <DataTableColumns table={table} reorder={false} pinning={false} />
      <DataTable table={table} label="House plants" />
    </div>
  );
}
