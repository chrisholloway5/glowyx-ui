import {
  NumberText,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";

const files = [
  { name: "notes.txt", size: 512 },
  { name: "floor-plan.pdf", size: 348160 },
  { name: "site-visit.mp4", size: 1932735283 },
];

export default function NumberTextSizes() {
  return (
    <Table aria-label="Files" className="max-w-md">
      <TableHeader>
        <TableRow>
          <TableHead>File</TableHead>
          <TableHead className="text-end">Decimal</TableHead>
          <TableHead className="text-end">Binary</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {files.map(({ name, size }) => (
          <TableRow key={name}>
            <TableHead scope="row" className="font-normal text-foreground">
              {name}
            </TableHead>
            <TableCell className="text-end">
              <NumberText value={size} bytes="decimal" />
            </TableCell>
            <TableCell className="text-end">
              <NumberText value={size} bytes="binary" />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
