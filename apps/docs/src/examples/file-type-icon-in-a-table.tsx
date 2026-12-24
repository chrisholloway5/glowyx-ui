import {
  FileTypeIcon,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";

const files = [
  { name: "src", kind: "folder", changed: "Today" },
  { name: "logo.svg", changed: "Today" },
  { name: "orders.json", changed: "Monday" },
  { name: "README.md", changed: "3 May" },
] as const;

export default function FileTypeIconInATable() {
  return (
    <Table aria-label="Files">
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Changed</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {files.map(({ name, changed, ...file }) => (
          <TableRow key={name}>
            <TableCell>
              <span className="flex items-center gap-2">
                <FileTypeIcon
                  name={name}
                  {...file}
                  variant="line"
                  size="sm"
                  className="text-muted-foreground"
                />
                {name}
              </span>
            </TableCell>
            <TableCell>{changed}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
