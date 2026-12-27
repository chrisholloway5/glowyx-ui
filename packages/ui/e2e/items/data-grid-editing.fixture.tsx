import {
  applyGridChanges,
  type DataColumn,
  DataGrid,
  DataGridNextError,
  DataGridRowButtons,
  DataGridStatus,
  gridEditors,
  useDataTable,
  useGridHistory,
  useGridRows,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

interface Row {
  id: string;
  name: string;
  state: string;
  done: boolean;
  due: string | null;
  note: string;
  tags: string[];
  site: string;
}
const make = (id: string, more: Partial<Row> = {}): Row => ({
  id,
  name: "",
  state: "open",
  done: false,
  due: "2026-12-24",
  note: "One",
  tags: ["home", "outside", "with a long name", "and more"],
  site: "#target",
  ...more,
});

const columns: DataColumn<Row>[] = [
  { id: "name", header: "Name", rowHeader: true, edit: "text", sortable: true, width: 100 },
  {
    id: "state",
    header: "State",
    edit: "select",
    filter: {
      kind: "choice",
      options: [
        { value: "open", label: "Open" },
        { value: "waiting", label: "Waiting" },
        { value: "ready", label: "Ready" },
        { value: "overdue", label: "Overdue" },
        { value: "void", label: "Void" },
      ],
    },
    width: 100,
  },
  { id: "done", header: "Done", edit: "checkbox", width: 60 },
  { id: "due", header: "Due", edit: "date", width: 120 },
  { id: "note", header: "Note", edit: "long-text", width: 120 },
  { id: "tags", header: "Tags", edit: "tags", width: 140 },
  { id: "site", header: "Site", edit: "link", width: 200 },
];
const getRowId = ({ id }: Row) => id;

function Sheet({ label, count }: { label: string; count: number }) {
  const [rows, setRows] = useState(() =>
    Array.from({ length: count }, (_, at) =>
      make(`${at}`, {
        name: `Row ${at}`,
        site: at === 0 ? "https://example.com/first" : "https://example.com/other",
      }),
    ),
  );
  const table = useDataTable({ rows, columns, getRowId, defaultState: { pageSize: "all" } });
  const history = useGridHistory<Row>();
  const own = useGridRows<Row>({
    create: () => make("new"),
    onInsert: async (made, after) => {
      await new Promise((done) => setTimeout(done, 50));
      setRows((last) => {
        const place = last.findIndex(({ id }) => id === after) + 1;
        return [...last.slice(0, place), ...made, ...last.slice(place)];
      });
    },
    onDelete: (ids) => setRows((last) => last.filter(({ id }) => !ids.includes(id))),
  });
  return (
    <DataGrid
      table={table}
      label={label}
      locale="en-US"
      height={280}
      editors={gridEditors}
      features={[history, own]}
      onCellsChange={(changes) => setRows((last) => applyGridChanges(last, changes, getRowId))}
    >
      <DataGridStatus>
        <button type="button" onClick={history.undo}>
          Undo
        </button>
        <DataGridNextError />
        <DataGridRowButtons rows={own} />
      </DataGridStatus>
    </DataGrid>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <div style={{ display: "grid", gap: 24, width: "min(860px, 100%)", fontFamily: "Arial" }}>
    <Sheet label="Few" count={4} />
    <Sheet label="Many" count={2000} />
  </div>,
);
