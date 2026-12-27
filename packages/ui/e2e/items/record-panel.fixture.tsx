import {
  Button,
  confirm,
  type DataColumn,
  DataTable,
  DataTablePagination,
  DialogHost,
  DirectionProvider,
  IconButton,
  Input,
  Label,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  RecordPanel,
  RecordPanelBody,
  RecordPanelFooter,
  type RecordPanelProps,
  useDataTable,
  useRecordPanel,
} from "glowyx-ui";
import { useState } from "react";

interface Row {
  id: string;
  name: string;
  town: string;
}
const towns = ["Bremen", "Porto", "Leeds"];
const guests: Row[] = Array.from({ length: 7 }, (_, i) => ({
  id: String(i + 1),
  name:
    i === 2 ? "Friends of the Railway between Oldenburg and Wilhelmshaven e.V." : `Guest ${i + 1}`,
  town: towns[i % 3] as string,
}));
const many: Row[] = Array.from({ length: 60 }, (_, i) => ({
  id: String(i + 1),
  name: `Guest ${i + 1}`,
  town: towns[i % 3] as string,
}));
const columns: DataColumn<Row>[] = [
  { id: "name", header: "Name", rowHeader: true, sortable: true },
  { id: "town", header: "Town" },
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

/** Written out: styles.css has its utilities for our own elements alone, so a class would do nothing here. */
const beside = { display: "flex" } as const;

function Guests({ height, ...props }: Partial<RecordPanelProps<Row>> & { height?: number }) {
  const table = useDataTable({
    rows: guests,
    columns,
    getRowId: ({ id }) => id,
    defaultState: { pageSize: 3 },
  });
  const panel = useRecordPanel({ table });
  return (
    <main style={{ paddingInline: 16, minHeight: height }}>
      <h1>Guests</h1>
      <label>
        Search{" "}
        <input
          type="search"
          value={table.state.search}
          onChange={(event) => table.setSearch(event.target.value)}
        />
      </label>
      <div style={{ ...beside, minHeight: height }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <DataTable table={table} label="Guests" features={[panel.feature]} />
          <DataTablePagination table={table} pageSizes={false} />
        </div>
        <RecordPanel panel={panel} title={({ name }) => name} {...props}>
          {({ id, town }) => (
            <>
              <RecordPanelBody>
                <p>{`Number ${id}, from ${town}`}</p>
                <a href="#more">More about it</a>
                {height !== undefined && <div style={{ height: 1200 }}>Much of it</div>}
              </RecordPanelBody>
              <RecordPanelFooter>
                <Button>Write</Button>
              </RecordPanelFooter>
            </>
          )}
        </RecordPanel>
      </div>
    </main>
  );
}

/** Seven guests on three pages. */
export function Page() {
  return <Guests />;
}

/** The page is higher than the window, and so is the record. */
export function Tall() {
  return <Guests height={2400} />;
}

export function Resizable() {
  return <Guests resizable />;
}

export function Rtl() {
  return (
    <DirectionProvider direction="rtl">
      <Guests resizable />
    </DirectionProvider>
  );
}

/** Each record has an address, and the names stay at the start of a wide table. */
export function Address() {
  const table = useDataTable({
    rows: guests,
    columns: wide,
    getRowId: ({ id }) => id,
    defaultState: { pinned: { start: ["name"], end: [] } },
  });
  const panel = useRecordPanel({ table, href: (id) => (id === null ? "?" : `?guest=${id}`) });
  return (
    <main style={{ paddingInline: 16 }}>
      <h1>Guests</h1>
      <div style={beside}>
        <DataTable table={table} label="Guests" features={[panel.feature]} />
        <RecordPanel panel={panel} title={({ name }) => name}>
          {({ town }) => <RecordPanelBody>From {town}</RecordPanelBody>}
        </RecordPanel>
      </div>
    </main>
  );
}

/** With an address, a page higher than the window, and text that isn't saved. */
export function AddressEdit() {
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
    <main style={{ paddingInline: 16 }}>
      <h1>Guests</h1>
      <div style={beside}>
        <DataTable table={table} label="Guests" features={[panel.feature]} />
        <RecordPanel panel={panel} title={({ name }) => name}>
          {(row) => (
            <RecordPanelBody>
              <Label htmlFor="town">Town</Label>
              <Input id="town" defaultValue={row.town} onChange={() => setIsDirty(true)} />
            </RecordPanelBody>
          )}
        </RecordPanel>
      </div>
      <DialogHost />
    </main>
  );
}

/** Asks before what was typed is lost, and can be deleted from the menu of its row. */
export function Edit() {
  const [rows, setRows] = useState(guests);
  const [isDirty, setIsDirty] = useState(false);
  const table = useDataTable({ rows, columns, getRowId: ({ id }) => id });
  const panel = useRecordPanel({
    table,
    canLeave: ({ reason }) =>
      !isDirty ||
      reason === "record-deleted" ||
      confirm({ title: "Leave without saving?", action: "Leave", cancel: "Keep editing" }),
    onValueChange: () => setIsDirty(false),
  });
  return (
    <main style={{ paddingInline: 16 }}>
      <h1>Guests</h1>
      <div style={beside}>
        <DataTable
          table={table}
          label="Guests"
          features={[panel.feature]}
          rowActions={({ id, name }) => (
            <Menu>
              <MenuTrigger render={<IconButton label={`Actions for ${name}`}>…</IconButton>} />
              <MenuContent>
                <MenuItem onClick={() => panel.open(id)}>Open</MenuItem>
                <MenuItem onClick={() => setRows(rows.filter((row) => row.id !== id))}>
                  Delete
                </MenuItem>
              </MenuContent>
            </Menu>
          )}
        />
        <RecordPanel panel={panel} title={({ name }) => name}>
          {(row) => (
            <RecordPanelBody>
              <Label htmlFor="town">Town</Label>
              <Input id="town" defaultValue={row.town} onChange={() => setIsDirty(true)} />
              <Button onClick={() => setRows(rows.filter((each) => each !== row))}>
                Delete it
              </Button>
            </RecordPanelBody>
          )}
        </RecordPanel>
      </div>
      <DialogHost />
    </main>
  );
}
