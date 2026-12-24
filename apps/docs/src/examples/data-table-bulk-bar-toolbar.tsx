"use client";

import {
  Checkbox,
  type DataColumn,
  DataTableBulkBar,
  Input,
  SelectionBarAction,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useDataTable,
} from "glowyx-ui";
import { ArchiveIcon, DownloadIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";

interface Report {
  id: string;
  name: string;
  owner: string;
}

const names = ["Water use", "Visitors", "Energy", "Repairs", "Staff hours", "Deliveries"];
const owners = ["Ines Moreau", "Tom Avery", "Priya Nair", "Jonas Lind"];
const first: Report[] = Array.from({ length: 18 }, (_, index) => ({
  id: `R-${index + 1}`,
  name: `${names[index % names.length]}, ${2025 - Math.floor(index / names.length)}`,
  owner: owners[(index * 3) % owners.length] as string,
}));
const columns: DataColumn<Report>[] = [
  { id: "name", header: "Report" },
  { id: "owner", header: "Owner" },
];

export default function DataTableBulkBarToolbar() {
  const [reports, setReports] = useState(first);
  const table = useDataTable({
    rows: reports,
    columns,
    getRowId: (report) => report.id,
    selectionMode: "multiple",
    defaultState: { pageSize: 6, selected: ["R-2", "R-3", "R-9"] },
  });
  const remove = (ids: readonly string[]) =>
    setReports((now) => now.filter(({ id }) => !ids.includes(id)));

  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      <DataTableBulkBar
        table={table}
        variant="toolbar"
        head={
          <Input
            type="search"
            aria-label="Search reports"
            placeholder="Search reports"
            className="max-w-60"
            value={table.state.search}
            onChange={(event) => table.setSearch(event.target.value)}
          />
        }
      >
        {({ ids, clear }) => (
          <>
            <SelectionBarAction icon={<DownloadIcon />} onClick={clear}>
              Download
            </SelectionBarAction>
            <SelectionBarAction icon={<ArchiveIcon />} onClick={() => remove(ids)}>
              Archive
            </SelectionBarAction>
            <SelectionBarAction
              icon={<Trash2Icon />}
              variant="destructive"
              onClick={() => remove(ids)}
            >
              Delete
            </SelectionBarAction>
          </>
        )}
      </DataTableBulkBar>
      <Table aria-label="Reports">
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
            <TableHead>Report</TableHead>
            <TableHead>Owner</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {table.pageRows.map((report) => (
            <TableRow key={report.id} data-selected={table.isSelected(report)}>
              <TableCell>
                <Checkbox
                  aria-label={`Select ${report.name}`}
                  checked={table.isSelected(report)}
                  onCheckedChange={(checked) => table.toggleRow(report.id, checked)}
                />
              </TableCell>
              <TableCell>{report.name}</TableCell>
              <TableCell>{report.owner}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
