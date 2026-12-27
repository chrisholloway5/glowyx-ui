import {
  confirm,
  type DataColumn,
  DataTable,
  DataTableBulkBar,
  DataTableCards,
  DataTableLayout,
  DataTablePagination,
  DialogHost,
  Input,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  RecordPanel,
  RecordPanelBody,
  SelectionBarAction,
  useDataTable,
  useRecordPanel,
} from "glowyx-ui";
import { useState } from "react";

interface Row {
  id: string;
  name: string;
  town: string;
  amount: number;
  note: string | null;
}
const names = ["Rue", "Ada", "Lin", "Tom", "Mei", "Kai", "Noa", "Zoe"];
const make = (count: number): Row[] =>
  Array.from({ length: count }, (_, i) => ({
    id: String(i + 1),
    name: `${names[i % names.length]} ${i + 1}`,
    town: ["Bremen", "Porto", "Leeds"][i % 3] as string,
    amount: (i * 37) % 100,
    note: i % 2 === 0 ? null : "Comes at noon",
  }));
const eight = make(8);
const columns: DataColumn<Row>[] = [
  { id: "name", header: "Name", rowHeader: true, sortable: true },
  { id: "town", header: "Town" },
  { id: "amount", header: "Amount", align: "end", sortable: true },
  { id: "note", header: "Note" },
];

/** A table that becomes cards when `#box` gets narrow, with what stands around it. */
export function Both() {
  const [rows, setRows] = useState(eight);
  const [pressed, setPressed] = useState("");
  const table = useDataTable({
    rows,
    columns,
    getRowId: ({ id }) => id,
    selectionMode: "multiple",
    defaultState: { pageSize: 5 },
  });
  const both = {
    table,
    label: "Guests",
    onRowAction: ({ name }: Row) => setPressed(name),
    rowActions: ({ id, name }: Row) => (
      <Menu>
        <MenuTrigger render={<button type="button" />}>Menu of {name}</MenuTrigger>
        <MenuContent>
          <MenuItem onClick={() => setRows((all) => all.filter((row) => row.id !== id))}>
            Delete
          </MenuItem>
        </MenuContent>
      </Menu>
    ),
  };
  return (
    <div id="box" style={{ width: 900, maxWidth: "100%" }}>
      <DataTableLayout table={<DataTable {...both} />} cards={<DataTableCards {...both} />} />
      <DataTablePagination table={table} />
      <DataTableBulkBar table={table}>
        <SelectionBarAction>Write to them</SelectionBarAction>
      </DataTableBulkBar>
      <output id="pressed">{pressed}</output>
    </div>
  );
}

const many = make(40);

/** As wide as the page. The table is as long as the cards are short, so the page's bar comes and goes. */
export function Page() {
  const table = useDataTable({
    rows: many,
    columns,
    getRowId: ({ id }) => id,
    defaultState: { pageSize: 40 },
  });
  return (
    <DataTableLayout
      table={<DataTable table={table} label="Guests" />}
      cards={
        <div style={{ height: 200, overflow: "hidden" }}>
          <DataTableCards table={table} label="Guests" />
        </div>
      }
    />
  );
}

/** What a server draws for phones. */
export function Phone() {
  const table = useDataTable({ rows: eight, columns, getRowId: ({ id }) => id });
  return (
    <DataTableLayout
      initial="cards"
      table={<DataTable table={table} label="Guests" />}
      cards={<DataTableCards table={table} label="Guests" />}
    />
  );
}

/** Every card is a link, with a button of its own in it. */
export function Links() {
  const table = useDataTable({
    rows: eight,
    columns,
    getRowId: ({ id }) => id,
    selectionMode: "multiple",
  });
  return (
    <DataTableCards
      table={table}
      label="Links"
      rowHref={({ id }) => `#guest-${id}`}
      rowActions={({ name }) => <button type="button">Edit {name}</button>}
    />
  );
}

