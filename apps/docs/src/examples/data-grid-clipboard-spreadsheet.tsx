"use client";

import {
  applyGridChanges,
  type DataColumn,
  DataGrid,
  DataGridStatus,
  gridEditors,
  useDataTable,
  useGridClipboard,
  useGridHistory,
} from "glowyx-ui";
import { useState } from "react";

interface Order {
  id: string;
  article: string;
  amount: number | null;
  price: number | null;
  day: string | null;
}

const orders: Order[] = [
  { id: "1", article: "Oak boards", amount: 24, price: 18.5, day: "2027-02-01" },
  { id: "2", article: "Screws, 40 mm", amount: 500, price: 0.04, day: "2027-02-01" },
  { id: "3", article: "Wood glue", amount: 6, price: 7.9, day: "2027-02-03" },
  { id: "4", article: "Sandpaper", amount: 40, price: 0.85, day: null },
  { id: "5", article: "", amount: null, price: null, day: null },
  { id: "6", article: "", amount: null, price: null, day: null },
];

const columns: DataColumn<Order>[] = [
  { id: "article", header: "Article", rowHeader: true, edit: "text" },
  { id: "amount", header: "Amount", edit: "number", align: "end", width: 100 },
  { id: "price", header: "Price", edit: "number", align: "end", width: 100 },
  { id: "day", header: "Arrives", edit: "date", width: 120 },
];

const getRowId = (order: Order) => order.id;

export default function DataGridClipboardSpreadsheet() {
  const [rows, setRows] = useState(orders);
  const [message, setMessage] = useState("Mark some cells and copy them into a spreadsheet");
  const table = useDataTable({ rows, columns, getRowId, defaultState: { pageSize: "all" } });
  const clipboard = useGridClipboard<Order>({ onMessage: setMessage });
  const history = useGridHistory<Order>();
  return (
    <DataGrid
      table={table}
      label="Orders"
      rowNumbers
      editors={gridEditors}
      features={[clipboard, history]}
      onCellsChange={(changes) => setRows((last) => applyGridChanges(last, changes, getRowId))}
      className="w-full"
    >
      <DataGridStatus>{message}</DataGridStatus>
    </DataGrid>
  );
}
