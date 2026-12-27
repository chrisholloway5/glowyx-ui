"use client";

import { applyGridChanges, type DataColumn, DataGrid, useDataTable } from "glowyx-ui";
import { useState } from "react";

interface Product {
  id: string;
  name: string;
  price: number | null;
  stock: number | null;
  place: string;
}

const products: Product[] = [
  { id: "P-104", name: "Oak stool", price: 89, stock: 14, place: "Hall 1, shelf 4" },
  { id: "P-118", name: "Reading lamp", price: 54.5, stock: 3, place: "Hall 1, shelf 9" },
  { id: "P-121", name: "Wool blanket", price: 72, stock: 26, place: "Hall 2, shelf 1" },
  { id: "P-137", name: "Tea tray", price: 31.9, stock: 0, place: "Hall 2, shelf 3" },
  { id: "P-140", name: "Wall hook, brass", price: 12, stock: 112, place: "Hall 1, drawer 2" },
  { id: "P-152", name: "Linen cushion", price: 38, stock: 41, place: "Hall 2, shelf 1" },
  { id: "P-163", name: "Side table", price: 145, stock: 6, place: "Yard" },
  { id: "P-170", name: "Door mat", price: 24.9, stock: 58, place: "Hall 1, shelf 2" },
];

const columns: DataColumn<Product>[] = [
  { id: "id", header: "Number", width: 90 },
  { id: "name", header: "Product", rowHeader: true, edit: "text", sortable: true, width: 180 },
  {
    id: "price",
    header: "Price in euros",
    edit: "number",
    align: "end",
    sortable: true,
    width: 140,
    validate: (value) => (value === null ? "A product needs a price" : undefined),
  },
  { id: "stock", header: "In stock", edit: "number", align: "end", sortable: true, width: 120 },
  { id: "place", header: "Where it is", edit: "text" },
];

const getRowId = (product: Product) => product.id;

export default function DataGridBasic() {
  const [rows, setRows] = useState(products);
  const table = useDataTable({
    rows,
    columns,
    getRowId,
    defaultState: { pageSize: "all" },
  });
  return (
    <DataGrid
      table={table}
      label="Products"
      rowNumbers
      onCellsChange={(changes) => setRows((last) => applyGridChanges(last, changes, getRowId))}
      className="w-full"
    />
  );
}
