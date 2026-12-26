import {
  type DataColumn,
  DataTable,
  IconButton,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  useDataTable,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

interface Row {
  id: string;
  name: string;
  town: string;
  amount: number;
}
const names = ["Rue", "Ada", "Lin", "Tom", "Mei"];
const rows: Row[] = names.map((name, i) => ({
  id: String(i + 1),
  name,
  town: ["Bremen", "Porto", "Leeds"][i % 3] as string,
  amount: [1240, 86, 415, 300, 12][i] as number,
}));
const none: Row[] = [];
const columns: DataColumn<Row>[] = [
  { id: "name", header: "Name", rowHeader: true, sortable: true },
  { id: "town", header: "Town" },
  { id: "amount", header: "Amount", align: "end", sortable: true },
];
const wide: DataColumn<Row>[] = [
  ...columns,
  ...Array.from({ length: 10 }, (_, i) => ({
    id: `extra${i}`,
    header: `Extra ${i + 1}`,
    minWidth: 120,
    value: () => i,
  })),
];

/** Every row is a link; the name stays at the start while the others scroll. */
function Links() {
  const table = useDataTable({
    rows,
    columns: wide,
    getRowId: ({ id }) => id,
    selectionMode: "multiple",
    defaultState: { pinned: { start: ["name"], end: [] } },
  });
  return (
    <DataTable
      table={table}
      label="Links"
      rowHref={({ id }) => `#row-${id}`}
      rowActions={({ name }) => <button type="button">Edit {name}</button>}
    />
  );
}

/** The same without a column that stays, so that the surface of each link has the whole row. */
function Plain() {
  const table = useDataTable({ rows, columns, getRowId: ({ id }) => id });
  return <DataTable table={table} label="Plain" rowHref={({ id }) => `#plain-${id}`} />;
}

const grouped: DataColumn<Row>[] = [
  { id: "name", header: "Name", rowHeader: true },
  { id: "place", header: "Place", columns: [{ id: "town", header: "Town" }, ...wide.slice(3)] },
  { id: "amount", header: "Amount", align: "end" },
];

/** Columns stay at both sides below a header of two rows. */
function Grouped() {
  const table = useDataTable({
    rows,
    columns: grouped,
    getRowId: ({ id }) => id,
    selectionMode: "multiple",
    defaultState: { pinned: { start: ["name", "town"], end: ["amount"] } },
  });
  return (
    <div style={{ width: 1000 }}>
      <DataTable
        table={table}
        label="Grouped"
        rowActions={({ name }) => <button type="button">Edit {name}</button>}
      />
    </div>
  );
}

function Actions() {
  const [pressed, setPressed] = useState("nothing");
  const [left, setLeft] = useState(rows);
  const table = useDataTable({ rows: left, columns, getRowId: ({ id }) => id });
  return (
    <>
      <DataTable
        table={table}
        label="Actions"
        onRowAction={({ name }) => setPressed(name)}
        rowActions={({ name }) => (
          <Menu>
            <MenuTrigger
              render={
                <IconButton label={`Menu of ${name}`} size="sm" variant="ghost">
                  +
                </IconButton>
              }
            />
            <MenuContent>
              <MenuItem
                onClick={() => {
                  setPressed(`deleted ${name}`);
                  setLeft(left.filter((row) => row.name !== name));
                }}
              >
                Delete
              </MenuItem>
            </MenuContent>
          </Menu>
        )}
      />
      <output id="pressed">{pressed}</output>
    </>
  );
}

function Single() {
  const table = useDataTable({
    rows,
    columns,
    getRowId: ({ id }) => id,
    selectionMode: "single",
  });
  return <DataTable table={table} label="Single" maxHeight={160} />;
}

/** Reloads, runs dry, finds nothing and fails, by the buttons above it. */
function States() {
  const [state, setState] = useState("ready");
  const table = useDataTable({
    rows: state === "empty" || state === "first" ? none : rows,
    columns: wide,
    getRowId: ({ id }) => id,
  });
  return (
    <div id="states" style={{ width: 400 }}>
      {["ready", "first", "again", "empty", "error"].map((each) => (
        <button key={each} type="button" onClick={() => setState(each)}>
          {each}
        </button>
      ))}
      <button type="button" onClick={() => table.setSearch("nobody")}>
        search
      </button>
      <DataTable
        table={table}
        label="States"
        loading={state === "first" || state === "again"}
        error={state === "error" ? "The rows couldn't be loaded." : undefined}
        onRetry={() => setState("ready")}
      />
    </div>
  );
}

const root = document.getElementById("root");
if (!root) throw new Error("no root");
createRoot(root).render(
  <div style={{ display: "flex", flexDirection: "column", gap: 24, padding: 16 }}>
    <Links />
    <Plain />
    <Grouped />
    <Actions />
    <Single />
    <States />
  </div>,
);
