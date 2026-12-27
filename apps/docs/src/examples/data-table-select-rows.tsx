"use client";

import {
  type DataColumn,
  DataTable,
  DataTableBulkBar,
  DataTablePagination,
  SelectionBarAction,
  useDataTable,
} from "glowyx-ui";
import { MailIcon } from "lucide-react";

interface Member {
  id: string;
  name: string;
  team: string;
  joined: string;
  left: boolean;
}

const names = ["Ines Moreau", "Tom Avery", "Priya Nair", "Jonas Lind", "Mei Tanaka", "Omar Farah"];
const teams = ["Kitchen", "Service", "Office"];
const members: Member[] = Array.from({ length: 42 }, (_, i) => ({
  id: String(i + 1),
  name: `${names[i % names.length]} ${Math.floor(i / names.length) + 1}`,
  team: teams[(i * 5) % 3] as string,
  joined: `20${17 + (i % 9)}-0${(i % 9) + 1}-14`,
  left: i % 11 === 4,
}));
const days = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });

const columns: DataColumn<Member>[] = [
  { id: "name", header: "Member", rowHeader: true, sortable: true },
  { id: "team", header: "Team", sortable: true },
  {
    id: "joined",
    header: "Joined",
    sortable: true,
    cell: ({ joined, left }) => (
      <span suppressHydrationWarning>{left ? "Has left" : days.format(new Date(joined))}</span>
    ),
  },
];

export default function DataTableSelectRows() {
  const table = useDataTable({
    rows: members,
    columns,
    getRowId: (member) => member.id,
    selectionMode: "multiple",
    isRowSelectable: (member) => !member.left,
    defaultState: { pageSize: 8, selected: ["2", "3"] },
  });
  return (
    <div className="flex w-full flex-col gap-3">
      <DataTable table={table} label="Members" />
      <DataTableBulkBar table={table}>
        <SelectionBarAction icon={<MailIcon />} onClick={table.clearSelection}>
          Write to them
        </SelectionBarAction>
      </DataTableBulkBar>
      <DataTablePagination table={table} label="Pages of members" pageSizes={[8, 20, "all"]} />
    </div>
  );
}
