import {
  applyGridChanges,
  type DataColumn,
  DataGrid,
  gridEditors,
  useDataTable,
  useGridClipboard,
  useGridHistory,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

interface Row {
  id: string;
  name: string;
  amount: number | string | null;
  day: string | null;
  code: string;
}

const drawn = { count: 0 };
Object.assign(window, { drawn });
/** Counts how often a cell is drawn. */
function Counted({ children }: { children: string }) {
  drawn.count += 1;
  return children;
}

const columns: DataColumn<Row>[] = [
  { id: "name", header: "Name", rowHeader: true, edit: "text", width: 130 },
  { id: "amount", header: "Amount", edit: "number", align: "end", width: 100 },
  { id: "day", header: "Day", edit: "date", width: 130 },
  {
    id: "code",
    header: "Code",
    width: 90,
    cell: (value) => <Counted>{String(value)}</Counted>,
  },
];
const getRowId = ({ id }: Row) => id;
const make = (at: number): Row => ({
  id: String(at),
  name: `Shelf ${at}`,
  amount: at < 3 ? at * 10 : 7,
  day: null,
  code: `C${at}`,
});

function Sheet({ label, count, canAdd }: { label: string; count: number; canAdd?: boolean }) {
  const [rows, setRows] = useState(() => Array.from({ length: count }, (_, at) => make(at)));
  const [message, setMessage] = useState("");
  const table = useDataTable({ rows, columns, getRowId, defaultState: { pageSize: "all" } });
  const clipboard = useGridClipboard<Row>({
    locale: "en-US",
    onMessage: setMessage,
    onAddRows: canAdd
      ? async (more) => {
          await new Promise((done) => setTimeout(done, 50));
          setRows((last) => [
            ...last,
            ...Array.from({ length: more }, (_, at) => make(last.length + at)),
          ]);
        }
      : undefined,
  });
  const history = useGridHistory<Row>();
  return (
    <section>
      <DataGrid
        table={table}
        label={label}
        height={260}
        locale="en-US"
        editors={gridEditors}
        features={[clipboard, history]}
        onCellsChange={(changes) => setRows((last) => applyGridChanges(last, changes, getRowId))}
      />
      <output aria-label={`${label}, last`}>{message}</output>
    </section>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <div style={{ width: "min(560px, 100%)", fontFamily: "Arial", display: "grid", gap: 16 }}>
    <Sheet label="Many" count={2000} />
    <Sheet label="Few" count={3} canAdd />
    <label>
      Outside
      <textarea />
    </label>
  </div>,
);
