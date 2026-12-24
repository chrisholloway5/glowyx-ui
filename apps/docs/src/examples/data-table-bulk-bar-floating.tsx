"use client";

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
import { MailIcon, TagIcon } from "lucide-react";

interface Member {
  id: string;
  name: string;
  joined: number;
}

const firstNames = ["Ana", "Ben", "Chloé", "Dev", "Eva", "Farid", "Greta", "Hugo"];
const lastNames = ["Silva", "Okafor", "Martin", "Patel", "Novak"];
const members: Member[] = Array.from({ length: 40 }, (_, index) => ({
  id: `M-${index + 1}`,
  name: `${firstNames[index % firstNames.length]} ${lastNames[index % lastNames.length]}`,
  joined: 2025 - (index % 9),
}));
const columns: DataColumn<Member>[] = [
  { id: "name", header: "Member" },
  { id: "joined", header: "Joined", align: "end" },
];

export default function DataTableBulkBarFloating() {
  const table = useDataTable({
    rows: members,
    columns,
    getRowId: (member) => member.id,
    selectionMode: "multiple",
    defaultState: { pageSize: 20, selected: ["M-2", "M-4", "M-5"] },
  });

  return (
    // It stays at the foot of what scrolls: here a box, else the window.
    <section
      aria-label="Members of the club"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: what scrolls has to be reachable by keyboard
      tabIndex={0}
      className="h-96 w-full max-w-2xl overflow-y-auto rounded-md border border-border px-4"
    >
      <Table aria-label="Members">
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
            <TableHead>Member</TableHead>
            <TableHead numeric>Joined</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {table.pageRows.map((member) => (
            <TableRow key={member.id} data-selected={table.isSelected(member)}>
              <TableCell>
                <Checkbox
                  aria-label={`Select ${member.name}`}
                  checked={table.isSelected(member)}
                  onCheckedChange={(checked) => table.toggleRow(member.id, checked)}
                />
              </TableCell>
              <TableCell>{member.name}</TableCell>
              <TableCell numeric>{member.joined}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <DataTableBulkBar table={table}>
        <SelectionBarAction icon={<MailIcon />} onClick={table.clearSelection}>
          Write to them
        </SelectionBarAction>
        <SelectionBarAction icon={<TagIcon />} onClick={table.clearSelection}>
          Add a tag
        </SelectionBarAction>
      </DataTableBulkBar>
    </section>
  );
}
