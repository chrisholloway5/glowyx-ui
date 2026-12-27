import { applyGridChanges, type DataColumn, DataGrid, gridEditors, useDataTable } from "glowyx-ui";
import { useState } from "react";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/data-grid-editing.ts";

type Editor = CombinationOf<typeof entry>["editor"];
interface Row {
  id: string;
  value: unknown;
}

const filled: Record<Editor, unknown> = {
  select: "open",
  checkbox: true,
  date: "2026-12-24",
  "long-text": "Two coats.\nLet the first one dry.",
  tags: ["home", "outside"],
  link: "https://example.com",
};
const wrong: Record<Editor, unknown> = {
  select: "late",
  checkbox: "perhaps",
  date: "31 April",
  "long-text": "?",
  tags: ["home"],
  link: "example",
};
const getRowId = ({ id }: Row) => id;

export default function DataGridEditingVariant({ editor, state }: CombinationOf<typeof entry>) {
  const [rows, setRows] = useState<Row[]>([
    { id: "1", value: (state === "wrong" ? wrong : filled)[editor] },
  ]);
  const [columns] = useState<DataColumn<Row>[]>(() => [
    {
      id: "value",
      header: "Value",
      edit: editor,
      width: 200,
      value: (row) => row.value as string,
      filter: { kind: "choice", options: [{ value: "open", label: "Open" }] },
      validate: (value) =>
        value === "?" || (Array.isArray(value) && value.length < 2)
          ? "Say a little more"
          : undefined,
    },
  ]);
  const table = useDataTable({ rows, columns, getRowId, defaultState: { pageSize: "all" } });
  return (
    <DataGrid
      table={table}
      label={`${editor}, ${state}`}
      editors={gridEditors}
      editable={() => state !== "fixed"}
      onCellsChange={(changes) => setRows((last) => applyGridChanges(last, changes, getRowId))}
      className="w-52 max-w-full"
    />
  );
}
