import { Input, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "glowyx-ui";

const guests = [
  { name: "Ana Silva", table: "4" },
  { name: "Ben Okafor", table: "4" },
  { name: "Chloé Martin", table: "7" },
];

export default function PresetFieldTable() {
  return (
    <div className="fields-plain flex w-full max-w-md flex-col gap-4">
      {/* The search stands outside the table, and asks for its own look. */}
      <Input variant="outline" type="search" aria-label="Find a guest" placeholder="Find a guest" />
      <Table aria-label="Guests">
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Table</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {guests.map(({ name, table }) => (
            <TableRow key={name}>
              <TableCell>
                <Input size="sm" aria-label={`Name of ${name}`} defaultValue={name} />
              </TableCell>
              <TableCell>
                <Input
                  size="sm"
                  inputMode="numeric"
                  aria-label={`Table of ${name}`}
                  defaultValue={table}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
