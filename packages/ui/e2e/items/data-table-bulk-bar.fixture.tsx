import {
  Checkbox,
  DataTableBulkBar,
  DataTablePagination,
  SelectionBarAction,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableSortButton,
  useDataTable,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

const rows = Array.from({ length: 60 }, (_, index) => ({ id: `${index + 1}` }));
const columns = [{ id: "id", header: "Number" }];

function Numbers({ name, variant }: { name: string; variant: "header" | "floating" }) {
  const table = useDataTable({
    rows,
    columns,
    getRowId: (row) => row.id,
    selectionMode: "multiple",
    defaultState: { pageSize: 25 },
  });
  const bar = (
    <DataTableBulkBar table={table} variant={variant} label={`For ${name}`}>
      <SelectionBarAction>Archive</SelectionBarAction>
    </DataTableBulkBar>
  );
  return (
    <div id={name} style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <p style={{ margin: 0 }}>{name}</p>
      {variant === "header" && bar}
      <Table aria-label={name} stickyHeader={variant === "header" ? "page" : false}>
        <TableHeader>
          <TableRow>
            <TableHead>
              <Checkbox
                aria-label={`${name}, this page`}
                checked={table.pageSelection === "all"}
                indeterminate={table.pageSelection === "some"}
                onCheckedChange={(checked) => table.togglePage(checked)}
              />
            </TableHead>
            <TableHead>
              <TableSortButton>{`Sort ${name}`}</TableSortButton>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {table.pageRows.map((row) => (
            <TableRow key={row.id}>
              <TableCell>
                <Checkbox
                  aria-label={`${name} ${row.id}`}
                  checked={table.isSelected(row)}
                  onCheckedChange={(checked) => table.toggleRow(row.id, checked)}
                />
              </TableCell>
              <TableCell>{row.id}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {variant === "floating" && (
        <>
          {bar}
          <DataTablePagination table={table} sticky label={`Pages of ${name}`} />
        </>
      )}
    </div>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <div>
    <Numbers name="over" variant="header" />
    <div style={{ height: 900 }} />
    <Numbers name="foot" variant="floating" />
    <div style={{ height: 900 }} />
  </div>,
);
