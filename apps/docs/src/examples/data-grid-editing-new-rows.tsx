"use client";

import {
  applyGridChanges,
  type DataColumn,
  DataGrid,
  DataGridRowButtons,
  DataGridStatus,
  useDataTable,
  useGridRows,
} from "glowyx-ui";
import { useState } from "react";

interface Item {
  id: string;
  name: string;
  amount: number | null;
}

const packed: Item[] = [
  { id: "tent", name: "Tent", amount: 1 },
  { id: "mats", name: "Sleeping mats", amount: 4 },
  { id: "lamps", name: "Lamps", amount: 2 },
];

const columns: DataColumn<Item>[] = [
  { id: "name", header: "To take along", rowHeader: true, edit: "text" },
  { id: "amount", header: "How many", edit: "number", align: "end", width: 110 },
];

const getRowId = (item: Item) => item.id;
const newId = () => crypto.randomUUID();
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

export default function DataGridEditingNewRows() {
  const [items, setItems] = useState(packed);
  const table = useDataTable({
    rows: items,
    columns,
    getRowId,
    defaultState: { pageSize: "all" },
  });
  const rows = useGridRows<Item>({
    create: () => ({ id: newId(), name: "", amount: null }),
    // Made on a server: the button is busy, and a second press makes no second row.
    onInsert: async (made, after) => {
      await wait(600);
      setItems((last) => {
        const place = last.findIndex(({ id }) => id === after) + 1;
        return [...last.slice(0, place), ...made, ...last.slice(place)];
      });
    },
    onDuplicate: (ids) =>
      setItems((last) =>
        last.flatMap((item) => (ids.includes(item.id) ? [item, { ...item, id: newId() }] : [item])),
      ),
    onDelete: (ids) => setItems((last) => last.filter(({ id }) => !ids.includes(id))),
  });
  return (
    <DataGrid
      table={table}
      label="Things to take along"
      rowNumbers
      features={[rows]}
      empty="Nothing to take along yet"
      onCellsChange={(changes) => setItems((last) => applyGridChanges(last, changes, getRowId))}
      className="w-full"
    >
      <DataGridStatus>
        <DataGridRowButtons rows={rows} />
      </DataGridStatus>
    </DataGrid>
  );
}
