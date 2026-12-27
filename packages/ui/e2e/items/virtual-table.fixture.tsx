import {
  type DataColumn,
  DataTable,
  useDataTable,
  useVirtualTable,
  type VirtualTableHandle,
} from "glowyx-ui";
import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";

interface Row {
  id: string;
  text: string;
  level: number;
}
/** Every seventh has a text of several lines, and later ones have longer words. */
const make = (from: number, count: number): Row[] =>
  Array.from({ length: count }, (_, i) => {
    const at = from + i;
    return {
      id: String(at),
      text:
        at % 7 === 3 ? `Row ${at} `.repeat(12) : `Row ${at}${at > 500 ? " with more words" : ""}`,
      level: (at * 37) % 100,
    };
  });
const columns: DataColumn<Row>[] = [
  { id: "id", header: "Number", rowHeader: true },
  { id: "text", header: "Text" },
  { id: "level", header: "Level", align: "end", sortable: true },
];

function Long() {
  const handle = useRef<VirtualTableHandle>(null);
  const [rows] = useState(() => make(0, 20_000));
  const virtual = useVirtualTable<Row>({ handleRef: handle });
  const table = useDataTable({
    rows,
    columns,
    getRowId: ({ id }) => id,
    selectionMode: "multiple",
    defaultState: { pageSize: "all" },
  });
  return (
    <div style={{ width: 460 }} id="long">
      <button
        type="button"
        onClick={() => handle.current?.scrollToRow("12345", { align: "center" })}
      >
        Go
      </button>
      <DataTable
        table={table}
        label="Long"
        features={[virtual]}
        stickyHeader
        maxHeight={400}
        stripes
      />
    </div>
  );
}

const shared: DataColumn<Row>[] = [
  { id: "id", header: "Number", rowHeader: true },
  {
    id: "about",
    header: "What is known about it",
    columns: [
      { id: "text", header: "Text" },
      { id: "level", header: "Level", align: "end" },
    ],
  },
];

/** One name stands over two of its columns. */
function Shared() {
  const [rows] = useState(() => make(0, 5000));
  const virtual = useVirtualTable<Row>();
  const table = useDataTable({
    rows,
    columns: shared,
    getRowId: ({ id }) => id,
    selectionMode: "multiple",
    defaultState: { pageSize: "all" },
  });
  return (
    <div style={{ width: 460 }}>
      <DataTable table={table} label="Shared" features={[virtual]} stickyHeader maxHeight={300} />
    </div>
  );
}

function Endless() {
  const [rows, setRows] = useState(() => make(0, 30));
  const [loading, setLoading] = useState(false);
  const [asked, setAsked] = useState(0);
  const virtual = useVirtualTable<Row>({
    hasMore: rows.length < 150,
    loadingMore: loading,
    onEndReached: () => {
      setAsked((before) => before + 1);
      setLoading(true);
      setTimeout(() => {
        setRows((before) => [...before, ...make(before.length, 30)]);
        setLoading(false);
      }, 100);
    },
  });
  const table = useDataTable({
    rows,
    columns,
    getRowId: ({ id }) => id,
    defaultState: { pageSize: "all" },
  });
  return (
    <div style={{ width: 460 }}>
      <output id="asked">{asked}</output>
      <DataTable table={table} label="Endless" features={[virtual]} maxHeight={300} />
    </div>
  );
}

/** The page scrolls it. */
function Page() {
  const [rows] = useState(() => make(0, 3000));
  const virtual = useVirtualTable<Row>();
  const table = useDataTable({
    rows,
    columns,
    getRowId: ({ id }) => id,
    defaultState: { pageSize: "all" },
  });
  return <DataTable table={table} label="Page" features={[virtual]} stickyHeader="page" />;
}

const root = document.getElementById("root");
if (!root) throw new Error("no root");
createRoot(root).render(
  <div style={{ display: "flex", flexDirection: "column", gap: 24, padding: 16 }}>
    <Long />
    <Shared />
    <Endless />
    <Page />
  </div>,
);
