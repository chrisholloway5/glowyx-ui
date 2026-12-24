import {
  Button,
  DataTablePagination,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useDataTable,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

const rows = Array.from({ length: 120 }, (_, index) => ({ id: `${index + 1}` }));
const columns = [{ id: "id", header: "Number" }];

function Numbers({ name, boxed = false }: { name: string; boxed?: boolean }) {
  const table = useDataTable({
    rows,
    columns,
    getRowId: (row) => row.id,
    defaultState: { pageSize: 25 },
  });
  return (
    <div id={name}>
      <Table aria-label={name} maxHeight={boxed ? 200 : undefined}>
        <TableHeader>
          <TableRow>
            <TableHead>Number</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {table.pageRows.map((row) => (
            <TableRow key={row.id}>
              <TableCell>
                <Button size="sm" variant="ghost">
                  {`${name} ${row.id}`}
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <DataTablePagination table={table} label={`Pages of ${name}`} sticky={!boxed} />
    </div>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <div>
    <Numbers name="boxed" boxed />
    <div style={{ height: 300 }} />
    <Numbers name="long" />
    <div style={{ height: 1500 }} />
  </div>,
);
