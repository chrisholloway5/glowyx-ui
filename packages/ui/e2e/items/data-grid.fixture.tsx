import {
  applyGridChanges,
  type DataColumn,
  DataGrid,
  type DataGridHandle,
  type DataGridProps,
  type GridChange,
  useDataTable,
} from "glowyx-ui";
import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";

interface Row {
  id: string;
  [column: string]: unknown;
}

const letters = (at: number): string =>
  (at >= 26 ? letters(Math.floor(at / 26) - 1) : "") + String.fromCharCode(65 + (at % 26));

/** A, B, C … as in a spreadsheet. Every cell says where it is, until somebody writes in it. */
const makeColumns = (count: number): DataColumn<Row>[] =>
  Array.from({ length: count }, (_, at) => ({
    id: letters(at),
    header: letters(at),
    edit: at % 5 === 4 ? undefined : "text",
    rowHeader: at === 0,
    sortable: at < 3,
    width: 80 + (at % 4) * 30,
    value: (row) =>
      (row[letters(at)] as string | undefined) ?? `${letters(at)}${Number(row.id) + 1}`,
  }));
const makeRows = (count: number): Row[] =>
  Array.from({ length: count }, (_, i) => ({ id: String(i) }));

const shapes = {
  Small: { rows: 6, columns: 5, pinned: { start: [], end: [] } },
  Sheet: { rows: 1000, columns: 60, pinned: { start: ["A"], end: ["BH"] } },
  Huge: { rows: 100_000, columns: 200, pinned: { start: ["A"], end: [] } },
};

interface SheetProps extends Partial<Omit<DataGridProps<Row>, "table">> {
  name: keyof typeof shapes;
}

interface Part {
  id: string;
  name: string;
  about: string;
  price: number | null;
}
const partColumns: DataColumn<Part>[] = [
  { id: "name", header: "Part", rowHeader: true, width: 140 },
  { id: "about", header: "What it is for", edit: "text" },
  {
    id: "price",
    header: "Price",
    edit: "number",
    align: "end",
    width: 100,
    validate: (value) => (Number(value) < 0 ? "A price is never below 0" : undefined),
  },
];

/** Fits into its box: one column takes the room that is left. */
function Parts() {
  const [rows, setRows] = useState<Part[]>(() => [
    { id: "a", name: "Hinge", about: "Holds a door. ".repeat(12).trim(), price: 4.5 },
    { id: "b", name: "Handle", about: "Opens it", price: -2 },
    { id: "c", name: "Lock", about: "Keeps it shut", price: 30 },
    { id: "d", name: "Key", about: "Opens the lock", price: 3 },
  ]);
  const table = useDataTable({
    rows,
    columns: partColumns,
    getRowId: ({ id }) => id,
    defaultState: { pageSize: "all" },
  });
  return (
    <DataGrid
      table={table}
      label="Parts"
      onCellsChange={(changes) =>
        setRows((last) => applyGridChanges(last, changes, ({ id }) => id))
      }
    />
  );
}

declare global {
  interface Window {
    /** The grids on the page, by their names. */
    grids: Record<string, DataGridHandle<Row> | null>;
    /** Sorts the first column of one from its end, as an app might by itself. */
    turn: Record<string, () => void>;
    changes: GridChange[][];
  }
}
window.grids = {};
window.turn = {};
window.changes = [];

function Sheet({ name, ...props }: SheetProps) {
  const shape = shapes[name];
  const [rows, setRows] = useState(() => makeRows(shape.rows));
  const [columns] = useState(() => makeColumns(shape.columns));
  const handle = useRef<DataGridHandle<Row>>(null);
  const table = useDataTable<Row>({
    rows,
    columns,
    getRowId: ({ id }) => id,
    defaultState: { pageSize: "all", pinned: shape.pinned },
  });
  window.turn[name] = () => table.setSort([{ column: "A", direction: "descending" }]);
  return (
    <DataGrid
      table={table}
      label={name}
      height={400}
      rowNumbers
      handleRef={(grid: DataGridHandle<Row> | null) => {
        handle.current = grid;
        window.grids[name] = grid;
      }}
      onCellsChange={(changes) => {
        window.changes.push(changes);
        setRows((last) => applyGridChanges(last, changes, ({ id }) => id));
      }}
      {...props}
    />
  );
}

// A page with a hundred thousand rows is only for the tests that ask for it.
const { only } = window as { only?: string };

createRoot(document.getElementById("root") as HTMLElement).render(
  <div style={{ display: "grid", gap: 24, width: "min(700px, 100%)", fontFamily: "Arial" }}>
    <button type="button">Before</button>
    {(Object.keys(shapes) as (keyof typeof shapes)[])
      .filter((name) => (only ? name === only : name !== "Huge"))
      .map((name) => (
        <Sheet key={name} name={name} />
      ))}
    {!only && <Parts />}
    <button type="button">After</button>
  </div>,
);
