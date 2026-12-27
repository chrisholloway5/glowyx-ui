"use client";

import {
  type DataColumn,
  DataTableExport,
  downloadFile,
  Table,
  TableBody,
  TableCell,
  type TableExportFormat,
  TableHead,
  TableHeader,
  TableRow,
  useDataTable,
} from "glowyx-ui";
import { ContactIcon } from "lucide-react";

interface Member {
  id: string;
  name: string;
  email: string;
}

const members: Member[] = [
  { id: "m1", name: "Ana Silva", email: "ana@example.com" },
  { id: "m2", name: "Ben Okoro", email: "ben@example.com" },
  { id: "m3", name: "Mia Lund", email: "mia@example.com" },
];
const columns: DataColumn<Member>[] = [
  { id: "name", header: "Name" },
  { id: "email", header: "Email" },
];

const contacts: TableExportFormat<Member> = {
  id: "vcard",
  label: "Address book",
  icon: <ContactIcon aria-hidden="true" />,
  run(rows, _columns, { fileName }) {
    const cards = rows.map(
      ({ name, email }) => `BEGIN:VCARD\nVERSION:4.0\nFN:${name}\nEMAIL:${email}\nEND:VCARD\n`,
    );
    downloadFile(cards.join(""), `${fileName}.vcf`, { type: "text/vcard" });
  },
};

export default function DataTableExportOwnFormat() {
  const table = useDataTable({ rows: members, columns, getRowId: (member) => member.id });
  return (
    <div className="flex w-full max-w-md flex-col items-end gap-3">
      <DataTableExport table={table} fileName="members" formats={[contacts, "csv", "copy"]} />
      <Table aria-label="Members">
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Email</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {table.pageRows.map(({ id, name, email }) => (
            <TableRow key={id}>
              <TableCell>{name}</TableCell>
              <TableCell>{email}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
