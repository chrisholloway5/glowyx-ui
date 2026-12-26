"use client";

import { type DataColumn, DataTableExport, useDataTable } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type dataTableExport from "../content/items/data-table-export.ts";

const rows = [{ id: "1", room: "Birch" }];
const columns: DataColumn<(typeof rows)[number]>[] = [{ id: "room", header: "Room" }];

export default function DataTableExportVariant({
  variant,
  size,
  showLabel,
}: CombinationOf<typeof dataTableExport>) {
  const table = useDataTable({ rows, columns, getRowId: (row) => row.id });
  return <DataTableExport table={table} variant={variant} size={size} showLabel={showLabel} />;
}
