import {
  PendingValue,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";

const rows = [
  { name: "Desk", price: "€320", pending: "€345" },
  { name: "Chair", price: "€180", pending: null },
  { name: "Shelf", price: "€95", pending: "€99" },
];

export default function PendingValueInATable() {
  return (
    <Table aria-label="Prices" className="w-full max-w-md">
      <TableHeader>
        <TableRow>
          <TableHead>Product</TableHead>
          <TableHead className="text-end">Price</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.name}>
            <TableCell>{row.name}</TableCell>
            <TableCell className="text-end tabular-nums">
              <PendingValue value={row.price} pending={row.pending} by="Mara Holt" size="sm" />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