/** Links in one card with lines, the second of them chosen. */
export function LinkLines() {
  const table = useDataTable({
    rows: eight,
    columns,
    getRowId: ({ id }) => id,
    selectionMode: "multiple",
    defaultState: { selected: [eight[1]?.id ?? ""] },
  });
  return (
    <DataTableCards
      table={table}
      label="Links"
      surface="lines"
      rowHref={({ id }) => `#guest-${id}`}
    />
  );
}

const word = "Donaudampfschifffahrtsgesellschaftskapitänsmützenabzeichen";
const hard: Row[] = [
  { id: word, name: word, town: `https://example.com/${word}`, amount: 1e15, note: word },
  {
    id: "2",
    name: "A",
    town: "محطة الشمال",
    amount: 0,
    note: "One word after the other ".repeat(20),
  },
];
const fifty: DataColumn<Row>[] = [
  ...columns,
  ...Array.from({ length: 46 }, (_, i) => ({
    id: `more${i}`,
    header: `Another fact with a long name ${i + 1}`,
    value: () => i,
  })),
];

/** Words that nobody can break, and fifty columns. */
export function Hard() {
  const table = useDataTable({
    rows: hard,
    columns: fifty,
    getRowId: ({ id }) => id,
    selectionMode: "multiple",
  });
  return (
    <DataTableCards
      table={table}
      label="Hard"
      columns={{ title: "name", subtitle: "town", meta: ["amount"] }}
      rowActions={() => <button type="button">More</button>}
    />
  );
}

/** One of them can be chosen. */
export function One() {
  const table = useDataTable({
    rows: eight,
    columns,
    getRowId: ({ id }) => id,
    selectionMode: "single",
  });
  return <DataTableCards table={table} label="One" surface="lines" />;
}

/** A title and a state in every size. */
export function Named() {
  return (["sm", "md", "lg"] as const).map((size) => <NamedCard key={size} size={size} />);
}
const oneEach = ["sm", "md", "lg"].map((size) => ({
  size,
  rows: [{ ...(eight[0] as Row), name: `Title ${size}`, town: `State ${size}` }],
}));
function NamedCard({ size }: { size: "sm" | "md" | "lg" }) {
  const table = useDataTable({
    rows: oneEach.find((each) => each.size === size)?.rows ?? [],
    columns,
    getRowId: ({ id }) => id,
  });
  return <DataTableCards table={table} label={size} size={size} columns={{ meta: ["town"] }} />;
}

/** A record opens from a row or from a card, whichever is there. */
export function Records() {
  const table = useDataTable({ rows: eight, columns, getRowId: ({ id }) => id });
  const panel = useRecordPanel({ table });
  const both = { table, label: "Guests", features: [panel.feature] };
  return (
    <div style={{ display: "flex" }}>
      <DataTableLayout table={<DataTable {...both} />} cards={<DataTableCards {...both} />} />
      <RecordPanel panel={panel} title={({ name }) => `All of ${name}`}>
        {({ town }) => <RecordPanelBody>{town}</RecordPanelBody>}
      </RecordPanel>
    </div>
  );
}

/** Many cards that are links to their records, and text in a record that isn't saved. */
export function Asked() {
  const [isDirty, setIsDirty] = useState(false);
  const table = useDataTable({
    rows: many,
    columns,
    getRowId: ({ id }) => id,
    defaultState: { pageSize: "all" },
  });
  const panel = useRecordPanel({
    table,
    href: (id) => (id === null ? "?" : `?guest=${id}`),
    canLeave: () =>
      !isDirty ||
      confirm({ title: "Leave without saving?", action: "Leave", cancel: "Keep editing" }),
    onValueChange: () => setIsDirty(false),
  });
  return (
    <>
      <div style={{ display: "flex" }}>
        <DataTableCards table={table} label="Guests" features={[panel.feature]} />
        <RecordPanel panel={panel} title={({ name }) => `All of ${name}`}>
          {({ town }) => (
            <RecordPanelBody>
              <Input aria-label="Town" defaultValue={town} onChange={() => setIsDirty(true)} />
            </RecordPanelBody>
          )}
        </RecordPanel>
      </div>
      <DialogHost />
    </>
  );
}
