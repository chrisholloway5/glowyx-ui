import {
  Checkbox,
  type DataColumn,
  DataTableBulkBar,
  SelectionBarAction,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useDataTable,
} from "glowyx-ui";
import { ArchiveIcon, Trash2Icon } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type bulkBar from "../content/items/data-table-bulk-bar.ts";

const rooms = ["Birch", "Alder", "Willow", "Hazel", "Rowan", "Maple"].map((name) => ({
  id: name,
  name,
}));
const columns: DataColumn<{ id: string; name: string }>[] = [{ id: "name", header: "Room" }];

export default function DataTableBulkBarVariant({
  variant,
  size,
  state,
}: CombinationOf<typeof bulkBar>) {
  const table = useDataTable({
    rows: rooms,
    columns,
    getRowId: (room) => room.id,
    selectionMode: "multiple",
    defaultState: {
      pageSize: 2,
      allMatching: state === "all-matching",
      selected: state === "some-failed" ? ["Alder"] : ["Birch", "Alder"],
    },
  });
  const bar = (
    <DataTableBulkBar
      table={table}
      variant={variant}
      size={size}
      label={`${variant}, ${size}, ${state}`}
      message={state === "some-failed" ? "1 of 2 failed" : undefined}
      head={<div className="h-10" />}
    >
      <SelectionBarAction icon={<ArchiveIcon />} loading={state === "working"}>
        Archive
      </SelectionBarAction>
      <SelectionBarAction icon={<Trash2Icon />} variant="destructive">
        Delete
      </SelectionBarAction>
    </DataTableBulkBar>
  );
  return (
    <div className="w-[36rem] max-w-full">
      {variant !== "floating" && bar}
      <Table aria-label={`Rooms: ${variant}, ${size}, ${state}`} size={size}>
        <TableHeader>
          <TableRow>
            <TableHead className="w-10">
              <Checkbox
                aria-label="Select this page"
                checked={table.pageSelection === "all"}
                indeterminate={table.pageSelection === "some"}
                onCheckedChange={(checked) => table.togglePage(checked)}
              />
            </TableHead>
            <TableHead>Room</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {table.pageRows.map((room) => (
            <TableRow key={room.id} data-selected={table.isSelected(room)}>
              <TableCell />
              <TableCell>{room.name}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {variant === "floating" && bar}
    </div>
  );
}
